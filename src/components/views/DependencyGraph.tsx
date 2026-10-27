import React, { useState, useEffect } from 'react';
import {
  GitFork,
  Table,
  Network,
  AlertTriangle,
  Search,
  ArrowRight,
  Filter,
  CheckCircle2,
  ExternalLink,
  Flame,
  Layers
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext.js';
import { api } from '../../services/api.js';
import { GraphData, ArchGraphEdge, ArchGraphNode } from '../../types/index.js';

export const DependencyGraph: React.FC = () => {
  const { currentProject, setSelectedFile, setCurrentView } = useProject();

  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [viewMode, setViewMode] = useState<'graph' | 'table'>('table');
  const [filterQuery, setFilterQuery] = useState('');
  const [selectedEdge, setSelectedEdge] = useState<ArchGraphEdge | null>(null);

  useEffect(() => {
    if (!currentProject) return;
    const load = async () => {
      try {
        const data = await api.getGraph(currentProject.id);
        setGraphData(data);
      } catch (err) {
        console.error('Failed to load dependency data:', err);
      }
    };
    load();
  }, [currentProject]);

  if (!graphData) {
    return <div className="p-8 text-slate-400">Loading dependency graph...</div>;
  }

  const filteredEdges = graphData.edges.filter(e => {
    if (!filterQuery.trim()) return true;
    const q = filterQuery.toLowerCase();
    return (
      e.source.toLowerCase().includes(q) ||
      e.target.toLowerCase().includes(q) ||
      (e.sourceFile && e.sourceFile.toLowerCase().includes(q)) ||
      (e.targetFile && e.targetFile.toLowerCase().includes(q))
    );
  });

  return (
    <div className="flex-1 overflow-y-auto bg-[#0b0f19] p-8 space-y-6 text-slate-100">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#1e293b]">
        <div>
          <div className="flex items-center space-x-2 text-cyan-400 text-xs font-mono mb-1">
            <GitFork className="w-4 h-4" />
            <span>Dependency Matrix & Cycle Detection</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Dependency Explorer</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Inspecting {graphData.edges.length} resolved relationships across {graphData.nodes.length} modules
          </p>
        </div>

        {/* View Switcher & Search */}
        <div className="flex items-center space-x-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filterQuery}
              onChange={e => setFilterQuery(e.target.value)}
              placeholder="Filter dependencies..."
              className="bg-[#121a2c] border border-[#22314d] rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 w-48"
            />
          </div>

          <div className="flex bg-[#121a2c] border border-[#22314d] rounded-lg p-0.5 text-xs">
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1 rounded-md font-semibold flex items-center space-x-1.5 transition-colors ${
                viewMode === 'table' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Table className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
            <button
              onClick={() => setCurrentView('architecture')}
              className="px-3 py-1 rounded-md font-semibold text-slate-400 hover:text-white flex items-center space-x-1.5 transition-colors"
            >
              <Network className="w-3.5 h-3.5" />
              <span>Architecture Map</span>
            </button>
          </div>
        </div>
      </div>

      {/* Circular Dependency Warning Banner */}
      {graphData.circularDependencies.length > 0 ? (
        <div className="p-4 rounded-xl bg-red-950/50 border border-red-500/40 text-red-200 text-xs space-y-2">
          <div className="flex items-center space-x-2 font-bold text-red-400">
            <AlertTriangle className="w-4 h-4" />
            <span>Circular Dependency Warning Detected!</span>
          </div>
          <p className="text-slate-300">
            Static analysis detected {graphData.circularDependencies.length} circular dependency loops. Circular imports create initialization hazards and tight coupling.
          </p>
          <div className="space-y-1 font-mono text-[11px] pt-1">
            {graphData.circularDependencies.map((c, i) => (
              <div key={i} className="p-2 rounded bg-black/40 border border-red-900/40 text-red-300">
                Loop {i + 1}: {c.cycle.join(' ➔ ')}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-emerald-300 text-xs flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span>No circular dependency loops detected in current codebase topology. Acyclic graph structure verified.</span>
        </div>
      )}

      {/* Bottlenecks / Highly Connected Modules */}
      {graphData.bottlenecks.length > 0 && (
        <div className="bg-[#101728] border border-[#1e2a44] rounded-xl p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 flex items-center space-x-1.5">
            <Flame className="w-4 h-4 text-amber-400" />
            <span>High-Coupling Bottlenecks (Highest Fan-In / Fan-Out)</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {graphData.bottlenecks.map(b => (
              <div key={b.id} className="p-3 rounded-lg bg-[#0e1424] border border-[#1d2943] text-xs">
                <div className="font-bold text-slate-100 truncate">{b.name}</div>
                <div className="flex items-center justify-between text-slate-400 text-[11px] font-mono mt-2">
                  <span>Fan-In: <b className="text-cyan-400">{b.fanIn}</b></span>
                  <span>Fan-Out: <b className="text-purple-400">{b.fanOut}</b></span>
                  <span>Score: <b className="text-amber-400">{b.score.toFixed(1)}</b></span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dependency Table */}
      <div className="bg-[#101728] border border-[#1e2a44] rounded-xl overflow-hidden shadow-xl">
        <div className="px-5 py-3 border-b border-[#1e2a44] bg-[#121a2c] flex items-center justify-between text-xs font-semibold text-slate-300">
          <span>Source Component</span>
          <span>Relationship</span>
          <span>Target Component</span>
          <span>Confidence</span>
        </div>

        <div className="divide-y divide-[#1e2a44]/50 max-h-[500px] overflow-y-auto">
          {filteredEdges.map(edge => {
            const isSelected = selectedEdge?.id === edge.id;
            return (
              <div
                key={edge.id}
                onClick={() => setSelectedEdge(edge)}
                className={`px-5 py-3 flex items-center justify-between text-xs cursor-pointer transition-colors ${
                  isSelected ? 'bg-indigo-600/20' : 'hover:bg-[#131b2e]'
                }`}
              >
                {/* Source */}
                <div className="w-1/3 truncate">
                  <div className="font-semibold text-slate-200 font-mono truncate">{edge.source}</div>
                  {edge.sourceFile && (
                    <div className="text-[10px] text-slate-500 font-mono truncate">{edge.sourceFile}</div>
                  )}
                </div>

                {/* Relation Badge */}
                <div className="flex items-center space-x-1.5 px-3 py-1 rounded bg-[#0d1424] border border-[#1f2b45] text-cyan-400 font-mono text-[10px]">
                  <span>{edge.relationType}</span>
                  <ArrowRight className="w-3 h-3 text-slate-500" />
                </div>

                {/* Target */}
                <div className="w-1/3 truncate text-right">
                  <div className="font-semibold text-slate-200 font-mono truncate">{edge.target}</div>
                  {edge.targetFile && (
                    <div className="text-[10px] text-slate-500 font-mono truncate">{edge.targetFile}</div>
                  )}
                </div>

                {/* Confidence */}
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/60 text-emerald-400 border border-emerald-800/40">
                  {edge.confidence}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
