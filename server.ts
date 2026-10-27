import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { SAMPLE_PROJECTS, ProjectData } from './server/data/sampleProjects.js';
import { analyzeCodebase } from './server/analyzer/parser.js';
import { askProjectRAG, explainCodeEntity } from './server/analyzer/rag.js';
import { PipelineStage, AnalysisRun, Project } from './src/types/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// In-memory project storage initialized with sample projects
const projectsStore: Map<string, ProjectData> = new Map();
Object.values(SAMPLE_PROJECTS).forEach(p => {
  projectsStore.set(p.project.id, p);
});

// In-memory analysis runs tracker
const analysisRuns: Map<string, AnalysisRun> = new Map();

const PIPELINE_STAGE_NAMES = [
  'Repository import & extraction',
  'File discovery and filtering',
  'Language & framework detection',
  'Source parsing and AST extraction',
  'Symbol and API endpoint discovery',
  'Import and dependency resolution',
  'Architecture & dependency graph construction',
  'Static quality, cyclomatic & security analysis',
  'Code chunking & vector embedding generation',
  'RAG retrieval index preparation',
  'Result storage and report generation'
];

function createPipelineStages(): PipelineStage[] {
  return PIPELINE_STAGE_NAMES.map((name, i) => ({
    id: i + 1,
    name,
    status: 'pending',
    message: 'Waiting in queue...'
  }));
}

// ------------------- API ROUTES -------------------

// GET /api/projects - list all projects
app.get('/api/projects', (req, res) => {
  const list = Array.from(projectsStore.values()).map(p => p.project);
  res.json({ success: true, projects: list });
});

// GET /api/projects/:id - get single project
app.get('/api/projects/:id', (req, res) => {
  const projectData = projectsStore.get(req.params.id);
  if (!projectData) {
    return res.status(404).json({ error: 'Project not found' });
  }
  res.json({ success: true, project: projectData.project });
});

// DELETE /api/projects/:id - delete project
app.delete('/api/projects/:id', (req, res) => {
  const { id } = req.params;
  if (!projectsStore.has(id)) {
    return res.status(404).json({ error: 'Project not found' });
  }
  // Prevent deleting the last demo project
  if (projectsStore.size <= 1) {
    return res.status(400).json({ error: 'Cannot delete the only remaining project.' });
  }
  projectsStore.delete(id);
  res.json({ success: true, message: `Project ${id} removed` });
});

// POST /api/projects/github - import GitHub repository
app.post('/api/projects/github', async (req, res) => {
  try {
    const { url, branch: requestedBranch } = req.body;
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'Valid GitHub repository URL is required' });
    }

    // Parse owner and repo
    const match = url.trim().match(/github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)/i);
    if (!match) {
      return res.status(400).json({ error: 'Invalid GitHub URL. Format must be: https://github.com/owner/repository' });
    }

    const owner = match[1];
    const repo = match[2].replace(/\.git$/, '');
    const projectId = `gh_${owner.toLowerCase()}_${repo.toLowerCase()}`;

    // Fetch repo details from GitHub public API
    const metaRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
      headers: { 'User-Agent': 'AI-Codebase-Cartographer' }
    });

    if (!metaRes.ok) {
      if (metaRes.status === 404) {
        return res.status(404).json({ error: `Repository '${owner}/${repo}' not found. Make sure it is public.` });
      }
      if (metaRes.status === 403) {
        return res.status(429).json({ error: 'GitHub API rate limit exceeded. Please try again shortly or upload code files directly.' });
      }
      return res.status(metaRes.status).json({ error: `Failed to access GitHub repository (Status ${metaRes.status})` });
    }

    const meta = await metaRes.json();
    const branch = requestedBranch || meta.default_branch || 'main';

    // Fetch git tree recursively
    const treeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`, {
      headers: { 'User-Agent': 'AI-Codebase-Cartographer' }
    });

    if (!treeRes.ok) {
      return res.status(500).json({ error: `Could not retrieve file tree from branch '${branch}'.` });
    }

    const treeData = await treeRes.json();
    const validFiles: Array<{ path: string; url: string }> = (treeData.tree || [])
      .filter((item: any) => {
        if (item.type !== 'blob') return false;
        const p = item.path.toLowerCase();
        // Ignore binaries, vendor directories, node_modules, lockfiles
        if (p.includes('node_modules/') || p.includes('.git/') || p.includes('dist/') || p.includes('build/')) return false;
        if (p.endsWith('.lock') || p.endsWith('.png') || p.endsWith('.jpg') || p.endsWith('.ico') || p.endsWith('.svg')) return false;
        // Accept source files
        return p.endsWith('.ts') || p.endsWith('.tsx') || p.endsWith('.js') || p.endsWith('.jsx') ||
               p.endsWith('.py') || p.endsWith('.go') || p.endsWith('.rs') || p.endsWith('.java') ||
               p.endsWith('.sql') || p.endsWith('.json') || p.endsWith('.md');
      })
      .slice(0, 30); // Grab top 30 significant code files

    if (validFiles.length === 0) {
      return res.status(400).json({ error: 'No supported source code files found in repository.' });
    }

    // Download content for files
    const filesContent: Record<string, string> = {};
    for (const file of validFiles) {
      try {
        const rawRes = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${file.path}`);
        if (rawRes.ok) {
          const text = await rawRes.text();
          filesContent[file.path] = text;
        }
      } catch (err) {
        console.warn(`Failed to fetch file ${file.path}:`, err);
      }
    }

    // Run static code analysis
    const analysis = analyzeCodebase(filesContent, repo);

    const project: Project = {
      id: projectId,
      name: repo,
      description: meta.description || `Imported repository ${owner}/${repo}`,
      source: 'github',
      repoUrl: `https://github.com/${owner}/${repo}`,
      branch,
      createdAt: new Date().toISOString(),
      lastAnalyzed: new Date().toISOString(),
      status: 'ready',
      stats: analysis.stats
    };

    const newProjectData: ProjectData = {
      project,
      files: filesContent,
      fileTree: analysis.fileTree,
      symbols: analysis.symbols,
      graph: analysis.graph,
      dataFlowRoutes: analysis.dataFlowRoutes,
      qualityFindings: analysis.qualityFindings,
      securityFindings: analysis.securityFindings,
      documentation: analysis.documentation
    };

    projectsStore.set(projectId, newProjectData);

    res.json({
      success: true,
      project,
      filesImported: Object.keys(filesContent).length
    });
  } catch (err: any) {
    console.error('GitHub import error:', err);
    res.status(500).json({ error: err.message || 'Failed to import GitHub repository' });
  }
});

