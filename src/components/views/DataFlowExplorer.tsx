import React, { useState, useEffect } from 'react';
import {
  Workflow,
  ArrowRight,
  Database,
  Layers,
  Code2,
  CheckCircle2,
  Info,
  ExternalLink,
  ShieldAlert,
  Sparkles,
  Server,
  ArrowDown
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext.js';
import { api } from '../../services/api.js';
import { DataFlowRoute, DataFlowStep } from '../../types/index.js';

export const DataFlowExplorer: React.FC = () => {
  const { currentProject, setSelectedFile, setCurrentView } = useProject();

  const [routes, setRoutes] = useState<DataFlowRoute[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string>('');
  const [selectedStep, setSelectedStep] = useState<DataFlowStep | null>(null);

  useEffect(() => {
    if (!currentProject) return;
    const fetchRoutes = async () => {
      try {
        const data = await api.getDataFlow(currentProject.id);
        setRoutes(data);
        if (data.length > 0) {
          setSelectedRouteId(data[0].id);
          setSelectedStep(data[0].steps[0] || null);
        }
      } catch (err) {
        console.error('Failed to load data flow routes:', err);
      }
    };
    fetchRoutes();
  }, [currentProject]);

  const currentRoute = routes.find(r => r.id === selectedRouteId) || routes[0];

  const getLayerColor = (layer: string) => {
    switch (layer) {
      case 'entry': return 'text-indigo-400 bg-indigo-950/60 border-indigo-500/30';
      case 'middleware': return 'text-purple-400 bg-purple-950/60 border-purple-500/30';
      case 'controller': return 'text-cyan-400 bg-cyan-950/60 border-cyan-500/30';
      case 'service': return 'text-blue-400 bg-blue-950/60 border-blue-500/30';
      case 'storage': return 'text-amber-400 bg-amber-950/60 border-amber-500/30';
      case 'output': return 'text-emerald-400 bg-emerald-950/60 border-emerald-500/30';
      default: return 'text-slate-400 bg-slate-900 border-slate-700';
    }
  };

  const handleOpenSource = (step: DataFlowStep) => {
    setSelectedFile(step.filePath);
    setCurrentView('code-explorer');
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#0b0f19] p-8 space-y-6 text-slate-100">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#1e293b]">
        <div>
          <div className="flex items-center space-x-2 text-cyan-400 text-xs font-mono mb-1">
            <Workflow className="w-4 h-4" />
            <span>Static Code Transformation & Route Tracing</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Data-Flow Explorer</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Traces information lifecycle from input ingress through services, ORM queries, and response payloads
          </p>
        </div>

        {/* Route Selector Dropdown */}
        {routes.length > 0 && (
          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-400">Select Pipeline:</span>
            <select
              value={selectedRouteId}
              onChange={e => {
                setSelectedRouteId(e.target.value);
                const found = routes.find(r => r.id === e.target.value);
                if (found) setSelectedStep(found.steps[0] || null);
              }}
              className="bg-[#121a2c] border border-[#22314d] text-xs text-white rounded-lg px-3 py-1.5 focus:outline-none focus:border-cyan-400 font-medium"
            >
              {routes.map(r => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.confidence})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {currentRoute ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Step Pipeline Visualizer */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-[#101728] border border-[#1e2a44] rounded-2xl p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <h2 className="text-base font-bold text-white">{currentRoute.title}</h2>
                  {currentRoute.method && (
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">
                      {currentRoute.method}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-950/70 text-emerald-400 border border-emerald-800/40">
                  {currentRoute.confidence === 'verified' ? 'Statically Verified' : 'Inferred Trace'}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{currentRoute.description}</p>
            </div>

            {/* Step Sequence Flow */}
            <div className="space-y-3">
              {currentRoute.steps.map((step, idx) => {
                const isSelected = selectedStep?.id === step.id;
                return (
                  <React.Fragment key={step.id}>
                    <div
                      onClick={() => setSelectedStep(step)}
                      className={`p-4 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#142038] border-cyan-500 shadow-lg shadow-cyan-500/10 ring-1 ring-cyan-500/40'
                          : 'bg-[#101728] border-[#1e2a44] hover:border-[#2a3c63]'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-6 h-6 rounded-full bg-[#1b2742] text-slate-300 text-xs font-mono font-bold flex items-center justify-center border border-[#2a3c63]">
                            {step.order}
                          </div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="text-xs font-bold text-white">{step.title}</span>
                              <span className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border ${getLayerColor(step.layer)}`}>
                                {step.layer}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                              {step.filePath}:{step.line}
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenSource(step);
                          }}
                          className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center space-x-1"
                        >
                          <Code2 className="w-3.5 h-3.5" />
                          <span>View Line</span>
                        </button>
                      </div>

                      <p className="text-xs text-slate-300 mt-2 pl-9">{step.description}</p>
                    </div>

                    {/* Step Arrow Connector */}
                    {idx < currentRoute.steps.length - 1 && (
                      <div className="flex justify-center -my-1">
                        <ArrowDown className="w-4 h-4 text-cyan-500/70" />
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* Right Col: Selected Step Source Inspector */}
          <div className="bg-[#101728] border border-[#1e2a44] rounded-2xl p-5 h-fit shadow-xl sticky top-8">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 flex items-center space-x-1.5">
              <Code2 className="w-4 h-4 text-cyan-400" />
              <span>Step Source Snippet Inspector</span>
            </h3>

            {selectedStep ? (
              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-mono">Location</span>
                  <div className="text-slate-200 font-mono mt-0.5 break-all">
                    {selectedStep.filePath}:{selectedStep.line}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-mono">Code Snippet</span>
                  <pre className="mt-1 p-3 rounded-lg bg-[#090d16] border border-[#1e2a44] text-[11px] text-cyan-300 font-mono overflow-x-auto whitespace-pre-wrap">
                    {selectedStep.codeSnippet}
                  </pre>
                </div>

                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-mono">Operational Context</span>
                  <p className="text-slate-300 mt-1 leading-relaxed">
                    {selectedStep.description}
                  </p>
                </div>

                <button
                  onClick={() => handleOpenSource(selectedStep)}
                  className="w-full mt-2 py-2 px-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold flex items-center justify-center space-x-2 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open in Code Explorer</span>
                </button>
              </div>
            ) : (
              <div className="text-xs text-slate-500 text-center py-8">
                Select a step from the data flow to view its source code snippet.
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="text-center py-16 text-slate-400">
          No data-flow routes detected for this project. Run analysis to extract traces.
        </div>
      )}
    </div>
  );
};
