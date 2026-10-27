import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  MarkerType,
  Node,
  Edge,
  Handle,
  Position
} from '@xyflow/react';
import {
  Search,
  Filter,
  RotateCcw,
  Maximize2,
  Code2,
  Bot,
  ExternalLink,
  Layers,
  FileCode,
  ShieldAlert,
  ArrowRight,
  Info,
  X
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext.js';
import { api } from '../../services/api.js';
import { ArchGraphNode, ArchGraphEdge, GraphData } from '../../types/index.js';

// Custom Architecture Node Component
const CustomArchNode: React.FC<{ data: ArchGraphNode & { isHighlighted?: boolean } }> = ({ data }) => {
  const getNodeBorder = () => {
    if (data.isHighlighted) return 'border-cyan-400 ring-2 ring-cyan-400/50 shadow-cyan-500/30';
    switch (data.entityType) {
      case 'application': return 'border-indigo-500 bg-[#16203a]';
      case 'service': return 'border-emerald-500 bg-[#12232a]';
      case 'class': return 'border-purple-500 bg-[#1e1933]';
      case 'package': return 'border-blue-500 bg-[#131f38]';
      default: return 'border-[#2d3d5f] bg-[#11192b]';
    }
  };

  const getTypeBadge = () => {
    switch (data.entityType) {
      case 'application': return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30';
      case 'service': return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
      case 'class': return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
      case 'package': return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      default: return 'bg-slate-700/30 text-slate-400 border-slate-700/50';
    }
  };

  return (
    <div
      className={`px-3.5 py-2.5 rounded-xl border-2 shadow-lg min-w-[170px] max-w-[240px] text-left transition-all ${getNodeBorder()}`}
    >
      <Handle type="target" position={Position.Top} className="w-2 h-2 !bg-cyan-400" />
      
      <div className="flex items-center justify-between mb-1.5">
        <span className={`text-[9px] uppercase font-mono px-1.5 py-0.5 rounded border ${getTypeBadge()}`}>
          {data.entityType}
        </span>
        {data.issueCount !== undefined && data.issueCount > 0 && (
          <span className="flex items-center space-x-0.5 text-[9px] font-mono text-amber-400 bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-800/40">
            <ShieldAlert className="w-2.5 h-2.5" />
            <span>{data.issueCount}</span>
          </span>
        )}
      </div>

      <div className="font-bold text-xs text-slate-100 truncate">{data.label}</div>
      <div className="text-[10px] text-slate-400 truncate font-mono mt-0.5">
        {data.filePath || data.explanation}
      </div>

      <div className="mt-2 pt-1.5 border-t border-slate-700/40 flex items-center justify-between text-[9px] text-slate-400 font-mono">
        <span>In: {data.dependentsCount || 0}</span>
        <span>Out: {data.dependenciesCount || 0}</span>
        {data.complexity ? <span>Cx: {data.complexity}</span> : null}
      </div>

      <Handle type="source" position={Position.Bottom} className="w-2 h-2 !bg-cyan-400" />
    </div>
  );
};

const nodeTypes = {
  customArch: CustomArchNode
};

export const ArchitectureMap: React.FC = () => {
  const { currentProject, setSelectedFile, setCurrentView } = useProject();

  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [selectedNode, setSelectedNode] = useState<ArchGraphNode | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  // Fetch graph data
  useEffect(() => {
    if (!currentProject) return;
    const fetchGraph = async () => {
      try {
        const data = await api.getGraph(currentProject.id);
        setGraphData(data);
      } catch (err) {
        console.error('Failed to load architecture graph:', err);
      }
    };
    fetchGraph();
  }, [currentProject]);

  // Layout graph nodes hierarchically
  useEffect(() => {
    if (!graphData) return;

    let filteredRawNodes = graphData.nodes;
    if (filterType !== 'all') {
      filteredRawNodes = filteredRawNodes.filter(n => n.entityType === filterType);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filteredRawNodes = filteredRawNodes.filter(
        n => n.label.toLowerCase().includes(q) || (n.filePath && n.filePath.toLowerCase().includes(q))
      );
    }

    const filteredNodeIds = new Set(filteredRawNodes.map(n => n.id));

    // Calculate grid / dag coordinates
    const cols = 3;
    const xGap = 280;
    const yGap = 160;

    const rfNodes: Node[] = filteredRawNodes.map((n, idx) => {
      const isSelected = selectedNode?.id === n.id;
      const isHighlighted = isSelected || (selectedNode && graphData.edges.some(
        e => (e.source === selectedNode.id && e.target === n.id) || (e.target === selectedNode.id && e.source === n.id)
      ));

      // Root application node on top
      if (n.entityType === 'application') {
        return {
          id: n.id,
          type: 'customArch',
          position: { x: 380, y: 30 },
          data: { ...n, isHighlighted }
        };
      }

      const col = (idx - 1) % cols;
      const row = Math.floor((idx - 1) / cols);

      return {
        id: n.id,
        type: 'customArch',
        position: { x: 100 + col * xGap, y: 220 + row * yGap },
        data: { ...n, isHighlighted }
      };
    });

    const rfEdges: Edge[] = graphData.edges
      .filter(e => filteredNodeIds.has(e.source) && filteredNodeIds.has(e.target))
      .map(e => {
        const isConnected = selectedNode && (e.source === selectedNode.id || e.target === selectedNode.id);
        return {
          id: e.id,
          source: e.source,
          target: e.target,
          label: e.label || e.relationType,
          type: 'smoothstep',
          animated: isConnected ? true : false,
          style: {
            stroke: isConnected ? '#38bdf8' : '#334155',
            strokeWidth: isConnected ? 2.5 : 1.5
          },
          labelStyle: { fill: '#94a3b8', fontSize: 10, fontFamily: 'monospace' },
          labelBgStyle: { fill: '#0f172a', fillOpacity: 0.8 },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: isConnected ? '#38bdf8' : '#475569',
            width: 14,
            height: 14
          }
        };
      });

    setNodes(rfNodes);
    setEdges(rfEdges);
  }, [graphData, filterType, searchQuery, selectedNode]);

  const onNodeClick = useCallback((event: React.MouseEvent, node: Node) => {
    const raw = graphData?.nodes.find(n => n.id === node.id);
    if (raw) {
      setSelectedNode(raw);
      setAiExplanation(null);
    }
  }, [graphData]);

  const handleExplainWithAi = async () => {
    if (!selectedNode || !currentProject) return;
    try {
      setLoadingAi(true);
      const text = await api.explainEntity(
        currentProject.id,
        selectedNode.label,
        selectedNode.filePath || 'application'
      );
      setAiExplanation(text);
    } catch (err: any) {
      setAiExplanation('Failed to generate AI explanation.');
    } finally {
      setLoadingAi(false);
    }
  };

  const handleOpenSource = () => {
    if (selectedNode?.filePath) {
      setSelectedFile(selectedNode.filePath);
      setCurrentView('code-explorer');
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0b0f19] overflow-hidden select-none relative">
      {/* Top Filter and Controls Bar */}
      <div className="h-14 px-6 border-b border-[#1e293b] flex items-center justify-between bg-[#0e1424] z-10 flex-shrink-0">
        <div className="flex items-center space-x-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search components..."
              className="bg-[#141e33] border border-[#233357] rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 w-48"
            />
          </div>

          <div className="flex items-center space-x-1.5 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={filterType}
              onChange={e => setFilterType(e.target.value)}
              className="bg-[#141e33] border border-[#233357] rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none"
            >
              <option value="all">All Entity Types</option>
              <option value="application">Applications</option>
              <option value="service">Services</option>
              <option value="class">Classes / Controllers</option>
              <option value="package">Packages / Routes</option>
              <option value="file">Files</option>
            </select>
          </div>

          {(searchQuery || filterType !== 'all') && (
            <button
              onClick={() => { setSearchQuery(''); setFilterType('all'); }}
              className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center space-x-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        {/* Legend */}
        <div className="hidden lg:flex items-center space-x-4 text-[11px] text-slate-400 font-mono">
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500"></span>
            <span>App</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span>
            <span>Service</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-purple-500"></span>
            <span>Class</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-blue-500"></span>
            <span>Package</span>
          </div>
        </div>
      </div>

      {/* Main Canvas and Details Drawer */}
      <div className="flex-1 flex relative overflow-hidden">
        <div className="flex-1 h-full">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={onNodeClick}
            nodeTypes={nodeTypes}
            fitView
            minZoom={0.2}
            maxZoom={2}
          >
            <Background color="#1e293b" gap={20} size={1} />
            <Controls className="!bg-[#11192b] !border-[#1e293b]" />
            <MiniMap
              nodeColor={(node: any) => {
                switch (node.data?.entityType) {
                  case 'application': return '#6366f1';
                  case 'service': return '#10b981';
                  case 'class': return '#a855f7';
                  default: return '#3b82f6';
                }
              }}
              className="!bg-[#0c1322] !border-[#1e293b]"
              maskColor="rgba(11, 15, 25, 0.7)"
            />
          </ReactFlow>
        </div>

        {/* Right Details Panel */}
        {selectedNode && (
          <div className="w-80 md:w-96 bg-[#0f172a] border-l border-[#1e293b] flex flex-col h-full shadow-2xl z-20 overflow-y-auto">
            {/* Header */}
            <div className="p-4 border-b border-[#1e293b] flex items-center justify-between bg-[#121c33]">
              <div className="flex items-center space-x-2">
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">
                  {selectedNode.entityType}
                </span>
                <span className="text-xs font-bold text-white truncate">{selectedNode.label}</span>
              </div>
              <button
                onClick={() => setSelectedNode(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content Details */}
            <div className="p-4 space-y-4 text-xs">
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-mono tracking-wider">File Path</span>
                <div className="text-slate-200 font-mono mt-0.5 break-all">
                  {selectedNode.filePath || 'Root Application Entry'}
                </div>
              </div>

              <div>
                <span className="text-[10px] text-slate-500 uppercase font-mono tracking-wider">Summary</span>
                <p className="text-slate-300 mt-0.5 leading-relaxed">
                  {selectedNode.explanation}
                </p>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-[#141f36] p-2 rounded-lg border border-[#202f50]">
                  <div className="text-slate-100 font-bold font-mono">{selectedNode.loc || 'N/A'}</div>
                  <div className="text-[9px] text-slate-500 uppercase font-mono">LOC</div>
                </div>
                <div className="bg-[#141f36] p-2 rounded-lg border border-[#202f50]">
                  <div className="text-cyan-400 font-bold font-mono">{selectedNode.dependenciesCount || 0}</div>
                  <div className="text-[9px] text-slate-500 uppercase font-mono">Dependencies</div>
                </div>
                <div className="bg-[#141f36] p-2 rounded-lg border border-[#202f50]">
                  <div className="text-emerald-400 font-bold font-mono">{selectedNode.dependentsCount || 0}</div>
                  <div className="text-[9px] text-slate-500 uppercase font-mono">Dependents</div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-2 pt-2">
                {selectedNode.filePath && (
                  <button
                    onClick={handleOpenSource}
                    className="flex-1 py-2 px-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold flex items-center justify-center space-x-1.5 transition-colors"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>View Code</span>
                  </button>
                )}
                <button
                  onClick={handleExplainWithAi}
                  disabled={loadingAi}
                  className="flex-1 py-2 px-3 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 border border-indigo-500/40 font-semibold flex items-center justify-center space-x-1.5 transition-colors"
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>{loadingAi ? 'Explaining...' : 'Explain AI'}</span>
                </button>
              </div>

              {/* AI Explanation Box */}
              {aiExplanation && (
                <div className="mt-4 p-3.5 rounded-xl bg-[#11192e] border border-[#223559] space-y-2">
                  <div className="flex items-center space-x-1.5 text-cyan-400 font-bold text-[11px]">
                    <Bot className="w-3.5 h-3.5" />
                    <span>Grounded AI Architecture Explanation</span>
                  </div>
                  <div className="text-[11px] text-slate-300 leading-relaxed whitespace-pre-wrap font-sans">
                    {aiExplanation}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
