import React from 'react';
import {
  Network,
  GitFork,
  Workflow,
  Sparkles,
  Bot,
  ShieldAlert,
  ArrowRight,
  Github,
  UploadCloud,
  CheckCircle2,
  Cpu,
  Layers,
  FileCode2,
  FolderGit2
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext.js';

export const LandingPage: React.FC = () => {
  const { setCurrentView, setImportModalOpen, projects, setCurrentProjectId } = useProject();

  return (
    <div className="flex-1 overflow-y-auto bg-[#0b0f19] text-slate-100">
      {/* Hero Section */}
      <section className="relative px-8 pt-16 pb-20 max-w-6xl mx-auto text-center overflow-hidden">
        {/* Subtle grid background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-gradient-to-tr from-indigo-500/10 via-cyan-500/10 to-transparent blur-3xl pointer-events-none -z-10 rounded-full" />

        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-950/60 border border-indigo-500/30 text-cyan-300 text-xs font-medium mb-6">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>Intelligent Software Architecture Visualization & Understanding</span>
        </div>

        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white mb-6 max-w-3xl mx-auto leading-tight">
          AI Codebase Cartographer
        </h1>

        <p className="text-lg md:text-xl text-slate-300 max-w-2xl mx-auto mb-10 font-normal leading-relaxed">
          Understand any codebase. Visualize every connection. Ask your code anything.
        </p>

        {/* Primary CTA Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-4 mb-16">
          <button
            onClick={() => setImportModalOpen(true)}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-xl shadow-cyan-600/25 flex items-center space-x-2.5 transition-all transform hover:-translate-y-0.5"
          >
            <Github className="w-4 h-4" />
            <span>Analyze a GitHub Repository</span>
          </button>

          <button
            onClick={() => setImportModalOpen(true)}
            className="px-6 py-3 rounded-xl bg-[#141e33] hover:bg-[#1a2845] text-slate-200 border border-[#233559] font-semibold text-sm shadow-md flex items-center space-x-2.5 transition-all transform hover:-translate-y-0.5"
          >
            <UploadCloud className="w-4 h-4 text-cyan-400" />
            <span>Upload a Local Project</span>
          </button>

          <button
            onClick={() => setCurrentView('overview')}
            className="px-6 py-3 rounded-xl bg-transparent hover:bg-slate-800/50 text-slate-400 hover:text-white font-medium text-sm flex items-center space-x-1.5 transition-colors"
          >
            <span>Explore Demo Projects</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Architecture Preview Teaser */}
        <div className="relative mx-auto max-w-4xl rounded-2xl border border-[#1e293b] bg-[#0f172a]/90 shadow-2xl p-6 text-left overflow-hidden">
          <div className="flex items-center justify-between pb-4 border-b border-[#1e293b] text-xs text-slate-400">
            <div className="flex items-center space-x-2 font-mono">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500/80"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80"></span>
              <span className="ml-2 text-slate-300 font-semibold">cartocommerce-engine // architecture_topology.map</span>
            </div>
            <span className="text-[11px] font-mono text-cyan-400 bg-cyan-950/40 px-2 py-0.5 rounded border border-cyan-800/50">
              AST Verified
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
            <div className="bg-[#121c33] p-4 rounded-xl border border-[#1f2e4d]">
              <div className="flex items-center space-x-2 text-indigo-400 mb-2">
                <Network className="w-4 h-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">Architecture Graph</span>
              </div>
              <p className="text-xs text-slate-300">
                Interactive node-link maps showing dependencies, microservices, classes, and circular loop bottlenecks.
              </p>
            </div>

            <div className="bg-[#121c33] p-4 rounded-xl border border-[#1f2e4d]">
              <div className="flex items-center space-x-2 text-cyan-400 mb-2">
                <Workflow className="w-4 h-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">Data-Flow Explorer</span>
              </div>
              <p className="text-xs text-slate-300">
                Trace requests from HTTP endpoints through validation, services, ORMs, and persistence layers.
              </p>
            </div>

            <div className="bg-[#121c33] p-4 rounded-xl border border-[#1f2e4d]">
              <div className="flex items-center space-x-2 text-emerald-400 mb-2">
                <Bot className="w-4 h-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">RAG AI Assistant</span>
              </div>
              <p className="text-xs text-slate-300">
                Ask architectural questions grounded in parsed source files with verifiable line citations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works - 4 Steps */}
      <section className="px-8 py-16 max-w-5xl mx-auto border-t border-[#1a2336]">
        <div className="text-center mb-12">
          <h2 className="text-2xl font-bold text-white mb-2">How It Works</h2>
          <p className="text-sm text-slate-400">From raw repository to interactive architectural intelligence in seconds</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            {
              step: '01',
              title: 'Import Repository',
              desc: 'Enter any public GitHub URL or drag-and-drop a local folder.',
              icon: FolderGit2,
              color: 'text-indigo-400'
            },
            {
              step: '02',
              title: 'Analyze Code Structure',
              desc: 'Multi-language AST parsing, cyclomatic analysis, and symbol discovery.',
              icon: Cpu,
              color: 'text-cyan-400'
            },
            {
              step: '03',
              title: 'Explore Architecture',
              desc: 'Explore interactive dependency graphs, data flows, and security findings.',
              icon: Layers,
              color: 'text-emerald-400'
            },
            {
              step: '04',
              title: 'Ask the AI Assistant',
              desc: 'Query project structure, entry points, and edge cases with citations.',
              icon: Bot,
              color: 'text-purple-400'
            }
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="bg-[#11192b] border border-[#1d2b47] rounded-xl p-5 relative group hover:border-cyan-500/40 transition-colors"
              >
                <div className="text-3xl font-black font-mono text-slate-700/60 mb-3">{item.step}</div>
                <Icon className={`w-5 h-5 ${item.color} mb-3`} />
                <h3 className="text-sm font-semibold text-slate-100 mb-1">{item.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Instant Exploration Cards */}
      <section className="px-8 py-14 max-w-5xl mx-auto border-t border-[#1a2336]">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-xl font-bold text-white">Pre-Loaded Demonstration Repositories</h2>
            <p className="text-xs text-slate-400">Test drive the complete visualization engine with rich architectural patterns</p>
          </div>
          <button
            onClick={() => setImportModalOpen(true)}
            className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold flex items-center space-x-1"
          >
            <span>Import Your Own</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {projects.map((p) => (
            <div
              key={p.id}
              onClick={() => {
                setCurrentProjectId(p.id);
                setCurrentView('overview');
              }}
              className="bg-[#11192b] border border-[#1e2c4a] hover:border-cyan-500/60 rounded-xl p-6 cursor-pointer group transition-all transform hover:-translate-y-1 shadow-lg"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-lg bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center">
                    <FileCode2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white group-hover:text-cyan-400 transition-colors">
                      {p.name}
                    </h3>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {p.stats.languages[0]?.name || 'TypeScript'} • {p.stats.totalFiles} files
                    </span>
                  </div>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded font-mono bg-emerald-950/60 text-emerald-400 border border-emerald-800/40">
                  Ready
                </span>
              </div>

              <p className="text-xs text-slate-300 mb-4 line-clamp-2">{p.description}</p>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#1a263d] text-center">
                <div className="bg-[#0e1526] p-2 rounded">
                  <div className="text-xs font-bold text-slate-200">{p.stats.totalSymbols}</div>
                  <div className="text-[9px] text-slate-500 uppercase font-mono">Symbols</div>
                </div>
                <div className="bg-[#0e1526] p-2 rounded">
                  <div className="text-xs font-bold text-cyan-400">{p.stats.totalDependencies}</div>
                  <div className="text-[9px] text-slate-500 uppercase font-mono">Dependencies</div>
                </div>
                <div className="bg-[#0e1526] p-2 rounded">
                  <div className="text-xs font-bold text-indigo-400">{p.stats.maintainabilityIndex}/100</div>
                  <div className="text-[9px] text-slate-500 uppercase font-mono">Maintainability</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