// POST /api/projects/upload - upload local code files or folder JSON
app.post('/api/projects/upload', (req, res) => {
  try {
    const { name, description, files } = req.body;
    if (!name || !files || typeof files !== 'object' || Object.keys(files).length === 0) {
      return res.status(400).json({ error: 'Project name and non-empty files dictionary are required.' });
    }

    const projectId = `local_${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${Date.now().toString(36)}`;
    const analysis = analyzeCodebase(files, name);

    const project: Project = {
      id: projectId,
      name,
      description: description || 'Locally uploaded software project',
      source: 'upload',
      createdAt: new Date().toISOString(),
      lastAnalyzed: new Date().toISOString(),
      status: 'ready',
      stats: analysis.stats
    };

    const newProjectData: ProjectData = {
      project,
      files,
      fileTree: analysis.fileTree,
      symbols: analysis.symbols,
      graph: analysis.graph,
      dataFlowRoutes: analysis.dataFlowRoutes,
      qualityFindings: analysis.qualityFindings,
      securityFindings: analysis.securityFindings,
      documentation: analysis.documentation
    };

    projectsStore.set(projectId, newProjectData);

    res.json({
      success: true,
      project,
      filesImported: Object.keys(files).length
    });
  } catch (err: any) {
    console.error('Upload project error:', err);
    res.status(500).json({ error: err.message || 'Failed to process uploaded files' });
  }
});

// POST /api/projects/:id/analyze - start an analysis run
app.post('/api/projects/:id/analyze', (req, res) => {
  const { id } = req.params;
  const projectData = projectsStore.get(id);
  if (!projectData) {
    return res.status(404).json({ error: 'Project not found' });
  }

  const runId = `run_${Date.now().toString(36)}`;
  const stages = createPipelineStages();

  const run: AnalysisRun = {
    runId,
    projectId: id,
    status: 'running',
    progress: 5,
    currentStageIndex: 0,
    stages
  };

  analysisRuns.set(runId, run);

  // Re-run static analysis in background
  const analysis = analyzeCodebase(projectData.files, projectData.project.name);
  projectData.fileTree = analysis.fileTree;
  projectData.symbols = analysis.symbols;
  projectData.graph = analysis.graph;
  projectData.dataFlowRoutes = analysis.dataFlowRoutes;
  projectData.qualityFindings = analysis.qualityFindings;
  projectData.securityFindings = analysis.securityFindings;
  projectData.project.stats = analysis.stats;
  projectData.project.lastAnalyzed = new Date().toISOString();
  projectData.documentation = analysis.documentation;

  // Background stage advancement
  let currentStage = 0;
  const interval = setInterval(() => {
    if (currentStage < stages.length) {
      if (currentStage > 0) {
        stages[currentStage - 1].status = 'completed';
        stages[currentStage - 1].message = 'Completed successfully.';
      }
      stages[currentStage].status = 'running';
      stages[currentStage].message = `Executing ${stages[currentStage].name.toLowerCase()}...`;
      run.currentStageIndex = currentStage;
      run.progress = Math.round(((currentStage + 1) / stages.length) * 100);
      currentStage++;
    } else {
      stages[stages.length - 1].status = 'completed';
      stages[stages.length - 1].message = 'Finished all pipeline operations.';
      run.status = 'completed';
      run.progress = 100;
      clearInterval(interval);
    }
  }, 350);

  res.json({ success: true, runId, status: 'running' });
});

