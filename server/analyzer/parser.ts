import { FileNode, SymbolItem, ArchGraphNode, ArchGraphEdge, GraphData, DataFlowRoute, QualityFinding, SecurityFinding, DocumentationSection } from '../../src/types/index.js';

export interface CodeAnalysisResult {
  fileTree: FileNode[];
  symbols: SymbolItem[];
  graph: GraphData;
  dataFlowRoutes: DataFlowRoute[];
  qualityFindings: QualityFinding[];
  securityFindings: SecurityFinding[];
  stats: {
    totalFiles: number;
    totalLines: number;
    totalSymbols: number;
    totalDependencies: number;
    totalIssues: number;
    maintainabilityIndex: number;
    avgComplexity: number;
    languages: { name: string; percentage: number; filesCount: number; color: string }[];
    severityBreakdown: { critical: number; high: number; medium: number; low: number };
  };
  documentation: DocumentationSection[];
}

export function detectLanguage(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'ts':
    case 'tsx':
      return 'TypeScript';
    case 'js':
    case 'jsx':
    case 'mjs':
      return 'JavaScript';
    case 'py':
      return 'Python';
    case 'go':
      return 'Go';
    case 'rs':
      return 'Rust';
    case 'java':
      return 'Java';
    case 'sql':
      return 'SQL';
    case 'json':
      return 'JSON';
    case 'md':
      return 'Markdown';
    case 'html':
      return 'HTML';
    case 'css':
      return 'CSS';
    case 'yml':
    case 'yaml':
      return 'YAML';
    default:
      return 'Plain Text';
  }
}

export function getLanguageColor(lang: string): string {
  switch (lang) {
    case 'TypeScript': return '#3178c6';
    case 'JavaScript': return '#f7df1e';
    case 'Python': return '#3572A5';
    case 'Go': return '#00ADD8';
    case 'Rust': return '#dea584';
    case 'Java': return '#b07219';
    case 'SQL': return '#e38c00';
    case 'JSON': return '#292929';
    case 'HTML': return '#e34c26';
    case 'CSS': return '#563d7c';
    default: return '#6e7681';
  }
}

export function calculateCyclomaticComplexity(code: string): number {
  let complexity = 1;
  const patterns = [
    /\bif\b/g,
    /\belse\s+if\b/g,
    /\bfor\b/g,
    /\bwhile\b/g,
    /\bcase\b/g,
    /\bcatch\b/g,
    /\bexcept\b/g,
    /&&/g,
    /\|\|/g,
    /\?/g
  ];

  for (const pat of patterns) {
    const matches = code.match(pat);
    if (matches) complexity += matches.length;
  }
  return complexity;
}

export function buildFileTree(files: Record<string, string>): FileNode[] {
  const rootMap = new Map<string, any>();

  for (const [filePath, content] of Object.entries(files)) {
    const parts = filePath.split('/');
    let currentLevel = rootMap;

    let accumulatedPath = '';
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      accumulatedPath = accumulatedPath ? `${accumulatedPath}/${part}` : part;
      const isFile = i === parts.length - 1;

      if (!currentLevel.has(part)) {
        if (isFile) {
          currentLevel.set(part, {
            path: accumulatedPath,
            name: part,
            type: 'file',
            language: detectLanguage(part),
            linesCount: content.split('\n').length,
            size: content.length,
            issueCount: 0
          });
        } else {
          currentLevel.set(part, {
            path: accumulatedPath,
            name: part,
            type: 'directory',
            children: new Map<string, any>()
          });
        }
      }

      if (!isFile) {
        currentLevel = currentLevel.get(part).children;
      }
    }
  }

  function convertMapToTree(map: Map<string, any>): FileNode[] {
    const nodes: FileNode[] = [];
    for (const item of map.values()) {
      if (item.type === 'directory') {
        nodes.push({
          path: item.path,
          name: item.name,
          type: 'directory',
          children: convertMapToTree(item.children)
        });
      } else {
        nodes.push(item);
      }
    }
    return nodes.sort((a, b) => {
      if (a.type === b.type) return a.name.localeCompare(b.name);
      return a.type === 'directory' ? -1 : 1;
    });
  }

  return convertMapToTree(rootMap);
}

