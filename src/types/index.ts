export type ProjectSource = 'github' | 'upload' | 'demo';

export type AnalysisStatus = 'idle' | 'analyzing' | 'ready' | 'failed';

export interface ProjectStats {
  totalFiles: number;
  totalLines: number;
  totalSymbols: number;
  totalDependencies: number;
  totalIssues: number;
  maintainabilityIndex: number; // 0 - 100
  avgComplexity: number;
  languages: { name: string; percentage: number; filesCount: number; color: string }[];
  severityBreakdown: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
}

export interface Project {
  id: string;
  name: string;
  description: string;
  source: ProjectSource;
  repoUrl?: string;
  branch?: string;
  createdAt: string;
  lastAnalyzed: string;
  status: AnalysisStatus;
  stats: ProjectStats;
  isDemo?: boolean;
}

export interface FileNode {
  path: string;
  name: string;
  type: 'file' | 'directory';
  size?: number;
  language?: string;
  linesCount?: number;
  issueCount?: number;
  children?: FileNode[];
}

export type SymbolKind = 'function' | 'class' | 'method' | 'variable' | 'interface' | 'endpoint';

export interface SymbolItem {
  id: string;
  name: string;
  kind: SymbolKind;
  filePath: string;
  lineStart: number;
  lineEnd: number;
  signature: string;
  docstring?: string;
  complexity: number;
  fanIn: number;
  fanOut: number;
  incomingRefs: string[];
  outgoingCalls: string[];
  findingsCount?: number;
}

export type EntityType = 'application' | 'package' | 'directory' | 'file' | 'class' | 'service';

export interface ArchGraphNode {
  id: string;
  label: string;
  entityType: EntityType;
  filePath?: string;
  language?: string;
  loc?: number;
  complexity?: number;
  issueCount?: number;
  explanation: string;
  dependenciesCount?: number;
  dependentsCount?: number;
}

export type RelationshipType = 'imports' | 'calls' | 'inherits' | 'implements' | 'depends_on';

export interface ArchGraphEdge {
  id: string;
  source: string;
  target: string;
  relationType: RelationshipType;
  label?: string;
  confidence: 'verified' | 'inferred';
  sourceFile?: string;
  targetFile?: string;
  line?: number;
}

export interface GraphData {
  nodes: ArchGraphNode[];
  edges: ArchGraphEdge[];
  circularDependencies: { cycle: string[]; length: number }[];
  bottlenecks: { id: string; name: string; fanIn: number; fanOut: number; score: number }[];
}

export interface DataFlowStep {
  id: string;
  order: number;
  layer: 'entry' | 'middleware' | 'controller' | 'service' | 'storage' | 'output';
  title: string;
  filePath: string;
  line: number;
  codeSnippet: string;
  description: string;
}

export interface DataFlowRoute {
  id: string;
  title: string;
  endpoint?: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'EVENT';
  trigger: string;
  description: string;
  confidence: 'verified' | 'inferred';
  steps: DataFlowStep[];
}

export type QualityFindingType =
  | 'unused_code'
  | 'duplicate_logic'
  | 'complexity_hotspot'
  | 'performance_bottleneck';

export interface QualityFinding {
  id: string;
  type: QualityFindingType;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  confidence: number; // 0 - 100
  filePath: string;
  lineStart: number;
  lineEnd: number;
  codeSnippet: string;
  explanation: string;
  recommendation: string;
  similarityPct?: number; // for duplicate logic
  relatedLocations?: { filePath: string; lineStart: number; lineEnd: number }[];
  cyclomaticScore?: number;
}

export type SecurityCategory =
  | 'injection'
  | 'secrets'
  | 'auth'
  | 'path_traversal'
  | 'prototype_pollution'
  | 'crypto'
  | 'network';

export interface SecurityFinding {
  id: string;
  category: SecurityCategory;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  confidence: number;
  filePath: string;
  lineStart: number;
  lineEnd: number;
  maskedSnippet: string;
  whyProblem: string;
  remediation: string;
  cweId?: string;
  ruleId: string;
}

export interface DocumentationSection {
  id: string;
  title: string;
  badge: string;
  content: string;
}

export interface Citation {
  filePath: string;
  lineStart?: number;
  lineEnd?: number;
  symbol?: string;
  snippet?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  citations?: Citation[];
  suggestedFollowUps?: string[];
  isThinking?: boolean;
}

export interface PipelineStage {
  id: number;
  name: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  message: string;
  durationMs?: number;
}

export interface AnalysisRun {
  runId: string;
  projectId: string;
  status: 'running' | 'completed' | 'failed';
  progress: number;
  currentStageIndex: number;
  stages: PipelineStage[];
  error?: string;
}

export interface AnalysisConfig {
  languages: string[];
  includeTests: boolean;
  includeGenerated: boolean;
  depth: 'full' | 'quick';
  customExclusions?: string[];
}
