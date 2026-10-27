import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Flame,
  Copy,
  Trash2,
  Gauge,
  Code2,
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  CheckCircle2,
  Activity
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext.js';
import { api } from '../../services/api.js';
import { QualityFinding } from '../../types/index.js';

export const CodeQualityView: React.FC = () => {
  const { currentProject, setSelectedFile, setCurrentView } = useProject();

  const [findings, setFindings] = useState<QualityFinding[]>([]);
  const [activeTab, setActiveTab] = useState<'all' | 'unused' | 'duplicate' | 'complexity' | 'performance'>('all');

  useEffect(() => {
    if (!currentProject) return;
    const load = async () => {
      try {
        const res = await api.getFindings(currentProject.id);
        setFindings(res.qualityFindings);
      } catch (err) {
        console.error('Failed to load quality findings:', err);
      }
    };
    load();
  }, [currentProject]);

  const filtered = findings.filter(f => {
    if (activeTab === 'all') return true;
    if (activeTab === 'unused') return f.type === 'unused_code';
    if (activeTab === 'duplicate') return f.type === 'duplicate_logic';
    if (activeTab === 'complexity') return f.type === 'complexity_hotspot';
    if (activeTab === 'performance') return f.type === 'performance_bottleneck';
    return true;
  });

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-950/60 text-red-400 border-red-800/40';
      case 'high': return 'bg-orange-950/60 text-orange-400 border-orange-800/40';
      case 'medium': return 'bg-amber-950/60 text-amber-400 border-amber-800/40';
      default: return 'bg-cyan-950/60 text-cyan-400 border-cyan-800/40';
    }
  };

  const handleOpenSource = (f: QualityFinding) => {
    setSelectedFile(f.filePath);
    setCurrentView('code-explorer');
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#0b0f19] p-8 space-y-6 text-slate-100">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#1e293b]">
        <div>
          <div className="flex items-center space-x-2 text-cyan-400 text-xs font-mono mb-1">
            <Sparkles className="w-4 h-4" />
            <span>Static Code Quality & Technical Debt Analysis</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Code Quality & Maintainability
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Maintainability Index: <b className="text-emerald-400 font-mono">{currentProject?.stats.maintainabilityIndex}/100</b> • Discovered {findings.length} quality findings
          </p>
        </div>

        {/* Maintainability pill */}
        <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-[#11192b] border border-[#202f50]">
          <Activity className="w-4 h-4 text-emerald-400" />
          <div className="text-xs">
            <span className="text-slate-400">Cyclomatic Avg: </span>
            <span className="font-bold text-white font-mono">{currentProject?.stats.avgComplexity}</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-[#1e293b] pb-2 text-xs">
        {[
          { id: 'all', label: 'All Findings', count: findings.length },
          { id: 'performance', label: 'Performance Bottlenecks', count: findings.filter(f => f.type === 'performance_bottleneck').length },
          { id: 'complexity', label: 'Complexity Hotspots', count: findings.filter(f => f.type === 'complexity_hotspot').length },
          { id: 'unused', label: 'Unused Code', count: findings.filter(f => f.type === 'unused_code').length },
          { id: 'duplicate', label: 'Duplicate Logic', count: findings.filter(f => f.type === 'duplicate_logic').length }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center space-x-2 transition-colors ${
              activeTab === tab.id
                ? 'bg-cyan-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#121a2c]'
            }`}
          >
            <span>{tab.label}</span>
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-black/30">
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Findings List */}
      <div className="space-y-4">
        {filtered.length > 0 ? (
          filtered.map(f => (
            <div
              key={f.id}
              className="bg-[#101728] border border-[#1e2a44] rounded-2xl p-5 shadow-lg space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${getSeverityBadge(f.severity)}`}>
                      {f.severity}
                    </span>
                    <h3 className="text-sm font-bold text-white">{f.title}</h3>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono mt-1">
                    {f.filePath}:{f.lineStart}
                  </div>
                </div>

                <button
                  onClick={() => handleOpenSource(f)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#152138] hover:bg-[#1d2d4d] text-cyan-400 border border-[#27385c] flex items-center space-x-1.5 transition-colors"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>View in Code Explorer</span>
                </button>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">{f.explanation}</p>

              {f.codeSnippet && (
                <pre className="p-3 rounded-lg bg-[#090d16] border border-[#1b253b] text-[11px] text-cyan-300 font-mono overflow-x-auto">
                  {f.codeSnippet}
                </pre>
              )}

              <div className="p-3 rounded-xl bg-[#0e1627] border border-[#1a263d] text-xs">
                <span className="font-bold text-emerald-400 font-mono uppercase text-[10px] tracking-wider block mb-0.5">
                  Remediation Recommendation
                </span>
                <span className="text-slate-300">{f.recommendation}</span>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-16 text-slate-400">
            No quality findings in this category.
          </div>
        )}
      </div>
    </div>
  );
};
