import React from 'react';
import {
  Search,
  Play,
  UploadCloud,
  Github,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  Bot
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext.js';

export const TopNavbar: React.FC = () => {
  const {
    currentProject,
    currentView,
    setCurrentView,
    setSearchModalOpen,
    setImportModalOpen,
    startAnalysis,
    isAnalyzing,
    notification
  } = useProject();

  const getViewTitle = (view: string) => {
    switch (view) {
      case 'overview': return 'Project Overview';
      case 'projects': return 'Project Manager';
      case 'architecture': return 'Architecture Map';
      case 'dependencies': return 'Dependency Graph';
      case 'data-flow': return 'Data-Flow Visualization';
      case 'code-explorer': return 'Code Explorer';
      case 'ai-assistant': return 'RAG AI Assistant';
      case 'quality': return 'Code Quality & Maintainability';
      case 'security': return 'Security Vulnerability Analysis';
      case 'documentation': return 'Architecture Documentation';
      case 'settings': return 'Project Settings';
      case 'pipeline': return 'Analysis Pipeline Monitor';
      case 'landing': return 'Welcome';
      default: return view;
    }
  };

  return (
    <header className="h-16 bg-[#0b0f19] border-b border-[#1e293b] px-6 flex items-center justify-between select-none z-20">
      {/* Left: Breadcrumbs & Project Status */}
      <div className="flex items-center space-x-3">
        <div className="flex items-center space-x-2 text-xs">
          <button
            onClick={() => setCurrentView('overview')}
            className="font-semibold text-slate-300 hover:text-cyan-400 transition-colors flex items-center space-x-1.5"
          >
            <span>{currentProject?.name || 'Codebase'}</span>
          </button>
          <span className="text-slate-600">/</span>
          <span className="text-cyan-400 font-medium">{getViewTitle(currentView)}</span>
        </div>

        {currentProject && (
          <div className="flex items-center space-x-2 pl-3 border-l border-[#1e293b]">
            <span
              className={`text-[11px] font-mono px-2 py-0.5 rounded-full border flex items-center space-x-1 ${
                currentProject.isDemo
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
              }`}
            >
              <CheckCircle2 className="w-3 h-3" />
              <span>{currentProject.isDemo ? 'Demo Mode' : 'Live Analyzed'}</span>
            </span>

            {currentProject.repoUrl && (
              <a
                href={currentProject.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="text-slate-500 hover:text-slate-300 transition-colors"
                title="View GitHub Repository"
              >
                <Github className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}
      </div>

      {/* Center: Global Search Bar */}
      <div className="flex-1 max-w-md mx-6">
        <button
          onClick={() => setSearchModalOpen(true)}
          className="w-full bg-[#111827] border border-[#232f45] hover:border-cyan-500/50 rounded-lg px-3 py-1.5 flex items-center justify-between text-xs text-slate-400 group transition-all"
        >
          <div className="flex items-center space-x-2">
            <Search className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 transition-colors" />
            <span className="text-slate-400">Search files, symbols, APIs, findings...</span>
          </div>
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-medium text-slate-400 bg-[#1e293b] rounded border border-[#334155]">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center space-x-3">
        <button
          onClick={() => setCurrentView('ai-assistant')}
          className="px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-950/70 text-indigo-300 border border-indigo-700/50 hover:bg-indigo-900/80 hover:text-white transition-all flex items-center space-x-1.5"
        >
          <Bot className="w-3.5 h-3.5 text-cyan-400" />
          <span>Ask AI</span>
        </button>

        <button
          onClick={() => setImportModalOpen(true)}
          className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#151f33] text-slate-300 border border-[#23314f] hover:bg-[#1c2a47] hover:text-white transition-all flex items-center space-x-1.5"
        >
          <UploadCloud className="w-3.5 h-3.5 text-cyan-400" />
          <span>Import</span>
        </button>

        <button
          onClick={startAnalysis}
          disabled={isAnalyzing}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg flex items-center space-x-1.5 shadow-sm transition-all ${
            isAnalyzing
              ? 'bg-amber-600/30 text-amber-300 border border-amber-500/40 cursor-not-allowed'
              : 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-cyan-600/20'
          }`}
        >
          {isAnalyzing ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Analyzing...</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Run Analysis</span>
            </>
          )}
        </button>
      </div>

      {/* Inline Notification Banner if present */}
      {notification && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg border shadow-xl flex items-center space-x-2 text-xs transition-all animate-in slide-in-from-bottom-2 ${
            notification.type === 'success'
              ? 'bg-emerald-950/90 text-emerald-200 border-emerald-500/40'
              : notification.type === 'error'
              ? 'bg-red-950/90 text-red-200 border-red-500/40'
              : 'bg-cyan-950/90 text-cyan-200 border-cyan-500/40'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-400" />
          )}
          <span>{notification.message}</span>
        </div>
      )}
    </header>
  );
};
