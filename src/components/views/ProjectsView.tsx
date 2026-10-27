import React from 'react';
import {
  FolderGit2,
  PlusCircle,
  Trash2,
  ArrowRight,
  CheckCircle2,
  Calendar,
  Layers,
  FileCode,
  Github
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext.js';
import { api } from '../../services/api.js';

export const ProjectsView: React.FC = () => {
  const {
    projects,
    currentProject,
    setCurrentProjectId,
    setImportModalOpen,
    refreshProjects,
    setCurrentView,
    setNotification
  } = useProject();

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete ${name}?`)) {
      try {
        await api.deleteProject(id);
        await refreshProjects();
        setNotification({ type: 'info', message: `Project ${name} deleted.` });
      } catch (err: any) {
        setNotification({ type: 'error', message: err.message || 'Failed to delete project.' });
      }
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#0b0f19] p-8 max-w-5xl mx-auto space-y-6 text-slate-100">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#1e293b]">
        <div>
          <div className="flex items-center space-x-2 text-cyan-400 text-xs font-mono mb-1">
            <FolderGit2 className="w-4 h-4" />
            <span>Repository Workspace Portfolio</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Project Manager</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Switch between imported GitHub repositories, local archives, and sample demonstration codebases
          </p>
        </div>

        <button
          onClick={() => setImportModalOpen(true)}
          className="px-4 py-2 text-xs font-semibold rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white flex items-center space-x-2 shadow-lg shadow-cyan-600/20"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Import New Repository</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {projects.map(p => {
          const isCurrent = currentProject?.id === p.id;
          return (
            <div
              key={p.id}
              className={`bg-[#101728] border rounded-2xl p-6 shadow-xl transition-all relative ${
                isCurrent
                  ? 'border-cyan-500 ring-1 ring-cyan-500/40'
                  : 'border-[#1e2a44] hover:border-[#2a3c61]'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-600/20 text-cyan-400 border border-indigo-500/30 flex items-center justify-center">
                    <FileCode className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">{p.name}</h3>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {p.source === 'github' ? 'GitHub Public Repo' : p.source === 'upload' ? 'Local Upload' : 'Demo Project'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-1.5">
                  {isCurrent && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
                      Active
                    </span>
                  )}
                  {!p.isDemo && (
                    <button
                      onClick={() => handleDelete(p.id, p.name)}
                      className="text-slate-500 hover:text-red-400 p-1.5 rounded transition-colors"
                      title="Delete project"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <p className="text-xs text-slate-300 mb-4 line-clamp-2">{p.description}</p>

              {/* Stats Grid */}
              <div className="grid grid-cols-3 gap-2 py-3 border-y border-[#1a253c] text-center text-xs mb-4">
                <div>
                  <div className="font-bold text-slate-100 font-mono">{p.stats.totalFiles}</div>
                  <div className="text-[10px] text-slate-500 uppercase font-mono">Files</div>
                </div>
                <div>
                  <div className="font-bold text-cyan-400 font-mono">{p.stats.totalSymbols}</div>
                  <div className="text-[10px] text-slate-500 uppercase font-mono">Symbols</div>
                </div>
                <div>
                  <div className="font-bold text-emerald-400 font-mono">{p.stats.maintainabilityIndex}/100</div>
                  <div className="text-[10px] text-slate-500 uppercase font-mono">Maintainability</div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500 font-mono">
                  Analyzed {new Date(p.lastAnalyzed).toLocaleDateString()}
                </span>

                <button
                  onClick={() => {
                    setCurrentProjectId(p.id);
                    setCurrentView('overview');
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center space-x-1.5 transition-colors ${
                    isCurrent
                      ? 'bg-cyan-600 text-white'
                      : 'bg-[#152038] hover:bg-[#1d2c4f] text-slate-200 border border-[#233457]'
                  }`}
                >
                  <span>{isCurrent ? 'Open Overview' : 'Switch to Project'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
