import React, { useState, useEffect } from 'react';
import {
  Search,
  FileCode,
  FunctionSquare,
  AlertOctagon,
  Layers,
  ArrowRight,
  X
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext.js';
import { api } from '../../services/api.js';
import { SymbolItem, QualityFinding, SecurityFinding, FileNode } from '../../types/index.js';

interface SearchResultItem {
  id: string;
  title: string;
  subtitle: string;
  type: 'file' | 'symbol' | 'finding' | 'module';
  filePath: string;
  line?: number;
}

export const GlobalSearchModal: React.FC = () => {
  const {
    currentProject,
    searchModalOpen,
    setSearchModalOpen,
    setCurrentView,
    setSelectedFile,
    setSelectedSymbol
  } = useProject();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const [allSymbols, setAllSymbols] = useState<SymbolItem[]>([]);
  const [allFindings, setAllFindings] = useState<(QualityFinding | SecurityFinding)[]>([]);
  const [allFilePaths, setAllFilePaths] = useState<string[]>([]);

  useEffect(() => {
    if (!currentProject || !searchModalOpen) return;

    const loadIndex = async () => {
      try {
        const [syms, finds, tree] = await Promise.all([
          api.getSymbols(currentProject.id),
          api.getFindings(currentProject.id),
          api.getFileTree(currentProject.id)
        ]);

        setAllSymbols(syms);
        setAllFindings([...finds.qualityFindings, ...finds.securityFindings]);

        const paths: string[] = [];
        const extractPaths = (nodes: FileNode[]) => {
          for (const node of nodes) {
            if (node.type === 'file') paths.push(node.path);
            if (node.children) extractPaths(node.children);
          }
        };
        extractPaths(tree);
        setAllFilePaths(paths);
      } catch (err) {
        console.error('Failed to load search index:', err);
      }
    };

    loadIndex();
  }, [currentProject, searchModalOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    const q = query.toLowerCase();
    const items: SearchResultItem[] = [];

    // Search files
    for (const p of allFilePaths) {
      if (p.toLowerCase().includes(q)) {
        items.push({
          id: `file_${p}`,
          title: p.split('/').pop() || p,
          subtitle: p,
          type: 'file',
          filePath: p
        });
      }
    }

    // Search symbols
    for (const s of allSymbols) {
      if (s.name.toLowerCase().includes(q) || s.signature.toLowerCase().includes(q)) {
        items.push({
          id: s.id,
          title: s.name,
          subtitle: `${s.kind} in ${s.filePath}:${s.lineStart}`,
          type: 'symbol',
          filePath: s.filePath,
          line: s.lineStart
        });
      }
    }

    // Search findings
    for (const f of allFindings) {
      if (f.title.toLowerCase().includes(q) || (f as any).whyProblem?.toLowerCase().includes(q)) {
        items.push({
          id: f.id,
          title: f.title,
          subtitle: `[${f.severity.toUpperCase()}] ${f.filePath}:${f.lineStart}`,
          type: 'finding',
          filePath: f.filePath,
          line: f.lineStart
        });
      }
    }

    setResults(items.slice(0, 15));
    setSelectedIndex(0);
  }, [query, allFilePaths, allSymbols, allFindings]);

  const handleSelect = (item: SearchResultItem) => {
    setSelectedFile(item.filePath);
    if (item.type === 'symbol') {
      const sym = allSymbols.find(s => s.id === item.id);
      if (sym) setSelectedSymbol(sym);
      setCurrentView('code-explorer');
    } else if (item.type === 'finding') {
      setCurrentView('code-explorer');
    } else if (item.type === 'file') {
      setCurrentView('code-explorer');
    }
    setSearchModalOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev < results.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      handleSelect(results[selectedIndex]);
    } else if (e.key === 'Escape') {
      setSearchModalOpen(false);
    }
  };

  if (!searchModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-start justify-center pt-20 px-4">
      <div className="w-full max-w-xl bg-[#0f172a] border border-[#2d3d5f] rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3 border-b border-[#1e293b] space-x-3 bg-[#111c33]">
          <Search className="w-4 h-4 text-cyan-400" />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search code, functions, classes, endpoints, findings..."
            autoFocus
            className="flex-1 bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
          />
          <button
            onClick={() => setSearchModalOpen(false)}
            className="text-slate-500 hover:text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto p-2 divide-y divide-[#1e293b]/40">
          {results.length > 0 ? (
            results.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`px-3 py-2.5 rounded-lg flex items-center justify-between cursor-pointer transition-colors ${
                    isSelected ? 'bg-indigo-600/25 border border-indigo-500/30 text-white' : 'hover:bg-[#16233d] text-slate-300'
                  }`}
                >
                  <div className="flex items-center space-x-3 truncate">
                    <div className="p-1.5 rounded-md bg-[#1e293b]">
                      {item.type === 'file' && <FileCode className="w-4 h-4 text-cyan-400" />}
                      {item.type === 'symbol' && <FunctionSquare className="w-4 h-4 text-purple-400" />}
                      {item.type === 'finding' && <AlertOctagon className="w-4 h-4 text-amber-400" />}
                      {item.type === 'module' && <Layers className="w-4 h-4 text-blue-400" />}
                    </div>
                    <div className="truncate">
                      <div className="text-xs font-semibold text-slate-100 truncate">{item.title}</div>
                      <div className="text-[11px] text-slate-400 font-mono truncate">{item.subtitle}</div>
                    </div>
                  </div>
                  <ArrowRight className={`w-3.5 h-3.5 flex-shrink-0 ${isSelected ? 'text-cyan-400' : 'text-slate-600'}`} />
                </div>
              );
            })
          ) : query ? (
            <div className="py-12 text-center text-xs text-slate-500">
              No matching files or symbols found for "{query}".
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-slate-500">
              Type keywords such as <code className="text-cyan-400 bg-[#1e293b] px-1 py-0.5 rounded">Order</code>, <code className="text-cyan-400 bg-[#1e293b] px-1 py-0.5 rounded">auth</code>, <code className="text-cyan-400 bg-[#1e293b] px-1 py-0.5 rounded">POST</code>, or file names.
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2 border-t border-[#1e293b] bg-[#0c1424] flex items-center justify-between text-[10px] text-slate-500">
          <div className="flex items-center space-x-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>Esc Close</span>
          </div>
          <span>Codebase Cartographer Spotlight</span>
        </div>
      </div>
    </div>
  );
};
