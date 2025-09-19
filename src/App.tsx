import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Layout } from './components/shared/Layout';
import { ErrorBoundary } from './components/shared/ErrorBoundary';
import { Overview } from './components/Overview';
import { MissionPage } from './components/missions/MissionPage';

import { DatasetTable } from './components/datasets/DatasetTable';
import { PipelineDAG } from './components/pipeline/PipelineDAG';
import { ChatInterface } from './components/chat/ChatInterface';

function DatasetPage() {
  return <DatasetTable />;
}

function PipelinePage() {
  return <PipelineDAG />;
}

function ChatPage() {
  return <ChatInterface />;
}

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Overview />} />
            <Route path="missions" element={<MissionPage />} />
            <Route path="datasets" element={<DatasetPage />} />
            <Route path="pipeline" element={<PipelinePage />} />
            <Route path="chat" element={<ChatPage />} />
          </Route>
        </Routes>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
