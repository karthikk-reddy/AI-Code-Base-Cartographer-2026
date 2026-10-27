import React from 'react';
import { ProjectProvider, useProject } from './context/ProjectContext.js';
import { Sidebar } from './components/layout/Sidebar.js';
import { TopNavbar } from './components/layout/TopNavbar.js';
import { GlobalSearchModal } from './components/layout/GlobalSearchModal.js';
import { ProjectImportModal } from './components/modals/ProjectImportModal.js';

// Views
import { LandingPage } from './components/views/LandingPage.js';
import { ProjectDashboard } from './components/views/ProjectDashboard.js';
import { ProjectsView } from './components/views/ProjectsView.js';
import { ArchitectureMap } from './components/views/ArchitectureMap.js';
import { DependencyGraph } from './components/views/DependencyGraph.js';
import { DataFlowExplorer } from './components/views/DataFlowExplorer.js';
import { CodeExplorer } from './components/views/CodeExplorer.js';
import { AiAssistant } from './components/views/AiAssistant.js';
import { CodeQualityView } from './components/views/CodeQualityView.js';
import { SecurityAnalysisView } from './components/views/SecurityAnalysisView.js';
import { DocumentationView } from './components/views/DocumentationView.js';
import { SettingsView } from './components/views/SettingsView.js';
import { AnalysisPipelineView } from './components/views/AnalysisPipelineView.js';

const MainLayout: React.FC = () => {
  const { currentView } = useProject();

  const renderCurrentView = () => {
    switch (currentView) {
      case 'landing':
        return <LandingPage />;
      case 'overview':
        return <ProjectDashboard />;
      case 'projects':
        return <ProjectsView />;
      case 'architecture':
        return <ArchitectureMap />;
      case 'dependencies':
        return <DependencyGraph />;
      case 'data-flow':
        return <DataFlowExplorer />;
      case 'code-explorer':
        return <CodeExplorer />;
      case 'ai-assistant':
        return <AiAssistant />;
      case 'quality':
        return <CodeQualityView />;
      case 'security':
        return <SecurityAnalysisView />;
      case 'documentation':
        return <DocumentationView />;
      case 'settings':
        return <SettingsView />;
      case 'pipeline':
        return <AnalysisPipelineView />;
      default:
        return <ProjectDashboard />;
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0b0f19] text-slate-100">
      {/* Persistent Left Sidebar */}
      <Sidebar />

      {/* Main App Container */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Navbar */}
        <TopNavbar />

        {/* Active View Container */}
        <main className="flex-1 flex flex-col overflow-hidden relative">
          {renderCurrentView()}
        </main>
      </div>

      {/* Modals */}
      <GlobalSearchModal />
      <ProjectImportModal />
    </div>
  );
};

export function App() {
  return (
    <ProjectProvider>
      <MainLayout />
    </ProjectProvider>
  );
}

export default App;
