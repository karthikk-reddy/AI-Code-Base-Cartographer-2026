import {
  Project,
  FileNode,
  SymbolItem,
  GraphData,
  DataFlowRoute,
  QualityFinding,
  SecurityFinding,
  DocumentationSection,
  Citation,
  AnalysisRun
} from '../types/index.js';

export const api = {
  async getProjects(): Promise<Project[]> {
    const res = await fetch('/api/projects');
    if (!res.ok) throw new Error('Failed to fetch projects');
    const data = await res.json();
    return data.projects;
  },

  async getProject(id: string): Promise<Project> {
    const res = await fetch(`/api/projects/${id}`);
    if (!res.ok) throw new Error(`Project ${id} not found`);
    const data = await res.json();
    return data.project;
  },

  async importGitHub(url: string, branch?: string): Promise<{ project: Project; filesImported: number }> {
    const res = await fetch('/api/projects/github', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, branch })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to import GitHub repository');
    return data;
  },

  async uploadProject(name: string, description: string, files: Record<string, string>): Promise<{ project: Project; filesImported: number }> {
    const res = await fetch('/api/projects/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description, files })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to upload project');
    return data;
  },

  async deleteProject(id: string): Promise<void> {
    const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to delete project');
  },

  async triggerAnalysis(id: string): Promise<{ runId: string }> {
    const res = await fetch(`/api/projects/${id}/analyze`, { method: 'POST' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to trigger analysis');
    return data;
  },

  async getAnalysisStatus(id: string, runId: string): Promise<AnalysisRun> {
    const res = await fetch(`/api/projects/${id}/analysis/${runId}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to get analysis status');
    return data.run;
  },

  async getFileTree(id: string): Promise<FileNode[]> {
    const res = await fetch(`/api/projects/${id}/files`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch file tree');
    return data.fileTree;
  },

  async getFileContent(id: string, path: string): Promise<{ path: string; content: string; lines: number }> {
    const res = await fetch(`/api/projects/${id}/files/content?path=${encodeURIComponent(path)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `Failed to fetch content for ${path}`);
    return data;
  },

  async getSymbols(id: string): Promise<SymbolItem[]> {
    const res = await fetch(`/api/projects/${id}/symbols`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch symbols');
    return data.symbols;
  },

  async getGraph(id: string): Promise<GraphData> {
    const res = await fetch(`/api/projects/${id}/graph`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch graph data');
    return data.graph;
  },

  async getDataFlow(id: string): Promise<DataFlowRoute[]> {
    const res = await fetch(`/api/projects/${id}/data-flow`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch data flow routes');
    return data.dataFlowRoutes;
  },

  async getFindings(id: string): Promise<{ qualityFindings: QualityFinding[]; securityFindings: SecurityFinding[] }> {
    const res = await fetch(`/api/projects/${id}/findings`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch findings');
    return data;
  },

  async getDocumentation(id: string): Promise<DocumentationSection[]> {
    const res = await fetch(`/api/projects/${id}/documentation`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch documentation');
    return data.documentation;
  },

  async askChat(
    id: string,
    query: string,
    history?: { role: string; content: string }[]
  ): Promise<{ answer: string; citations: Citation[]; isDemoMode: boolean }> {
    const res = await fetch(`/api/projects/${id}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, history })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to ask chat assistant');
    return data;
  },

  async explainEntity(
    id: string,
    entityName: string,
    filePath: string,
    detailLevel: 'concise' | 'deep' = 'concise'
  ): Promise<string> {
    const res = await fetch(`/api/projects/${id}/explain`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entityName, filePath, detailLevel })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to explain entity');
    return data.explanation;
  }
};
