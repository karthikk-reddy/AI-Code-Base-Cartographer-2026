import React, { useState } from 'react';
import {
  LayoutDashboard,
  FolderGit2,
  Network,
  GitFork,
  Workflow,
  Code2,
  Bot,
  Sparkles,
  ShieldAlert,
  BookOpen,
  Settings,
  ChevronLeft,
  ChevronRight,
  Flame,
  PlusCircle,
  Activity
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext.js';

interface NavItem {
  id: string;
  label: string;
  icon: React.ElementType;
  badge?: string;
  badgeColor?: string;
}

export const Sidebar: React.FC = () => {
  const {
    currentProject,
    projects,
    setCurrentProjectId,
    currentView,
    setCurrentView,
    isAnalyzing,
    setImportModalOpen
  } = useProject();

  const [collapsed, setCollapsed] = useState<boolean>(false);

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'projects', label: 'Projects', icon: FolderGit2, badge: `${projects.length}` },
    { id: 'architecture', label: 'Architecture Map', icon: Network },
    { id: 'dependencies', label: 'Dependency Graph', icon: GitFork },
    { id: 'data-flow', label: 'Data Flow', icon: Workflow },
    { id: 'code-explorer', label: 'Code Explorer', icon: Code2 },
    { id: 'ai-assistant', label: 'AI Assistant', icon: Bot, badge: 'RAG', badgeColor: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30' },
    { id: 'quality', label: 'Code Quality', icon: Sparkles, badge: `${currentProject?.stats.totalIssues || 0}` },
    { id: 'security', label: 'Security Analysis', icon: ShieldAlert, badge: `${currentProject?.stats.severityBreakdown.critical ? '!' : ''}`, badgeColor: 'bg-red-500/20 text-red-400 border-red-500/30' },
    { id: 'documentation', label: 'Documentation', icon: BookOpen },
    { id: 'settings', label: 'Settings', icon: Settings }
  ];

  return (
    <aside
      className={`h-screen bg-[#0d1322] border-r border-[#1e293b] flex flex-col transition-all duration-200 z-30 select-none ${
        collapsed ? 'w-18' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#1e293b]">
        {!collapsed && (
          <div
            onClick={() => setCurrentView('landing')}
            className="flex items-center space-x-3 cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform">
              <Network className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="font-semibold text-sm text-slate-100 tracking-tight leading-none group-hover:text-cyan-300 transition-colors">
                Cartographer
              </div>
              <div className="text-[10px] text-slate-500 uppercase tracking-wider font-mono mt-0.5">
                Architecture AI
              </div>
            </div>
          </div>
        )}
        {collapsed && (
          <div
            onClick={() => setCurrentView('landing')}
            className="mx-auto w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-cyan-400 flex items-center justify-center cursor-pointer"
          >
            <Network className="w-4 h-4 text-white" />
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="text-slate-400 hover:text-slate-200 hover:bg-[#1a2336] p-1.5 rounded-md transition-colors"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Project Switcher */}
      {!collapsed ? (
        <div className="p-3 border-b border-[#1e293b]">
          <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider px-2 mb-1.5 flex items-center justify-between">
            <span>Active Project</span>
            <button
              onClick={() => setImportModalOpen(true)}
              className="text-cyan-400 hover:text-cyan-300 text-xs flex items-center space-x-1"
              title="Import or upload project"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Import</span>
            </button>
          </div>
          <select
            value={currentProject?.id || ''}
            onChange={(e) => setCurrentProjectId(e.target.value)}
            className="w-full bg-[#11192b] border border-[#24324f] text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-cyan-500 font-medium truncate"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} {p.isDemo ? '(Demo)' : ''}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div className="p-2 border-b border-[#1e293b] flex justify-center">
          <button
            onClick={() => setImportModalOpen(true)}
            className="p-2 text-cyan-400 hover:bg-[#1a2336] rounded-md transition-colors"
            title="Import project"
          >
            <PlusCircle className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              className={`w-full flex items-center px-3 py-2 text-xs font-medium rounded-lg transition-colors group text-left ${
                isActive
                  ? 'bg-indigo-600/20 text-cyan-300 border border-indigo-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#151f33]'
              }`}
            >
              <Icon
                className={`w-4 h-4 flex-shrink-0 transition-colors ${
                  isActive ? 'text-cyan-400' : 'text-slate-400 group-hover:text-slate-200'
                }`}
              />
              {!collapsed && (
                <div className="ml-3 flex-1 flex items-center justify-between truncate">
                  <span className="truncate">{item.label}</span>
                  {item.badge && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono border ${
                        item.badgeColor || 'bg-[#1b263b] text-slate-300 border-[#2d3d5f]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}

        {/* Pipeline running indicator */}
        {isAnalyzing && (
          <button
            onClick={() => setCurrentView('pipeline')}
            className="w-full flex items-center px-3 py-2 text-xs font-medium rounded-lg bg-amber-500/10 text-amber-300 border border-amber-500/30 animate-pulse mt-2"
          >
            <Activity className="w-4 h-4 text-amber-400" />
            {!collapsed && <span className="ml-3">Pipeline Running...</span>}
          </button>
        )}
      </nav>

      {/* Bottom Status footer */}
      <div className="p-3 border-t border-[#1e293b] text-[11px] text-slate-500">
        {!collapsed ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-ping"></span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block -ml-3.5"></span>
              <span className="text-slate-400 font-mono">Engine Ready</span>
            </div>
            <span className="text-[10px] text-slate-600 font-mono">v2.4</span>
          </div>
        ) : (
          <div className="flex justify-center">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          </div>
        )}
      </div>
    </aside>
  );
};
