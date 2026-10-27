import React from 'react';
import {
  FileText,
  Boxes,
  GitFork,
  Activity,
  ShieldAlert,
  AlertTriangle,
  Play,
  ArrowRight,
  Sparkles,
  Bot,
  ExternalLink,
  Code2,
  Calendar,
  Layers,
  Flame,
  CheckCircle2
} from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis } from 'recharts';
import { useProject } from '../../context/ProjectContext.js';

export const ProjectDashboard: React.FC = () => {
  const { currentProject, setCurrentView, startAnalysis, isAnalyzing } = useProject();

  if (!currentProject) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-slate-400">
        No project selected.
      </div>
    );
  }

  const stats = currentProject.stats;

  // Severity data for charts
  const severityData = [
    { name: 'Critical', count: stats.severityBreakdown.critical, color: '#ef4444' },
    { name: 'High', count: stats.severityBreakdown.high, color: '#f97316' },
    { name: 'Medium', count: stats.severityBreakdown.medium, color: '#eab308' },
    { name: 'Low', count: stats.severityBreakdown.low, color: '#38bdf8' }
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-[#0b0f19] p-8 space-y-8 text-slate-100">
      {/* Top Banner: Project Summary */}
      <div className="bg-[#101728] border border-[#1e2a44] rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center space-x-3">
              <h1 className="text-2xl font-bold text-white tracking-tight">{currentProject.name}</h1>
              <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-cyan-950/70 text-cyan-400 border border-cyan-800/40">
                {currentProject.source === 'github' ? 'GitHub Repo' : currentProject.source === 'upload' ? 'Local Upload' : 'Sample Showcase'}
              </span>
            </div>
            <p className="text-xs text-slate-400 max-w-2xl">{currentProject.description}</p>
            <div className="flex flex-wrap items-center gap-4 pt-2 text-[11px] text-slate-400">
              <span className="flex items-center space-x-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                <span>Last analyzed: {new Date(currentProject.lastAnalyzed).toLocaleString()}</span>
              </span>
              <span className="flex items-center space-x-1.5">
                <Layers className="w-3.5 h-3.5 text-slate-500" />
                <span>Branch: <code className="text-cyan-400 font-mono">{currentProject.branch || 'main'}</code></span>
              </span>
            </div>
          </div>

          {/* Quick Primary Actions */}
          <div className="flex items-center space-x-3 flex-shrink-0">
            <button
              onClick={() => setCurrentView('architecture')}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-600/20 flex items-center space-x-2 transition-all"
            >
              <Layers className="w-4 h-4" />
              <span>Explore Architecture</span>
            </button>
            <button
              onClick={startAnalysis}
              disabled={isAnalyzing}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#17223b] hover:bg-[#202e4f] text-slate-200 border border-[#2a3c63] flex items-center space-x-2 transition-all"
            >
              <Play className="w-3.5 h-3.5 text-cyan-400 fill-current" />
              <span>{isAnalyzing ? 'Analyzing...' : 'Re-run Analysis'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Metric 1: Files */}
        <div
          onClick={() => setCurrentView('code-explorer')}
          className="bg-[#101728] border border-[#1e2a44] hover:border-cyan-500/50 rounded-xl p-5 cursor-pointer transition-all hover:-translate-y-0.5 group"
        >
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase font-mono tracking-wider">Files Scanned</span>
            <FileText className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-white group-hover:text-cyan-400 transition-colors">
            {stats.totalFiles}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 font-mono">
            {stats.totalLines.toLocaleString()} Lines of Code
          </div>
        </div>

        {/* Metric 2: Symbols */}
        <div
          onClick={() => setCurrentView('code-explorer')}
          className="bg-[#101728] border border-[#1e2a44] hover:border-indigo-500/50 rounded-xl p-5 cursor-pointer transition-all hover:-translate-y-0.5 group"
        >
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase font-mono tracking-wider">Symbols Discovered</span>
            <Boxes className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold text-white group-hover:text-indigo-400 transition-colors">
            {stats.totalSymbols}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 font-mono">
            Functions, Classes & Endpoints
          </div>
        </div>

        {/* Metric 3: Dependencies */}
        <div
          onClick={() => setCurrentView('dependencies')}
          className="bg-[#101728] border border-[#1e2a44] hover:border-blue-500/50 rounded-xl p-5 cursor-pointer transition-all hover:-translate-y-0.5 group"
        >
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase font-mono tracking-wider">Dependencies</span>
            <GitFork className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-bold text-white group-hover:text-blue-400 transition-colors">
            {stats.totalDependencies}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 font-mono">
            Direct & Resolved Edges
          </div>
        </div>

        {/* Metric 4: Maintainability Index */}
        <div
          onClick={() => setCurrentView('quality')}
          className="bg-[#101728] border border-[#1e2a44] hover:border-emerald-500/50 rounded-xl p-5 cursor-pointer transition-all hover:-translate-y-0.5 group"
        >
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase font-mono tracking-wider">Maintainability</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline space-x-1.5">
            <div className="text-2xl font-bold text-emerald-400 group-hover:text-emerald-300 transition-colors">
              {stats.maintainabilityIndex}
            </div>
            <span className="text-xs text-slate-500">/ 100</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1 font-mono">
            Avg Complexity: {stats.avgComplexity}
          </div>
        </div>
      </div>

      {/* Visualizations Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Language Breakdown */}
        <div className="bg-[#101728] border border-[#1e2a44] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white flex items-center space-x-2">
              <Code2 className="w-4 h-4 text-cyan-400" />
              <span>Programming Languages Distribution</span>
            </h2>
            <span className="text-[11px] text-slate-500 font-mono">By Lines of Code</span>
          </div>

          <div className="h-56 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.languages}
                  dataKey="percentage"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={75}
                  innerRadius={45}
                  paddingAngle={3}
                >
                  {stats.languages.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-2 pt-3 border-t border-[#1a253c]">
            {stats.languages.map((l) => (
              <div key={l.name} className="flex items-center justify-between text-xs text-slate-300">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: l.color }} />
                  <span>{l.name}</span>
                </div>
                <span className="font-mono text-slate-400">{l.percentage}% ({l.filesCount} files)</span>
              </div>
            ))}
          </div>
        </div>

        {/* Issue Severity Distribution */}
        <div className="bg-[#101728] border border-[#1e2a44] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white flex items-center space-x-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <span>Quality & Security Findings Severity</span>
            </h2>
            <button
              onClick={() => setCurrentView('security')}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold"
            >
              View Findings →
            </button>
          </div>

          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {severityData.map((entry, index) => (
                    <Cell key={`bar-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-4 gap-2 mt-2 pt-3 border-t border-[#1a253c] text-center">
            {severityData.map(s => (
              <div key={s.name} className="bg-[#0b101c] p-2 rounded-lg">
                <div className="text-xs font-bold" style={{ color: s.color }}>{s.count}</div>
                <div className="text-[10px] text-slate-400 uppercase font-mono">{s.name}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Access Matrix */}
      <div>
        <h2 className="text-sm font-semibold text-white mb-4">Quick Navigation</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div
            onClick={() => setCurrentView('data-flow')}
            className="p-5 rounded-xl bg-[#101728] border border-[#1e2a44] hover:border-cyan-500/50 cursor-pointer transition-all hover:-translate-y-0.5 group"
          >
            <div className="flex items-center space-x-2 text-cyan-400 mb-2">
              <Flame className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Data-Flow Explorer</span>
            </div>
            <p className="text-xs text-slate-300">
              Trace endpoint request-to-database journeys across services, models, and transformers.
            </p>
          </div>

          <div
            onClick={() => setCurrentView('ai-assistant')}
            className="p-5 rounded-xl bg-[#101728] border border-[#1e2a44] hover:border-indigo-500/50 cursor-pointer transition-all hover:-translate-y-0.5 group"
          >
            <div className="flex items-center space-x-2 text-indigo-400 mb-2">
              <Bot className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">RAG AI Assistant</span>
            </div>
            <p className="text-xs text-slate-300">
              Ask natural language architectural questions grounded directly in project source code.
            </p>
          </div>

          <div
            onClick={() => setCurrentView('documentation')}
            className="p-5 rounded-xl bg-[#101728] border border-[#1e2a44] hover:border-emerald-500/50 cursor-pointer transition-all hover:-translate-y-0.5 group"
          >
            <div className="flex items-center space-x-2 text-emerald-400 mb-2">
              <CheckCircle2 className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Architecture Blueprint</span>
            </div>
            <p className="text-xs text-slate-300">
              Read comprehensive generated system documentation, API tables, and maintenance plans.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