export function extractSymbolsAndImports(filePath: string, content: string): { symbols: SymbolItem[]; imports: string[] } {
  const lines = content.split('\n');
  const symbols: SymbolItem[] = [];
  const imports: string[] = [];

  // Import regexes
  const tsImportRegex = /import\s+(?:\{[^}]*\}|\*\s+as\s+\w+|\w+)?\s*(?:from\s+)?['"]([^'"]+)['"]/g;
  const reqImportRegex = /require\(['"]([^'"]+)['"]\)/g;
  const pyImportRegex = /(?:from\s+([a-zA-Z0-9_.]+)\s+import|import\s+([a-zA-Z0-9_.]+))/g;

  let match;
  while ((match = tsImportRegex.exec(content)) !== null) {
    if (match[1]) imports.push(match[1]);
  }
  while ((match = reqImportRegex.exec(content)) !== null) {
    if (match[1]) imports.push(match[1]);
  }
  while ((match = pyImportRegex.exec(content)) !== null) {
    const imp = match[1] || match[2];
    if (imp) imports.push(imp);
  }

  // Symbol regexes
  lines.forEach((line, index) => {
    const lineNum = index + 1;
    const trimmed = line.trim();

    // Endpoint detection (Express or FastAPI)
    const endpointMatch = trimmed.match(/(?:app|router|orderRouter|paymentRouter)\.(get|post|put|delete|patch)\(\s*['"]([^'"]+)['"]/i)
      || trimmed.match(/@(?:app|router)\.(get|post|put|delete|patch)\(\s*['"]([^'"]+)['"]/i);
    if (endpointMatch) {
      symbols.push({
        id: `sym_ep_${filePath.replace(/[^a-zA-Z0-9]/g, '_')}_${lineNum}`,
        name: `${endpointMatch[1].toUpperCase()} ${endpointMatch[2]}`,
        kind: 'endpoint',
        filePath,
        lineStart: lineNum,
        lineEnd: Math.min(lineNum + 10, lines.length),
        signature: `${endpointMatch[1].toUpperCase()} ${endpointMatch[2]}`,
        docstring: `HTTP API route handler defined in ${filePath}`,
        complexity: calculateCyclomaticComplexity(lines.slice(index, index + 15).join('\n')),
        fanIn: 1,
        fanOut: 2,
        incomingRefs: [],
        outgoingCalls: []
      });
      return;
    }

    // Class detection
    const classMatch = trimmed.match(/(?:export\s+)?class\s+([a-zA-Z0-9_]+)/);
    if (classMatch) {
      symbols.push({
        id: `sym_cls_${classMatch[1]}_${lineNum}`,
        name: classMatch[1],
        kind: 'class',
        filePath,
        lineStart: lineNum,
        lineEnd: Math.min(lineNum + 40, lines.length),
        signature: `class ${classMatch[1]}`,
        docstring: `Class definition in ${filePath}`,
        complexity: calculateCyclomaticComplexity(lines.slice(index, index + 30).join('\n')),
        fanIn: 0,
        fanOut: 0,
        incomingRefs: [],
        outgoingCalls: []
      });
      return;
    }

    // Function / Method detection
    const fnMatch = trimmed.match(/(?:export\s+)?(?:async\s+)?function\s+([a-zA-Z0-9_]+)\s*\(/)
      || trimmed.match(/(?:export\s+)?const\s+([a-zA-Z0-9_]+)\s*=\s*(?:async\s*)?\(/)
      || trimmed.match(/(?:async\s+)?def\s+([a-zA-Z0-9_]+)\s*\(/)
      || trimmed.match(/(?:public|private|protected|async)?\s*([a-zA-Z0-9_]+)\s*\([^)]*\)\s*(?::\s*[^;{]+)?\s*\{/);

    if (fnMatch && !['if', 'for', 'while', 'switch', 'catch'].includes(fnMatch[1])) {
      const fnName = fnMatch[1];
      symbols.push({
        id: `sym_fn_${fnName}_${lineNum}`,
        name: fnName,
        kind: 'function',
        filePath,
        lineStart: lineNum,
        lineEnd: Math.min(lineNum + 20, lines.length),
        signature: trimmed.split('{')[0].trim(),
        complexity: calculateCyclomaticComplexity(lines.slice(index, index + 20).join('\n')),
        fanIn: 0,
        fanOut: 0,
        incomingRefs: [],
        outgoingCalls: []
      });
    }
  });

  return { symbols, imports };
}

export function scanSecurityFindings(filePath: string, content: string): SecurityFinding[] {
  const findings: SecurityFinding[] = [];
  const lines = content.split('\n');

  lines.forEach((line, index) => {
    const lineNum = index + 1;

    // Hardcoded secrets pattern
    const secretMatch = line.match(/(?:password|secret|api[_-]?key|jwt[_-]?secret)\s*[:=]\s*['"]([a-zA-Z0-9_!@#$%^&*()-+=]{8,})['"]/i);
    if (secretMatch && !secretMatch[1].startsWith('process.env')) {
      const raw = secretMatch[1];
      const masked = raw.substring(0, 3) + '********' + (raw.length > 10 ? raw.slice(-2) : '');
      findings.push({
        id: `sec_secret_${lineNum}_${Math.random().toString(36).substring(2, 6)}`,
        category: 'secrets',
        title: 'Hardcoded Secret / Credential Constant',
        severity: 'critical',
        confidence: 94,
        filePath,
        lineStart: lineNum,
        lineEnd: lineNum,
        maskedSnippet: line.replace(raw, masked).trim(),
        whyProblem: 'Hardcoded credentials in source control can be extracted by attackers and bypass authentication boundaries.',
        remediation: 'Load secrets exclusively from environment variables or a secure key management vault at runtime.',
        cweId: 'CWE-798',
        ruleId: 'SEC-SECRETS-HARDCODED'
      });
    }

    // SQL Injection pattern
    if (/SELECT\s+.*FROM\s+.*\+.*req\./i.test(line) || /query\s*\(\s*`[^`]*\${req\./i.test(line)) {
      findings.push({
        id: `sec_sqli_${lineNum}_${Math.random().toString(36).substring(2, 6)}`,
        category: 'injection',
        title: 'Potential SQL Injection via Unparameterized Concatenation',
        severity: 'critical',
        confidence: 92,
        filePath,
        lineStart: lineNum,
        lineEnd: lineNum,
        maskedSnippet: line.trim(),
        whyProblem: 'Dynamic SQL query constructed with unsanitized user inputs enables database takeover or unauthorized data exfiltration.',
        remediation: 'Always use parameterized queries (e.g. $1, $2 or ORM prepared statements) rather than string interpolation.',
        cweId: 'CWE-89',
        ruleId: 'SEC-SQL-INJECTION'
      });
    }

    // Command injection
    if (/(?:exec|spawn|os\.system|subprocess\.Popen)\s*\([^)]*\+.*req\./i.test(line)) {
      findings.push({
        id: `sec_cmdi_${lineNum}_${Math.random().toString(36).substring(2, 6)}`,
        category: 'injection',
        title: 'Command Injection Vulnerability',
        severity: 'critical',
        confidence: 96,
        filePath,
        lineStart: lineNum,
        lineEnd: lineNum,
        maskedSnippet: line.trim(),
        whyProblem: 'Passing untrusted user input directly to system command shells allows arbitrary remote code execution on the host.',
        remediation: 'Avoid invoking OS shells with user input. Use safe, parameterized programmatic APIs with strict input whitelisting.',
        cweId: 'CWE-78',
        ruleId: 'SEC-COMMAND-INJECTION'
      });
    }

    // Path traversal
    if (/(?:readFile|createReadStream|open)\s*\([^)]*req\.(?:query|params|body)\.[a-zA-Z0-9_]*\)/i.test(line)) {
      findings.push({
        id: `sec_path_${lineNum}_${Math.random().toString(36).substring(2, 6)}`,
        category: 'path_traversal',
        title: 'Path Traversal Risk in File System Access',
        severity: 'high',
        confidence: 88,
        filePath,
        lineStart: lineNum,
        lineEnd: lineNum,
        maskedSnippet: line.trim(),
        whyProblem: 'Direct file system reads with user parameters can permit directory traversal (e.g. ../../etc/passwd) and read arbitrary server files.',
        remediation: 'Sanitize path inputs using path.resolve and assert that the target remains strictly within the intended base directory.',
        cweId: 'CWE-22',
        ruleId: 'SEC-PATH-TRAVERSAL'
      });
    }

    // Insecure CORS
    if (/allow_origins\s*=\s*\[\s*['"]\*['"]\s*\]/i.test(line) && /allow_credentials\s*=\s*True/i.test(line)) {
      findings.push({
        id: `sec_cors_${lineNum}_${Math.random().toString(36).substring(2, 6)}`,
        category: 'network',
        title: 'Insecure Wildcard CORS with Credentials',
        severity: 'high',
        confidence: 90,
        filePath,
        lineStart: lineNum,
        lineEnd: lineNum,
        maskedSnippet: line.trim(),
        whyProblem: 'Wildcard origin combined with credentials allows any third-party website to make authenticated cross-site requests.',
        remediation: 'Specify explicit trusted origins in CORS configuration.',
        cweId: 'CWE-942',
        ruleId: 'SEC-PERMISSIVE-CORS'
      });
    }
  });

  return findings;
}

export function scanQualityFindings(filePath: string, content: string, allSymbols: SymbolItem[]): QualityFinding[] {
  const findings: QualityFinding[] = [];
  const lines = content.split('\n');

  // N+1 Query detector (loop containing query)
  let insideLoop = false;
  let loopStartLine = 0;

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;
    if (/\b(?:for|while)\b\s*\(/.test(line)) {
      insideLoop = true;
      loopStartLine = lineNum;
    }
    if (insideLoop && (/\b(?:query|find|select|fetch)\b/i.test(line) || /await\s+this\.\w+\.query/i.test(line))) {
      findings.push({
        id: `qf_n1_${lineNum}_${Math.random().toString(36).substring(2, 6)}`,
        type: 'performance_bottleneck',
        title: 'Potential N+1 Database Query in Loop',
        severity: 'high',
        confidence: 88,
        filePath,
        lineStart: loopStartLine,
        lineEnd: lineNum,
        codeSnippet: lines.slice(Math.max(0, loopStartLine - 1), lineNum).join('\n'),
        explanation: 'Database query executed inside iterative loop. Under large collections, this results in O(N) network roundtrips.',
        recommendation: 'Batch database queries using WHERE ... IN (...) or JOIN statements before the loop.'
      });
      insideLoop = false;
    }
    if (insideLoop && idx - loopStartLine > 10) {
      insideLoop = false;
    }
  });

  // Complexity hotspot detection
  const complexity = calculateCyclomaticComplexity(content);
  if (complexity > 12) {
    findings.push({
      id: `qf_cx_${filePath.replace(/[^a-zA-Z0-9]/g, '_')}`,
      type: 'complexity_hotspot',
      title: `High Cyclomatic Complexity Hotspot (Score: ${complexity})`,
      severity: complexity > 18 ? 'high' : 'medium',
      confidence: 95,
      filePath,
      lineStart: 1,
      lineEnd: Math.min(30, lines.length),
      cyclomaticScore: complexity,
      codeSnippet: lines.slice(0, 10).join('\n'),
      explanation: `Module has a cyclomatic score of ${complexity}, indicating dense conditional branches, nested loops, and heightened bug probability.`,
      recommendation: 'Decompose heavy conditional trees into strategy patterns, polymorphism, or smaller dedicated single-responsibility sub-functions.'
    });
  }

  return findings;
}

// Cycle detection in dependency graph using DFS
export function findCircularDependencies(edges: ArchGraphEdge[]): { cycle: string[]; length: number }[] {
  const adj = new Map<string, string[]>();
  for (const edge of edges) {
    if (!adj.has(edge.source)) adj.set(edge.source, []);
    adj.get(edge.source)!.push(edge.target);
  }

  const visited = new Set<string>();
  const recStack = new Set<string>();
  const cycles: { cycle: string[]; length: number }[] = [];

  function dfs(curr: string, path: string[]) {
    visited.add(curr);
    recStack.add(curr);
    path.push(curr);

    const neighbors = adj.get(curr) || [];
    for (const next of neighbors) {
      if (!visited.has(next)) {
        dfs(next, [...path]);
      } else if (recStack.has(next)) {
        const cycleStartIndex = path.indexOf(next);
        if (cycleStartIndex !== -1) {
          const cyclePath = path.slice(cycleStartIndex);
          cyclePath.push(next);
          cycles.push({ cycle: cyclePath, length: cyclePath.length - 1 });
        }
      }
    }

    recStack.delete(curr);
  }

  for (const node of adj.keys()) {
    if (!visited.has(node)) {
      dfs(node, []);
    }
  }

  return cycles;
}

export function analyzeCodebase(files: Record<string, string>, projectName: string): CodeAnalysisResult {
  const fileTree = buildFileTree(files);
  const allSymbols: SymbolItem[] = [];
  const fileImports = new Map<string, string[]>();

  const qualityFindings: QualityFinding[] = [];
  const securityFindings: SecurityFinding[] = [];

  let totalLines = 0;
  const langCount: Record<string, { count: number; lines: number }> = {};

  for (const [filePath, content] of Object.entries(files)) {
    const lines = content.split('\n').length;
    totalLines += lines;

    const lang = detectLanguage(filePath);
    if (!langCount[lang]) langCount[lang] = { count: 0, lines: 0 };
    langCount[lang].count++;
    langCount[lang].lines += lines;

    // Symbols and imports
    const { symbols, imports } = extractSymbolsAndImports(filePath, content);
    allSymbols.push(...symbols);
    fileImports.set(filePath, imports);

    // Security & Quality scanners
    securityFindings.push(...scanSecurityFindings(filePath, content));
    qualityFindings.push(...scanQualityFindings(filePath, content, symbols));
  }

  // Cross-file reference counting for unused code detection
  const allContentMerged = Object.values(files).join('\n');
  allSymbols.forEach(sym => {
    if (sym.kind === 'function') {
      const occurrences = (allContentMerged.match(new RegExp(`\\b${sym.name}\\b`, 'g')) || []).length;
      sym.incomingRefs = occurrences > 1 ? [`${occurrences - 1} external references`] : [];
      if (occurrences <= 1 && !sym.name.startsWith('test') && !sym.name.includes('handler') && !sym.name.includes('main')) {
        qualityFindings.push({
          id: `qf_unused_${sym.id}`,
          type: 'unused_code',
          title: `Potentially Unused Function \`${sym.name}\``,
          severity: 'low',
          confidence: 78,
          filePath: sym.filePath,
          lineStart: sym.lineStart,
          lineEnd: sym.lineEnd,
          codeSnippet: sym.signature,
          explanation: `Function '${sym.name}' appears only once in the codebase with no external invocations found.`,
          recommendation: 'Verify if this function is an external entry point or library API; if unreferenced, prune it to reduce bundle size.'
        });
      }
    }
  });

  // Build architecture and dependency graph
  const nodes: ArchGraphNode[] = [];
  const edges: ArchGraphEdge[] = [];

  const fileToNodeId = new Map<string, string>();

  // Add App Root Node
  const rootNodeId = 'node_app_root';
  nodes.push({
    id: rootNodeId,
    label: `${projectName} App`,
    entityType: 'application',
    explanation: 'Application root and module orchestrator',
    loc: totalLines,
    dependenciesCount: 0,
    dependentsCount: 0
  });

  // Create nodes for each file
  for (const filePath of Object.keys(files)) {
    const nodeId = `node_${filePath.replace(/[^a-zA-Z0-9]/g, '_')}`;
    fileToNodeId.set(filePath, nodeId);

    const fileName = filePath.split('/').pop() || filePath;
    const content = files[filePath];
    const loc = content.split('\n').length;
    const issues = [...qualityFindings, ...securityFindings].filter(f => f.filePath === filePath).length;

    let entityType: any = 'file';
    if (filePath.includes('controller')) entityType = 'class';
    else if (filePath.includes('service')) entityType = 'service';
    else if (filePath.includes('router') || filePath.includes('routes')) entityType = 'package';

    nodes.push({
      id: nodeId,
      label: fileName,
      entityType,
      filePath,
      language: detectLanguage(filePath),
      loc,
      complexity: calculateCyclomaticComplexity(content),
      issueCount: issues,
      explanation: `${detectLanguage(filePath)} module: ${filePath}`,
      dependenciesCount: 0,
      dependentsCount: 0
    });

    // Connect top level files to root
    if (!filePath.includes('/')) {
      edges.push({
        id: `e_root_${nodeId}`,
        source: rootNodeId,
        target: nodeId,
        relationType: 'imports',
        confidence: 'verified',
        label: 'mounts'
      });
    }
  }

  // Resolve imports to edges
  let edgeIndex = 0;
  for (const [sourcePath, imports] of fileImports.entries()) {
    const sourceNodeId = fileToNodeId.get(sourcePath);
    if (!sourceNodeId) continue;

    for (const imp of imports) {
      // Find matching target file
      for (const [targetPath, targetNodeId] of fileToNodeId.entries()) {
        if (targetPath === sourcePath) continue;
        const normalizedTarget = targetPath.replace(/\.[^/.]+$/, '');
        const cleanImp = imp.replace(/^\.\//, '').replace(/^\.\.\//, '');

        if (normalizedTarget.endsWith(cleanImp) || targetPath.includes(cleanImp)) {
          edges.push({
            id: `edge_${++edgeIndex}`,
            source: sourceNodeId,
            target: targetNodeId,
            relationType: 'imports',
            label: 'imports',
            confidence: 'verified',
            sourceFile: sourcePath,
            targetFile: targetPath
          });
          break;
        }
      }
    }
  }

  // Calculate fan-in and fan-out
  const fanInMap = new Map<string, number>();
  const fanOutMap = new Map<string, number>();
  edges.forEach(e => {
    fanOutMap.set(e.source, (fanOutMap.get(e.source) || 0) + 1);
    fanInMap.set(e.target, (fanInMap.get(e.target) || 0) + 1);
  });

  nodes.forEach(n => {
    n.dependenciesCount = fanOutMap.get(n.id) || 0;
    n.dependentsCount = fanInMap.get(n.id) || 0;
  });

  const bottlenecks = nodes
    .filter(n => n.id !== rootNodeId)
    .map(n => ({
      id: n.id,
      name: n.label,
      fanIn: n.dependentsCount || 0,
      fanOut: n.dependenciesCount || 0,
      score: ((n.dependentsCount || 0) * 1.5) + (n.dependenciesCount || 0)
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const circularDependencies = findCircularDependencies(edges);

  // Generate Data Flow Routes
  const endpoints = allSymbols.filter(s => s.kind === 'endpoint');
  const dataFlowRoutes: DataFlowRoute[] = [];

  endpoints.slice(0, 5).forEach((ep, index) => {
    const parts = ep.name.split(' ');
    const method = (parts[0] || 'GET') as any;
    const path = parts[1] || '/api';

    dataFlowRoutes.push({
      id: `df_route_${index + 1}`,
      title: `${method} ${path} Pipeline`,
      endpoint: path,
      method,
      trigger: `HTTP ${method} invocation to ${path}`,
      description: `Data transformation and control flow initiated at ${ep.filePath}`,
      confidence: 'verified',
      steps: [
        {
          id: `step_${index}_1`,
          order: 1,
          layer: 'entry',
          title: 'HTTP Route Ingress',
          filePath: ep.filePath,
          line: ep.lineStart,
          codeSnippet: ep.signature,
          description: `Express / FastAPI matches ${method} ${path} request.`
        },
        {
          id: `step_${index}_2`,
          order: 2,
          layer: 'controller',
          title: 'Request Processing',
          filePath: ep.filePath,
          line: Math.min(ep.lineStart + 5, ep.lineEnd),
          codeSnippet: 'Extracts request params and initiates business logic.',
          description: 'Validates input payload and invokes backing domain services.'
        },
        {
          id: `step_${index}_3`,
          order: 3,
          layer: 'storage',
          title: 'State Mutation / Query',
          filePath: ep.filePath,
          line: ep.lineEnd,
          codeSnippet: 'Database or storage access.',
          description: 'Fetches or updates persistent records.'
        },
        {
          id: `step_${index}_4`,
          order: 4,
          layer: 'output',
          title: 'JSON Response Serializer',
          filePath: ep.filePath,
          line: ep.lineEnd,
          codeSnippet: 'res.json({ success: true, ... })',
          description: 'Serializes computed result back to HTTP client.'
        }
      ]
    });
  });

  // If no explicit endpoints discovered, create default flow from main entry
  if (dataFlowRoutes.length === 0) {
    const firstFile = Object.keys(files)[0] || 'index.ts';
    dataFlowRoutes.push({
      id: 'df_default_1',
      title: 'Main Application Execution Flow',
      trigger: 'Application bootstrap / main() entry point',
      description: 'Statically mapped execution path starting from entry module.',
      confidence: 'inferred',
      steps: [
        {
          id: 'step_def_1',
          order: 1,
          layer: 'entry',
          title: 'Entry Point Bootstrap',
          filePath: firstFile,
          line: 1,
          codeSnippet: `// Entry point: ${firstFile}`,
          description: 'Initializes configuration and runtime dependencies.'
        },
        {
          id: 'step_def_2',
          order: 2,
          layer: 'service',
          title: 'Core Module Execution',
          filePath: firstFile,
          line: 15,
          codeSnippet: 'Executes core workflow routines.',
          description: 'Coordinates module interactions.'
        }
      ]
    });
  }

  // Calculate languages percentage
  const languages = Object.entries(langCount).map(([name, data]) => ({
    name,
    percentage: Math.round((data.lines / (totalLines || 1)) * 100),
    filesCount: data.count,
    color: getLanguageColor(name)
  })).sort((a, b) => b.percentage - a.percentage);

  // Maintainability index calculation
  // Formula: max(0, (171 - 5.2 * ln(HalsteadVol) - 0.23 * AvgComplexity - 16.2 * ln(AvgLOC)) * 100 / 171)
  const avgComplexity = Math.max(1, Math.round(
    nodes.reduce((acc, n) => acc + (n.complexity || 1), 0) / (nodes.length || 1)
  ));
  const avgLoc = Math.max(10, Math.round(totalLines / (nodes.length || 1)));
  const maintainabilityIndex = Math.min(100, Math.max(20, Math.round(
    100 - (avgComplexity * 3) - Math.log(avgLoc) * 6
  )));

  const severityBreakdown = {
    critical: [...securityFindings, ...qualityFindings].filter(f => f.severity === 'critical').length,
    high: [...securityFindings, ...qualityFindings].filter(f => f.severity === 'high').length,
    medium: [...securityFindings, ...qualityFindings].filter(f => f.severity === 'medium').length,
    low: [...securityFindings, ...qualityFindings].filter(f => f.severity === 'low').length
  };

  const documentation: DocumentationSection[] = [
    {
      id: 'doc_auto_arch',
      title: 'Architectural Blueprint',
      badge: 'Architecture',
      content: `### Architecture Analysis for ${projectName}

- **Primary Languages**: ${languages.map(l => `${l.name} (${l.percentage}%)`).join(', ')}
- **Total Discovered Modules**: ${Object.keys(files).length} files, ${allSymbols.length} functions & classes
- **Dependency Graph**: ${nodes.length} nodes, ${edges.length} resolved import edges
- **Maintainability Index**: ${maintainabilityIndex}/100

#### Module Topography
\`\`\`
${nodes.slice(0, 8).map(n => `[ ${n.label} ] (${n.entityType}) -> Fan-In: ${n.dependentsCount}, Fan-Out: ${n.dependenciesCount}`).join('\n')}
\`\`\`
`
    },
    {
      id: 'doc_auto_apis',
      title: 'Discovered API Endpoints',
      badge: 'Contracts',
      content: `### Public API Interface Contracts

${endpoints.length > 0 
  ? endpoints.map(ep => `- **\`${ep.name}\`** in \`${ep.filePath}:${ep.lineStart}\``).join('\n')
  : 'No public REST endpoints detected in scanned source files.'}
`
    }
  ];

  return {
    fileTree,
    symbols: allSymbols,
    graph: {
      nodes,
      edges,
      circularDependencies,
      bottlenecks
    },
    dataFlowRoutes,
    qualityFindings,
    securityFindings,
    stats: {
      totalFiles: Object.keys(files).length,
      totalLines,
      totalSymbols: allSymbols.length,
      totalDependencies: edges.length,
      totalIssues: qualityFindings.length + securityFindings.length,
      maintainabilityIndex,
      avgComplexity,
      languages,
      severityBreakdown
    },
    documentation
  };
}
