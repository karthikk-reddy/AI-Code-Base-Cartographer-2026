import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  Lock,
  Code2,
  ExternalLink,
  CheckCircle2,
  Filter,
  Search,
  KeyRound,
  FileWarning
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext.js';
import { api } from '../../services/api.js';
import { SecurityFinding } from '../../types/index.js';

export const SecurityAnalysisView: React.FC = () => {
  const { currentProject, setSelectedFile, setCurrentView } = useProject();

  const [findings, setFindings] = useState<SecurityFinding[]>([]);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterSeverity, setFilterSeverity] = useState<string>('all');

  useEffect(() => {
    if (!currentProject) return;
    const load = async () => {
      try {
        const res = await api.getFindings(currentProject.id);
        setFindings(res.securityFindings);
      } catch (err) {
        console.error('Failed to load security findings:', err);
      }
    };
    load();
  }, [currentProject]);

  const filtered = findings.filter(f => {
    if (filterCategory !== 'all' && f.category !== filterCategory) return false;
    if (filterSeverity !== 'all' && f.severity !== filterSeverity) return false;
    return true;
  });

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-950/70 text-red-400 border-red-800/40';
      case 'high': return 'bg-orange-950/70 text-orange-400 border-orange-800/40';
      case 'medium': return 'bg-amber-950/70 text-amber-400 border-amber-800/40';
      default: return 'bg-cyan-950/70 text-cyan-400 border-cyan-800/40';
    }
  };

  const handleOpenSource = (f: SecurityFinding) => {
    setSelectedFile(f.filePath);
    setCurrentView('code-explorer');
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#0b0f19] p-8 space-y-6 text-slate-100">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#1e293b]">
        <div>
          <div className="flex items-center space-x-2 text-red-400 text-xs font-mono mb-1">
            <ShieldAlert className="w-4 h-4" />
            <span>Static Application Security Testing (SAST)</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Security Analysis</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            OWASP Top 10 rule engine detected {findings.length} potential vulnerabilities across parsed files
          </p>
        </div>

        {/* Severity Filters */}
        <div className="flex items-center space-x-3 text-xs">
          <select
            value={filterCategory}
            onChange={e => setFilterCategory(e.target.value)}
            className="bg-[#121a2c] border border-[#22314d] text-slate-300 rounded-lg px-3 py-1.5 focus:outline-none"
          >
            <option value="all">All Categories</option>
            <option value="secrets">Hardcoded Secrets</option>
            <option value="injection">Injections (SQL/Command)</option>
            <option value="path_traversal">Path Traversal</option>
            <option value="network">Network & CORS</option>
          </select>

          <select
            value={filterSeverity}
            onChange={e => setFilterSeverity(e.target.value)}
            className="bg-[#121a2c] border border-[#22314d] text-slate-300 rounded-lg px-3 py-1.5 focus:outline-none"
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {/* Security Findings List */}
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
                    {f.cweId && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                        {f.cweId}
                      </span>
                    )}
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
                  <span>View in Code</span>
                </button>
              </div>

              {/* Masked code snippet */}
              <div className="p-3 rounded-lg bg-[#090d16] border border-[#1e2a44] text-[11px] text-red-300 font-mono overflow-x-auto">
                <span className="text-slate-500 mr-2">Line {f.lineStart}:</span>
                {f.maskedSnippet}
              </div>

              {/* Problem explanation */}
              <div className="text-xs text-slate-300 leading-relaxed">
                <b className="text-slate-100 font-semibold">Security Impact: </b>
                {f.whyProblem}
              </div>

              {/* Remediation */}
              <div className="p-3.5 rounded-xl bg-[#0e1627] border border-[#1d2943] text-xs">
                <span className="font-bold text-cyan-400 font-mono uppercase text-[10px] tracking-wider block mb-0.5">
                  Remediation Guidance
                </span>
                <span className="text-slate-300">{f.remediation}</span>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-16 text-slate-400">
            No security findings matching current filters.
          </div>
        )}
      </div>
    </div>
  );
};