// GET /api/projects/:id/analysis/:runId - get pipeline status
app.get('/api/projects/:id/analysis/:runId', (req, res) => {
  const { runId } = req.params;
  const run = analysisRuns.get(runId);
  if (!run) {
    return res.status(404).json({ error: 'Analysis run not found' });
  }
  res.json({ success: true, run });
});

// GET /api/projects/:id/overview - project overview metrics
app.get('/api/projects/:id/overview', (req, res) => {
  const projectData = projectsStore.get(req.params.id);
  if (!projectData) return res.status(404).json({ error: 'Project not found' });
  res.json({
    success: true,
    stats: projectData.project.stats,
    project: projectData.project
  });
});

// GET /api/projects/:id/files - file tree
app.get('/api/projects/:id/files', (req, res) => {
  const projectData = projectsStore.get(req.params.id);
  if (!projectData) return res.status(404).json({ error: 'Project not found' });
  res.json({ success: true, fileTree: projectData.fileTree });
});

// GET /api/projects/:id/files/content?path=...
app.get('/api/projects/:id/files/content', (req, res) => {
  const projectData = projectsStore.get(req.params.id);
  if (!projectData) return res.status(404).json({ error: 'Project not found' });

  const filePath = req.query.path as string;
  if (!filePath) return res.status(400).json({ error: 'File path parameter is required' });

  // Safe check
  const content = projectData.files[filePath];
  if (content === undefined) {
    return res.status(404).json({ error: `File '${filePath}' not found in project` });
  }

  res.json({
    success: true,
    path: filePath,
    content,
    lines: content.split('\n').length
  });
});

// GET /api/projects/:id/symbols - symbols
app.get('/api/projects/:id/symbols', (req, res) => {
  const projectData = projectsStore.get(req.params.id);
  if (!projectData) return res.status(404).json({ error: 'Project not found' });
  res.json({ success: true, symbols: projectData.symbols });
});

// GET /api/projects/:id/graph - graph
app.get('/api/projects/:id/graph', (req, res) => {
  const projectData = projectsStore.get(req.params.id);
  if (!projectData) return res.status(404).json({ error: 'Project not found' });
  res.json({ success: true, graph: projectData.graph });
});

// GET /api/projects/:id/data-flow - data flow
app.get('/api/projects/:id/data-flow', (req, res) => {
  const projectData = projectsStore.get(req.params.id);
  if (!projectData) return res.status(404).json({ error: 'Project not found' });
  res.json({ success: true, dataFlowRoutes: projectData.dataFlowRoutes });
});

// GET /api/projects/:id/findings - quality and security findings
app.get('/api/projects/:id/findings', (req, res) => {
  const projectData = projectsStore.get(req.params.id);
  if (!projectData) return res.status(404).json({ error: 'Project not found' });
  res.json({
    success: true,
    qualityFindings: projectData.qualityFindings,
    securityFindings: projectData.securityFindings
  });
});

// GET /api/projects/:id/documentation - generated docs
app.get('/api/projects/:id/documentation', (req, res) => {
  const projectData = projectsStore.get(req.params.id);
  if (!projectData) return res.status(404).json({ error: 'Project not found' });
  res.json({ success: true, documentation: projectData.documentation });
});

// POST /api/projects/:id/chat - RAG assistant
app.post('/api/projects/:id/chat', async (req, res) => {
  try {
    const projectData = projectsStore.get(req.params.id);
    if (!projectData) return res.status(404).json({ error: 'Project not found' });

    const { query, history } = req.body;
    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Query string is required' });
    }

    const answer = await askProjectRAG(query, projectData, history || []);
    res.json({
      success: true,
      answer: answer.text,
      citations: answer.citations,
      isDemoMode: answer.isDemoMode
    });
  } catch (err: any) {
    console.error('Chat error:', err);
    res.status(500).json({ error: err.message || 'Failed to process RAG chat request' });
  }
});

// POST /api/projects/:id/explain - Explain specific code entity
app.post('/api/projects/:id/explain', async (req, res) => {
  try {
    const projectData = projectsStore.get(req.params.id);
    if (!projectData) return res.status(404).json({ error: 'Project not found' });

    const { entityName, filePath, detailLevel } = req.body;
    if (!entityName || !filePath) {
      return res.status(400).json({ error: 'entityName and filePath are required' });
    }

    const explanation = await explainCodeEntity(entityName, filePath, projectData, detailLevel || 'concise');
    res.json({ success: true, explanation });
  } catch (err: any) {
    console.error('Explain error:', err);
    res.status(500).json({ error: err.message || 'Failed to generate code explanation' });
  }
});

// Mount Vite or static server
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Codebase Cartographer running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
