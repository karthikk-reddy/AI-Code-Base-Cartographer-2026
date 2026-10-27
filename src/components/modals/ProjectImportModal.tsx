import React, { useState } from 'react';
import {
  X,
  Github,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  FolderOpen,
  FileCode,
  Loader2,
  Sparkles
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext.js';
import { api } from '../../services/api.js';

export const ProjectImportModal: React.FC = () => {
  const {
    importModalOpen,
    setImportModalOpen,
    refreshProjects,
    setCurrentProjectId,
    setCurrentView,
    setNotification
  } = useProject();

  const [activeTab, setActiveTab] = useState<'github' | 'upload'>('github');

  // GitHub Form
  const [githubUrl, setGithubUrl] = useState('');
  const [branch, setBranch] = useState('');

  // Upload Form
  const [projectName, setProjectName] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, string>>({});
  const [fileCount, setFileCount] = useState(0);

  // Analysis Options
  const [includeTests, setIncludeTests] = useState(false);
  const [includeGenerated, setIncludeGenerated] = useState(false);
  const [analysisDepth, setAnalysisDepth] = useState<'full' | 'quick'>('full');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!importModalOpen) return null;

  const handleGitHubSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!githubUrl.trim()) {
      setErrorMsg('Please enter a GitHub repository URL.');
      return;
    }

    try {
      setIsLoading(true);
      const res = await api.importGitHub(githubUrl, branch || undefined);
      await refreshProjects();
      setCurrentProjectId(res.project.id);
      setImportModalOpen(false);
      setCurrentView('overview');
      setNotification({
        type: 'success',
        message: `Successfully imported ${res.project.name} (${res.filesImported} files analyzed)!`
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to import GitHub repository.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const filesDict: Record<string, string> = {};
    let readCount = 0;
    const total = files.length;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      // get relative path if webkitRelativePath exists
      const relPath = file.webkitRelativePath || file.name;

      // Skip large binary files or vendor
      if (file.size > 500000) continue;

      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        filesDict[relPath] = text;
        readCount++;
        if (readCount === total || readCount >= Object.keys(filesDict).length) {
          setUploadedFiles(filesDict);
          setFileCount(Object.keys(filesDict).length);
          if (!projectName) {
            const firstDir = relPath.split('/')[0];
            setProjectName(firstDir || 'my-project');
          }
        }
      };
      reader.readAsText(file);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!projectName.trim()) {
      setErrorMsg('Please enter a project name.');
      return;
    }

    if (Object.keys(uploadedFiles).length === 0) {
      setErrorMsg('Please select at least one source file or project folder.');
      return;
    }

    try {
      setIsLoading(true);
      const res = await api.uploadProject(projectName, 'Locally uploaded codebase', uploadedFiles);
      await refreshProjects();
      setCurrentProjectId(res.project.id);
      setImportModalOpen(false);
      setCurrentView('overview');
      setNotification({
        type: 'success',
        message: `Successfully imported and mapped ${res.project.name}!`
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to process uploaded files.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#0f172a] border border-[#2d3d5f] rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#1e293b] flex items-center justify-between bg-[#111c33]">
          <div className="flex items-center space-x-2.5">
            <div className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Import Codebase to Map</h2>
              <p className="text-[11px] text-slate-400">Analyze architecture, dependencies, data flows, and code quality</p>
            </div>
          </div>
          <button
            onClick={() => setImportModalOpen(false)}
            className="text-slate-400 hover:text-white p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex border-b border-[#1e293b] bg-[#0c1322]">
          <button
            type="button"
            onClick={() => { setActiveTab('github'); setErrorMsg(null); }}
            className={`flex-1 py-3 text-xs font-semibold flex items-center justify-center space-x-2 transition-colors border-b-2 ${
              activeTab === 'github'
                ? 'border-cyan-400 text-cyan-400 bg-[#142038]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Github className="w-4 h-4" />
            <span>GitHub Repository</span>
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('upload'); setErrorMsg(null); }}
            className={`flex-1 py-3 text-xs font-semibold flex items-center justify-center space-x-2 transition-colors border-b-2 ${
              activeTab === 'upload'
                ? 'border-cyan-400 text-cyan-400 bg-[#142038]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <UploadCloud className="w-4 h-4" />
            <span>Local Folder / Files Upload</span>
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6">
          {errorMsg && (
            <div className="mb-4 p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-red-200 text-xs flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {activeTab === 'github' ? (
            <form onSubmit={handleGitHubSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  GitHub Repository URL <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/expressjs/express"
                  className="w-full bg-[#131d30] border border-[#293959] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
                  disabled={isLoading}
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Public repositories are fetched live via the GitHub Trees API and analyzed.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Branch (Optional)
                </label>
                <input
                  type="text"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="main or master (default)"
                  className="w-full bg-[#131d30] border border-[#293959] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
                  disabled={isLoading}
                />
              </div>

              {/* Analysis Options */}
              <div className="pt-3 border-t border-[#1e293b] space-y-2.5">
                <div className="text-xs font-medium text-slate-300">Analysis Pipeline Options</div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center space-x-2 text-xs text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeTests}
                      onChange={(e) => setIncludeTests(e.target.checked)}
                      className="rounded border-[#293959] bg-[#131d30] text-cyan-500 focus:ring-0"
                    />
                    <span>Include test files</span>
                  </label>
                  <label className="flex items-center space-x-2 text-xs text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeGenerated}
                      onChange={(e) => setIncludeGenerated(e.target.checked)}
                      className="rounded border-[#293959] bg-[#131d30] text-cyan-500 focus:ring-0"
                    />
                    <span>Include build files</span>
                  </label>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="px-4 py-2 text-xs text-slate-400 hover:text-white rounded-lg"
                  disabled={isLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2 text-xs font-semibold rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-600/25 flex items-center space-x-2 disabled:opacity-50"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Fetching & Analyzing Repository...</span>
                    </>
                  ) : (
                    <span>Start Analysis</span>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Project Name <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g. MyAuthService"
                  className="w-full bg-[#131d30] border border-[#293959] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                  disabled={isLoading}
                />
              </div>

              {/* Upload Dropzone */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Select Project Folder or Files <span className="text-red-400">*</span>
                </label>
                <div className="border-2 border-dashed border-[#293959] hover:border-cyan-400/60 rounded-xl p-6 text-center bg-[#11192b] transition-colors relative">
                  <input
                    type="file"
                    multiple
                    // @ts-ignore
                    webkitdirectory="true"
                    onChange={handleFileUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    disabled={isLoading}
                  />
                  <FolderOpen className="w-8 h-8 text-cyan-400 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-200">
                    Click to select folder or drag & drop files
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Supports TypeScript, JavaScript, Python, Go, Rust, Java, SQL, JSON
                  </p>
                </div>

                {fileCount > 0 && (
                  <div className="mt-2 text-xs text-emerald-400 flex items-center space-x-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Loaded {fileCount} source files ready for static graph parsing.</span>
                  </div>
                )}
              </div>

              <div className="pt-4 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="px-4 py-2 text-xs text-slate-400 hover:text-white rounded-lg"
                  disabled={isLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading || fileCount === 0}
                  className="px-5 py-2 text-xs font-semibold rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-600/25 flex items-center space-x-2 disabled:opacity-50"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Parsing AST & Graph...</span>
                    </>
                  ) : (
                    <span>Start Analysis</span>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
