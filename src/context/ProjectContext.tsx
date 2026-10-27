import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Project, AnalysisRun, SymbolItem } from '../types/index.js';
import { api } from '../services/api.js';

interface ProjectContextType {
  currentProject: Project | null;
  projects: Project[];
  loadingProjects: boolean;
  setCurrentProjectId: (id: string) => void;
  refreshProjects: () => Promise<void>;
  currentView: string;
  setCurrentView: (view: string) => void;
  isAnalyzing: boolean;
  currentRun: AnalysisRun | null;
  startAnalysis: () => Promise<void>;
  selectedFile: string | null;
  setSelectedFile: (file: string | null) => void;
  selectedSymbol: SymbolItem | null;
  setSelectedSymbol: (sym: SymbolItem | null) => void;
  searchModalOpen: boolean;
  setSearchModalOpen: (open: boolean) => void;
  importModalOpen: boolean;
  setImportModalOpen: (open: boolean) => void;
  notification: { type: 'success' | 'error' | 'info'; message: string } | null;
  setNotification: (notif: { type: 'success' | 'error' | 'info'; message: string } | null) => void;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export const ProjectProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProjectId, setCurrentProjectIdState] = useState<string>('cartocommerce');
  const [currentView, setCurrentView] = useState<string>('overview');
  const [loadingProjects, setLoadingProjects] = useState<boolean>(true);

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [currentRun, setCurrentRun] = useState<AnalysisRun | null>(null);

  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [selectedSymbol, setSelectedSymbol] = useState<SymbolItem | null>(null);

  const [searchModalOpen, setSearchModalOpen] = useState<boolean>(false);
  const [importModalOpen, setImportModalOpen] = useState<boolean>(false);

  const [notification, setNotification] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const refreshProjects = async () => {
    try {
      const list = await api.getProjects();
      setProjects(list);
      if (list.length > 0 && !list.find(p => p.id === currentProjectId)) {
        setCurrentProjectIdState(list[0].id);
      }
    } catch (err: any) {
      console.error('Failed to load projects:', err);
    } finally {
      setLoadingProjects(false);
    }
  };

  useEffect(() => {
    refreshProjects();
  }, []);

  const currentProject = projects.find(p => p.id === currentProjectId) || (projects.length > 0 ? projects[0] : null);

  const setCurrentProjectId = (id: string) => {
    setCurrentProjectIdState(id);
    setSelectedFile(null);
    setSelectedSymbol(null);
  };

  const startAnalysis = async () => {
    if (!currentProject) return;
    try {
      setIsAnalyzing(true);
      setCurrentView('pipeline');
      const { runId } = await api.triggerAnalysis(currentProject.id);

      // Poll status
      const pollInterval = setInterval(async () => {
        try {
          const run = await api.getAnalysisStatus(currentProject.id, runId);
          setCurrentRun(run);
          if (run.status === 'completed' || run.status === 'failed') {
            clearInterval(pollInterval);
            setIsAnalyzing(false);
            await refreshProjects();
            setNotification({
              type: run.status === 'completed' ? 'success' : 'error',
              message: run.status === 'completed' ? 'Analysis pipeline completed successfully!' : 'Analysis failed.'
            });
          }
        } catch (err) {
          clearInterval(pollInterval);
          setIsAnalyzing(false);
        }
      }, 500);
    } catch (err: any) {
      setIsAnalyzing(false);
      setNotification({ type: 'error', message: err.message || 'Analysis initiation failed' });
    }
  };

  // Keyboard shortcut Cmd+K / Ctrl+K for global search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchModalOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Clear notifications after 5 seconds
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  return (
    <ProjectContext.Provider
      value={{
        currentProject,
        projects,
        loadingProjects,
        setCurrentProjectId,
        refreshProjects,
        currentView,
        setCurrentView,
        isAnalyzing,
        currentRun,
        startAnalysis,
        selectedFile,
        setSelectedFile,
        selectedSymbol,
        setSelectedSymbol,
        searchModalOpen,
        setSearchModalOpen,
        importModalOpen,
        setImportModalOpen,
        notification,
        setNotification
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
};

export const useProject = () => {
  const context = useContext(ProjectContext);
  if (!context) {
    throw new Error('useProject must be used within a ProjectProvider');
  }
  return context;
};
