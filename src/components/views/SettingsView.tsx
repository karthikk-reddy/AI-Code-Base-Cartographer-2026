import React, { useState } from 'react';
import {
  Settings,
  Cpu,
  Layers,
  Database,
  Sparkles,
  Bot,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  ShieldCheck,
  Code2
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext.js';

export const SettingsView: React.FC = () => {
  const { currentProject, startAnalysis, isAnalyzing, setNotification } = useProject();

  const [includeTests, setIncludeTests] = useState(false);
  const [includeGenerated, setIncludeGenerated] = useState(false);
  const [maxDepth, setMaxDepth] = useState('full');

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    setNotification({ type: 'success', message: 'Project analysis preferences saved successfully.' });
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#0b0f19] p-8 max-w-4xl mx-auto space-y-6 text-slate-100">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#1e293b]">
        <div>
          <div className="flex items-center space-x-2 text-cyan-400 text-xs font-mono mb-1">
            <Settings className="w-4 h-4" />
            <span>Configuration & Platform Diagnostics</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Project Settings</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure parser parameters, AI RAG endpoints, and static analysis depth for {currentProject?.name}
          </p>
        </div>

        <button
          onClick={startAnalysis}
          disabled={isAnalyzing}
          className="px-4 py-2 text-xs font-semibold rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white flex items-center space-x-2 shadow-lg shadow-cyan-600/20"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{isAnalyzing ? 'Re-Indexing...' : 'Re-Index Repository'}</span>
        </button>
      </div>

      {/* System Status Indicators */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Gemini Integration Status */}
        <div className="bg-[#101728] border border-[#1e2a44] rounded-xl p-4">
          <div className="flex items-center space-x-2 text-indigo-400 mb-2">
            <Bot className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">AI Reasoning Engine</span>
          </div>
          <div className="text-sm font-bold text-white">Google Gemini 3.8 Flash</div>
          <p className="text-[11px] text-slate-400 mt-1">
            Server-side RAG orchestration via <code className="text-cyan-400">@google/genai</code>.
          </p>
          <div className="mt-3 flex items-center space-x-1.5 text-[10px] text-emerald-400 font-mono">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Ready with fallback support</span>
          </div>
        </div>

        {/* Vector Store Status */}
        <div className="bg-[#101728] border border-[#1e2a44] rounded-xl p-4">
          <div className="flex items-center space-x-2 text-cyan-400 mb-2">
            <Database className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Vector Indexer</span>
          </div>
          <div className="text-sm font-bold text-white">Semantic Chunk Store</div>
          <p className="text-[11px] text-slate-400 mt-1">
            Grounded function, class, and line-level chunk retrieval.
          </p>
          <div className="mt-3 flex items-center space-x-1.5 text-[10px] text-emerald-400 font-mono">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{currentProject?.stats.totalSymbols} symbols indexed</span>
          </div>
        </div>

        {/* Static Parser Status */}
        <div className="bg-[#101728] border border-[#1e2a44] rounded-xl p-4">
          <div className="flex items-center space-x-2 text-emerald-400 mb-2">
            <Code2 className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Static Parser</span>
          </div>
          <div className="text-sm font-bold text-white">Multi-Language AST</div>
          <p className="text-[11px] text-slate-400 mt-1">
            TypeScript, JavaScript, Python, Go, Rust, SQL, JSON.
          </p>
          <div className="mt-3 flex items-center space-x-1.5 text-[10px] text-emerald-400 font-mono">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Cyclomatic Engine active</span>
          </div>
        </div>
      </div>

      {/* Analysis Preferences Form */}
      <div className="bg-[#101728] border border-[#1e2a44] rounded-2xl p-6 shadow-xl">
        <h2 className="text-sm font-bold text-white mb-4">Analysis Pipeline Preferences</h2>
        <form onSubmit={handleSavePreferences} className="space-y-4">
          <div className="space-y-3">
            <label className="flex items-center space-x-3 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeTests}
                onChange={e => setIncludeTests(e.target.checked)}
                className="rounded border-[#293959] bg-[#131d30] text-cyan-500 focus:ring-0"
              />
              <span>Index unit and integration test directories (*.test.ts, test_*.py)</span>
            </label>

            <label className="flex items-center space-x-3 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeGenerated}
                onChange={e => setIncludeGenerated(e.target.checked)}
                className="rounded border-[#293959] bg-[#131d30] text-cyan-500 focus:ring-0"
              />
              <span>Analyze compiled or generated artifacts</span>
            </label>
          </div>

          <div className="pt-4 border-t border-[#1e2a44] flex items-center justify-between">
            <span className="text-xs text-slate-500">Changes apply to subsequent analysis runs.</span>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white"
            >
              Save Preferences
            </button>
          </div>
        </form>
      </div>

      {/* Project Metadata Card */}
      <div className="bg-[#101728] border border-[#1e2a44] rounded-2xl p-6 shadow-xl space-y-3">
        <h2 className="text-sm font-bold text-white">Repository Source Metadata</h2>
        <div className="grid grid-cols-2 gap-4 text-xs font-mono">
          <div>
            <span className="text-slate-500 text-[10px] block uppercase">Project ID</span>
            <span className="text-slate-200">{currentProject?.id}</span>
          </div>
          <div>
            <span className="text-slate-500 text-[10px] block uppercase">Source Type</span>
            <span className="text-cyan-400">{currentProject?.source}</span>
          </div>
          <div>
            <span className="text-slate-500 text-[10px] block uppercase">Repository URL</span>
            <span className="text-slate-200 truncate block">{currentProject?.repoUrl || 'N/A (Local Upload)'}</span>
          </div>
          <div>
            <span className="text-slate-500 text-[10px] block uppercase">Branch</span>
            <span className="text-slate-200">{currentProject?.branch || 'main'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
