import React, { useState, useEffect } from 'react';
import {
  Folder,
  FolderOpen,
  FileCode,
  Search,
  ChevronRight,
  ChevronDown,
  Copy,
  Check,
  Bot,
  Sparkles,
  ShieldAlert,
  AlertTriangle,
  FunctionSquare,
  Boxes,
  Code2,
  ExternalLink,
  Layers
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext.js';
import { api } from '../../services/api.js';
import { FileNode, SymbolItem, QualityFinding, SecurityFinding } from '../../types/index.js';

export const CodeExplorer: React.FC = () => {
  const { currentProject, selectedFile, setSelectedFile, selectedSymbol, setSelectedSymbol } = useProject();

  const [fileTree, setFileTree] = useState<FileNode[]>([]);
  const [fileContent, setFileContent] = useState<string>('');
  const [fileLines, setFileLines] = useState<number>(0);
  const [symbols, setSymbols] = useState<SymbolItem[]>([]);
  const [findings, setFindings] = useState<(QualityFinding | SecurityFinding)[]>([]);

  const [treeSearch, setTreeSearch] = useState('');
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['src', 'routers', 'services']));
  const [codeSearch, setCodeSearch] = useState('');
  const [copied, setCopied] = useState(false);

  // AI Explanation state
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [detailLevel, setDetailLevel] = useState<'concise' | 'deep'>('concise');

  // Load project file tree & symbols
  useEffect(() => {
    if (!currentProject) return;

    const loadProject = async () => {
      try {
        const [tree, syms, finds] = await Promise.all([
          api.getFileTree(currentProject.id),
          api.getSymbols(currentProject.id),
          api.getFindings(currentProject.id)
        ]);

        setFileTree(tree);
        setSymbols(syms);
        setFindings([...finds.qualityFindings, ...finds.securityFindings]);

        // Select first file if none selected
        if (!selectedFile) {
          const findFirstFile = (nodes: FileNode[]): string | null => {
            for (const n of nodes) {
              if (n.type === 'file') return n.path;
              if (n.children) {
                const f = findFirstFile(n.children);
                if (f) return f;
              }
            }
            return null;
          };
          const first = findFirstFile(tree);
          if (first) setSelectedFile(first);
        }
      } catch (err) {
        console.error('Failed to load explorer data:', err);
      }
    };

    loadProject();
  }, [currentProject]);

  // Load content when selectedFile changes
  useEffect(() => {
    if (!currentProject || !selectedFile) return;

    const loadContent = async () => {
      try {
        const res = await api.getFileContent(currentProject.id, selectedFile);
        setFileContent(res.content);
        setFileLines(res.lines);
        setAiExplanation(null);
      } catch (err) {
        console.error('Failed to load file content:', err);
      }
    };

    loadContent();
  }, [currentProject, selectedFile]);

  const toggleFolder = (path: string) => {
    setExpandedFolders(prev => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(fileContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExplainWithAi = async () => {
    if (!currentProject || !selectedFile) return;
    try {
      setLoadingAi(true);
      const entity = selectedSymbol ? selectedSymbol.name : selectedFile.split('/').pop() || selectedFile;
      const res = await api.explainEntity(currentProject.id, entity, selectedFile, detailLevel);
      setAiExplanation(res);
    } catch (err) {
      setAiExplanation('Failed to generate AI code explanation.');
    } finally {
      setLoadingAi(false);
    }
  };

  // Symbols for currently selected file
  const fileSymbols = symbols.filter(s => s.filePath === selectedFile);
  const fileFindings = findings.filter(f => f.filePath === selectedFile);

  // Render file tree recursively
  const renderTree = (nodes: FileNode[]) => {
    return (
      <div className="space-y-0.5">
        {nodes.map(node => {
          if (treeSearch && !node.path.toLowerCase().includes(treeSearch.toLowerCase())) {
            return null;
          }

          if (node.type === 'directory') {
            const isExpanded = expandedFolders.has(node.path);
            return (
              <div key={node.path}>
                <button
                  onClick={() => toggleFolder(node.path)}
                  className="w-full px-2 py-1 flex items-center space-x-1.5 text-xs text-slate-300 hover:text-white hover:bg-[#141e33] rounded transition-colors text-left font-medium"
                >
                  {isExpanded ? <ChevronDown className="w-3.5 h-3.5 text-slate-500" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-500" />}
                  {isExpanded ? <FolderOpen className="w-4 h-4 text-cyan-400" /> : <Folder className="w-4 h-4 text-cyan-400" />}
                  <span className="truncate">{node.name}</span>
                </button>
                {isExpanded && node.children && (
                  <div className="pl-4 border-l border-[#1e2a44] ml-2">
                    {renderTree(node.children)}
                  </div>
                )}
              </div>
            );
          }

          const isSelected = selectedFile === node.path;
          const nodeIssues = findings.filter(f => f.filePath === node.path);

          return (
            <button
              key={node.path}
              onClick={() => {
                setSelectedFile(node.path);
                setSelectedSymbol(null);
              }}
              className={`w-full px-2 py-1 flex items-center justify-between text-xs rounded transition-colors text-left ${
                isSelected
                  ? 'bg-cyan-600/20 text-cyan-300 font-semibold border-l-2 border-cyan-400'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#131d33]'
              }`}
            >
              <div className="flex items-center space-x-1.5 truncate">
                <FileCode className={`w-3.5 h-3.5 ${isSelected ? 'text-cyan-400' : 'text-slate-500'}`} />
                <span className="truncate">{node.name}</span>
              </div>
              {nodeIssues.length > 0 && (
                <span className="text-[10px] font-mono px-1 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {nodeIssues.length}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  const codeLinesArray = fileContent.split('\n');

  return (
    <div className="flex-1 flex h-full bg-[#0b0f19] overflow-hidden select-none">
      {/* LEFT PANEL: File Tree */}
      <div className="w-64 bg-[#0d1322] border-r border-[#1e293b] flex flex-col h-full flex-shrink-0">
        <div className="p-3 border-b border-[#1e293b]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono mb-2">
            Repository Files
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={treeSearch}
              onChange={e => setTreeSearch(e.target.value)}
              placeholder="Search files..."
              className="w-full bg-[#131b2e] border border-[#202c47] rounded-lg pl-8 pr-2 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {renderTree(fileTree)}
        </div>
      </div>

      {/* CENTER PANEL: Code Viewer */}
      <div className="flex-1 flex flex-col h-full bg-[#0a0e17] overflow-hidden">
        {/* Code Bar Header */}
        <div className="h-11 px-4 border-b border-[#1e293b] flex items-center justify-between bg-[#0e1424]">
          <div className="flex items-center space-x-2 text-xs font-mono text-slate-300 truncate">
            <span className="text-cyan-400 font-semibold">{selectedFile || 'Select a file'}</span>
            {selectedFile && (
              <span className="text-slate-500">({fileLines} lines)</span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleCopyCode}
              className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-[#1a2336] transition-colors"
              title="Copy file contents"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Inline Findings Bar if any findings in file */}
        {fileFindings.length > 0 && (
          <div className="px-4 py-2 bg-amber-950/40 border-b border-amber-800/30 flex items-center justify-between text-xs text-amber-300">
            <div className="flex items-center space-x-2">
              <ShieldAlert className="w-4 h-4 text-amber-400 flex-shrink-0" />
              <span>
                {fileFindings.length} analysis finding(s) detected in this file ({fileFindings.map(f => f.title).slice(0, 2).join(', ')})
              </span>
            </div>
          </div>
        )}

        {/* Code Editor Body with Line Numbers */}
        <div className="flex-1 overflow-y-auto font-mono text-xs text-slate-200 p-4">
          <div className="table w-full">
            {codeLinesArray.map((line, idx) => {
              const lineNum = idx + 1;
              const hasFinding = fileFindings.find(f => lineNum >= f.lineStart && lineNum <= f.lineEnd);

              return (
                <div
                  key={idx}
                  className={`table-row hover:bg-[#141f36] ${
                    hasFinding ? 'bg-amber-950/30 border-l-2 border-amber-500' : ''
                  }`}
                >
                  <span className="table-cell select-none pr-4 text-right text-slate-600 text-[11px] w-10">
                    {lineNum}
                  </span>
                  <span className="table-cell whitespace-pre font-mono leading-relaxed pl-2">
                    {line}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: Symbols & AI Explanation */}
      <div className="w-80 md:w-96 bg-[#0d1322] border-l border-[#1e293b] flex flex-col h-full flex-shrink-0 overflow-y-auto">
        {/* Header */}
        <div className="p-3 border-b border-[#1e293b] flex items-center justify-between bg-[#101729]">
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-200">
            <FunctionSquare className="w-4 h-4 text-purple-400" />
            <span>Discovered Symbols ({fileSymbols.length})</span>
          </div>
          <button
            onClick={handleExplainWithAi}
            disabled={loadingAi}
            className="px-2.5 py-1 text-[11px] font-semibold rounded bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 border border-indigo-500/40 flex items-center space-x-1"
          >
            <Bot className="w-3 h-3" />
            <span>{loadingAi ? 'Thinking...' : 'Explain with AI'}</span>
          </button>
        </div>

        {/* AI Explanation Box */}
        {aiExplanation && (
          <div className="p-4 bg-[#111a2f] border-b border-[#213254] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-cyan-400 flex items-center space-x-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Grounded AI Explanation</span>
              </span>
              <div className="flex text-[10px] space-x-1">
                <button
                  onClick={() => { setDetailLevel('concise'); handleExplainWithAi(); }}
                  className={`px-1.5 py-0.5 rounded ${detailLevel === 'concise' ? 'bg-cyan-600 text-white' : 'text-slate-400'}`}
                >
                  Concise
                </button>
                <button
                  onClick={() => { setDetailLevel('deep'); handleExplainWithAi(); }}
                  className={`px-1.5 py-0.5 rounded ${detailLevel === 'deep' ? 'bg-cyan-600 text-white' : 'text-slate-400'}`}
                >
                  Deep
                </button>
              </div>
            </div>
            <div className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
              {aiExplanation}
            </div>
          </div>
        )}

        {/* Symbols List */}
        <div className="p-3 space-y-2">
          {fileSymbols.length > 0 ? (
            fileSymbols.map(sym => {
              const isSelected = selectedSymbol?.id === sym.id;
              return (
                <div
                  key={sym.id}
                  onClick={() => setSelectedSymbol(sym)}
                  className={`p-3 rounded-lg border text-xs cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-[#15233d] border-purple-500 shadow-md ring-1 ring-purple-500/40'
                      : 'bg-[#11182a] border-[#1e2a44] hover:border-[#2b3c5e]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-slate-100 truncate">{sym.name}</span>
                    <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 rounded bg-purple-950/70 text-purple-300 border border-purple-800/40">
                      {sym.kind}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-400 font-mono truncate mb-2">
                    {sym.signature}
                  </div>

                  <div className="pt-2 border-t border-[#1d273f] flex items-center justify-between text-[10px] text-slate-500 font-mono">
                    <span>Lines {sym.lineStart}-{sym.lineEnd}</span>
                    <span>Complexity: {sym.complexity}</span>
                  </div>

                  {sym.docstring && (
                    <p className="text-[11px] text-slate-400 mt-1.5 line-clamp-2">
                      {sym.docstring}
                    </p>
                  )}
                </div>
              );
            })
          ) : (
            <div className="py-8 text-center text-xs text-slate-500">
              No top-level functions or classes extracted in this file.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
