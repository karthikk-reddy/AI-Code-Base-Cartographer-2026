import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Copy,
  Check,
  Download,
  FileText,
  Layers,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext.js';
import { api } from '../../services/api.js';
import { DocumentationSection } from '../../types/index.js';

export const DocumentationView: React.FC = () => {
  const { currentProject } = useProject();

  const [docs, setDocs] = useState<DocumentationSection[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!currentProject) return;
    const load = async () => {
      try {
        const sections = await api.getDocumentation(currentProject.id);
        setDocs(sections);
      } catch (err) {
        console.error('Failed to load documentation:', err);
      }
    };
    load();
  }, [currentProject]);

  const fullMarkdown = docs.map(d => `# ${d.title}\n\n${d.content}\n`).join('\n---\n\n');

  const handleCopy = () => {
    navigator.clipboard.writeText(fullMarkdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([fullMarkdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentProject?.name || 'project'}-architecture-docs.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#0b0f19] p-8 max-w-5xl mx-auto space-y-6 text-slate-100">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#1e293b]">
        <div>
          <div className="flex items-center space-x-2 text-cyan-400 text-xs font-mono mb-1">
            <BookOpen className="w-4 h-4" />
            <span>Automated Architectural Blueprint & Developer Manual</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Generated Documentation
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Synthesized from AST symbols, dependency graphs, and module contracts in {currentProject?.name}
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleCopy}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#141e33] hover:bg-[#1d2a45] text-slate-200 border border-[#233557] flex items-center space-x-1.5 transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied Markdown!' : 'Copy Markdown'}</span>
          </button>

          <button
            onClick={handleDownload}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white flex items-center space-x-1.5 shadow-md shadow-cyan-600/20 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download .MD</span>
          </button>
        </div>
      </div>

      {/* Sections */}
      <div className="space-y-6">
        {docs.map(section => (
          <div
            key={section.id}
            className="bg-[#101728] border border-[#1e2a44] rounded-2xl p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#1b253b] pb-3">
              <h2 className="text-base font-bold text-white tracking-tight">{section.title}</h2>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-950/70 text-indigo-300 border border-indigo-800/40">
                {section.badge}
              </span>
            </div>

            <div className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap font-sans">
              {section.content}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
