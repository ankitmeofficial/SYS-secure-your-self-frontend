import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import AIThreats from './pages/AIThreats';
import BlockedIPs from './pages/BlockedIPs';
import IntegrationGuide from './pages/IntegrationGuide';
import Websites from './pages/Websites';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <Router>
      <Routes>
        {/* Public route - Login page */}
        <Route path="/" element={<Login />} />
        
        {/* Protected routes - require authentication */}
        <Route
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/ai-threats" element={<AIThreats />} />
          <Route path="/blocked-ips" element={<BlockedIPs />} />
          <Route path="/integration" element={<IntegrationGuide />} />
          <Route path="/websites" element={<Websites />} />
        </Route>

        {/* Redirect any unknown routes to login */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;



