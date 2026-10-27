import React from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  Play,
  RotateCcw,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext.js';

export const AnalysisPipelineView: React.FC = () => {
  const { currentProject, currentRun, startAnalysis, isAnalyzing, setCurrentView } = useProject();

  const stages = currentRun?.stages || [
    { id: 1, name: 'Repository import & extraction', status: 'completed', message: 'Archive and tree parsed.' },
    { id: 2, name: 'File discovery and filtering', status: 'completed', message: 'Filtered vendor and binary paths.' },
    { id: 3, name: 'Language & framework detection', status: 'completed', message: 'Detected TypeScript, Python, SQL.' },
    { id: 4, name: 'Source parsing and AST extraction', status: 'completed', message: 'Extracted syntax trees.' },
    { id: 5, name: 'Symbol and API endpoint discovery', status: 'completed', message: 'Discovered functions and routes.' },
    { id: 6, name: 'Import and dependency resolution', status: 'completed', message: 'Resolved internal module edges.' },
    { id: 7, name: 'Architecture & dependency graph construction', status: 'completed', message: 'Constructed directed graph.' },
    { id: 8, name: 'Static quality, cyclomatic & security analysis', status: 'completed', message: 'Scanned OWASP and complexity.' },
    { id: 9, name: 'Code chunking & vector embedding generation', status: 'completed', message: 'Synthesized RAG chunk vectors.' },
    { id: 10, name: 'RAG retrieval index preparation', status: 'completed', message: 'Semantic index ready for query.' },
    { id: 11, name: 'Result storage and report generation', status: 'completed', message: 'Metrics cached successfully.' }
  ];

  const progress = currentRun ? currentRun.progress : 100;
  const isFinished = !isAnalyzing && progress === 100;

  return (
    <div className="flex-1 overflow-y-auto bg-[#0b0f19] p-8 max-w-5xl mx-auto space-y-8 text-slate-100">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#1e2a44]">
        <div>
          <div className="flex items-center space-x-2 text-cyan-400 text-xs font-mono mb-1">
            <Sparkles className="w-4 h-4" />
            <span>Multi-Stage Static Analysis & Vector Pipeline</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Pipeline Execution Monitor
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Analyzing {currentProject?.name} across 11 deterministic static parsing & AI indexing phases
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={startAnalysis}
            disabled={isAnalyzing}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white flex items-center space-x-2 shadow-lg shadow-cyan-600/20 disabled:opacity-50"
          >
            {isAnalyzing ? (
              <Clock className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RotateCcw className="w-3.5 h-3.5" />
            )}
            <span>{isAnalyzing ? 'Running Pipeline...' : 'Re-Execute Pipeline'}</span>
          </button>

          {isFinished && (
            <button
              onClick={() => setCurrentView('architecture')}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#17223b] hover:bg-[#202e4f] text-slate-200 border border-[#2a3c63] flex items-center space-x-1.5"
            >
              <span>View Map</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Progress Bar Card */}
      <div className="bg-[#101728] border border-[#1e2a44] rounded-2xl p-6 shadow-xl">
        <div className="flex items-center justify-between text-xs font-semibold mb-2">
          <span className="text-slate-300">
            {isAnalyzing ? 'Pipeline Processing...' : 'Analysis Pipeline Complete'}
          </span>
          <span className="text-cyan-400 font-mono text-sm">{progress}%</span>
        </div>

        <div className="w-full bg-[#162138] rounded-full h-3 overflow-hidden p-0.5 border border-[#233357]">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 rounded-full transition-all duration-300 shadow-sm"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Stages List */}
      <div className="bg-[#101728] border border-[#1e2a44] rounded-2xl overflow-hidden divide-y divide-[#1e2a44]">
        {stages.map((stage: any, index: number) => {
          const isDone = stage.status === 'completed' || (!isAnalyzing && progress === 100);
          const isRunning = isAnalyzing && stage.status === 'running';

          return (
            <div
              key={stage.id}
              className={`p-4 flex items-center justify-between transition-colors ${
                isRunning ? 'bg-[#14213d]' : 'hover:bg-[#121a2e]'
              }`}
            >
              <div className="flex items-center space-x-4">
                <div className="flex-shrink-0">
                  {isDone ? (
                    <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                  ) : isRunning ? (
                    <div className="w-7 h-7 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center animate-spin">
                      <Clock className="w-4 h-4" />
                    </div>
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-slate-800 text-slate-500 flex items-center justify-center text-xs font-mono font-bold">
                      {stage.id}
                    </div>
                  )}
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-200">
                    Stage {stage.id}: {stage.name}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{stage.message}</div>
                </div>
              </div>

              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                  isDone
                    ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/40'
                    : isRunning
                    ? 'bg-cyan-950/60 text-cyan-400 border-cyan-800/40 animate-pulse'
                    : 'bg-slate-900 text-slate-500 border-slate-800'
                }`}
              >
                {isDone ? 'Completed' : isRunning ? 'In Progress' : 'Queued'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
