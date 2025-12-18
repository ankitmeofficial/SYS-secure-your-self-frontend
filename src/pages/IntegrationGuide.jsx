import { useState, useEffect } from 'react';
import { getWebsites, testIntegration } from '../utils/api';

const IntegrationGuide = () => {
  const [websites, setWebsites] = useState([]);
  const [selectedWebsite, setSelectedWebsite] = useState('');
  const [integrationStatus, setIntegrationStatus] = useState('unknown');
  const [websiteDetails, setWebsiteDetails] = useState(null);
  const [testing, setTesting] = useState(false);
  const [lastSeen, setLastSeen] = useState(null);

  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  // Fetch websites on mount
  useEffect(() => {
    fetchWebsites();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch integration status when website changes
  useEffect(() => {
    if (selectedWebsite) {
      const website = websites.find(w => w.id === selectedWebsite);
      if (website) {
        setWebsiteDetails(website);
        checkIntegrationStatus(website.id);
      }
    } else {
      setWebsiteDetails(null);
      setIntegrationStatus('unknown');
      setLastSeen(null);
    }
  }, [selectedWebsite, websites]);

  const fetchWebsites = async () => {
    try {
      const response = await getWebsites();
      if (response.success && response.websites.length > 0) {
        setWebsites(response.websites);
        // Auto-select first website
        if (!selectedWebsite && response.websites[0]) {
          setSelectedWebsite(response.websites[0].id);
        }
      }
    } catch (error) {
      console.error('Error fetching websites:', error);
    }
  };

  const checkIntegrationStatus = async (websiteId) => {
    try {
      setTesting(true);
      const response = await testIntegration(websiteId);
      if (response.success) {
        setIntegrationStatus(response.status);
        setLastSeen(response.lastSeen);
        setWebsiteDetails(response.website);
      }
    } catch (error) {
      console.error('Error checking integration status:', error);
      setIntegrationStatus('unknown');
    } finally {
      setTesting(false);
    }
  };

  const handleTestConnection = () => {
    if (selectedWebsite) {
      checkIntegrationStatus(selectedWebsite);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      alert('Copied to clipboard!');
    }).catch(err => {
      console.error('Failed to copy:', err);
    });
  };

  // Generate code snippets based on website mode
  const getLiveCodeSnippet = () => {
    if (!websiteDetails) return '';
    
    return `// Express.js Middleware
// Add this to your Express app (usually in app.js or server.js)

app.use((req, res, next) => {
  // Send tracking request asynchronously (non-blocking)
  fetch("${API_BASE_URL}/track", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-website-key": "${websiteDetails.websiteKey}"
    },
    body: JSON.stringify({
      ip: req.ip || req.connection.remoteAddress || req.headers['x-forwarded-for']?.split(',')[0] || 'unknown',
      route: req.originalUrl || req.url,
      method: req.method,
      userAgent: req.headers["user-agent"] || ""
    })
  }).catch(() => {
    // Silently fail - don't block user's request
  });
  next();
});`;
  };

  const getLocalhostCodeSnippet = () => {
    if (!websiteDetails) return '';
    
    return `// Express.js Middleware for LOCALHOST
// Add this to your Express app (e.g., app.js or server.js)
// Requires Node 18+ (or any environment with global fetch)

app.use((req, res, next) => {
  fetch("${API_BASE_URL}/track", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-website-key": "${websiteDetails.websiteKey}"
    },
    body: JSON.stringify({
      ip: req.ip || req.connection.remoteAddress || req.headers['x-forwarded-for']?.split(',')[0] || "localhost",
      route: req.originalUrl || req.url,
      method: req.method,
      userAgent: req.headers["user-agent"] || ""
    })
  }).catch(() => {
    // Silently fail - don't block user's request
  });

  next();
});`;
  };

  const getStatusBadge = () => {
    if (integrationStatus === 'connected') {
      return (
        <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-sm font-semibold flex items-center gap-2">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          Connected
        </span>
      );
    } else if (integrationStatus === 'not_connected') {
      return (
        <span className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-sm font-semibold flex items-center gap-2">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          Not Connected
        </span>
      );
    } else {
      return (
        <span className="px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded-full text-sm font-semibold flex items-center gap-2">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
          </svg>
          Unknown
        </span>
      );
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Never';
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="bg-slate-800 rounded-lg shadow-lg p-4 md:p-6 border border-slate-700">
        <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">Integration Guide</h1>
        <p className="text-slate-400 text-sm md:text-base">
          Connect your website to the DDoS Monitoring System
        </p>
      </div>

      {/* Website Selector */}
      <div className="bg-slate-800 rounded-lg shadow-lg p-4 md:p-6 border border-slate-700">
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Select Website
        </label>
        <select
          value={selectedWebsite}
          onChange={(e) => setSelectedWebsite(e.target.value)}
          className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">-- Select Website --</option>
          {websites.map(website => (
            <option key={website.id} value={website.id}>
              {website.name} ({website.mode})
            </option>
          ))}
        </select>
      </div>

      {!selectedWebsite ? (
        <div className="bg-slate-800 rounded-lg shadow-lg p-8 border border-slate-700 text-center">
          <div className="text-slate-400 mb-4">
            <svg className="w-16 h-16 mx-auto mb-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-lg">Please select a website to view integration instructions</p>
          </div>
        </div>
      ) : websiteDetails ? (
        <>
          {/* Status Card */}
          <div className="bg-slate-800 rounded-lg shadow-lg p-4 md:p-6 border border-slate-700">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex-1">
                <h2 className="text-lg md:text-xl font-bold text-white mb-3">Integration Status</h2>
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400 text-sm">Website:</span>
                    <span className="text-white font-semibold">{websiteDetails.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400 text-sm">Website Key:</span>
                    <span className="text-white font-mono text-sm bg-slate-700 px-2 py-1 rounded">
                      {websiteDetails.websiteKey}
                    </span>
                    <button
                      onClick={() => copyToClipboard(websiteDetails.websiteKey)}
                      className="text-blue-400 hover:text-blue-300 text-sm"
                      title="Copy to clipboard"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400 text-sm">Integration Status:</span>
                    {getStatusBadge()}
                  </div>
                  {lastSeen && (
                    <div className="flex items-center gap-3">
                      <span className="text-slate-400 text-sm">Last Seen:</span>
                      <span className="text-slate-300 text-sm">{formatDate(lastSeen)}</span>
                    </div>
                  )}
                </div>
              </div>
              <div>
                <button
                  onClick={handleTestConnection}
                  disabled={testing}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    testing
                      ? 'bg-slate-600 text-slate-400 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {testing ? 'Testing...' : 'Test Connection'}
                </button>
              </div>
            </div>
          </div>

          {/* Code Panels */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* LIVE Website Integration */}
            <div className={`bg-slate-800 rounded-lg shadow-lg border overflow-hidden ${
              websiteDetails.mode === 'live' 
                ? 'border-blue-500 ring-2 ring-blue-500/20' 
                : 'border-slate-700'
            }`}>
              <div className={`p-4 md:p-6 border-b ${
                websiteDetails.mode === 'live' 
                  ? 'bg-blue-500/10 border-blue-500/20' 
                  : 'bg-slate-700/50 border-slate-700'
              }`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                      </svg>
                      LIVE Website Integration
                    </h3>
                    <p className="text-slate-400 text-sm mt-1">Express.js middleware for production websites</p>
                  </div>
                  {websiteDetails.mode === 'live' && (
                    <span className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded text-xs font-semibold">
                      Active
                    </span>
                  )}
                </div>
              </div>
              <div className="p-4 md:p-6">
                <div className="bg-slate-900 rounded-lg p-4 overflow-x-auto">
                  <pre className="text-xs md:text-sm text-slate-300 font-mono whitespace-pre-wrap">
                    <code>{getLiveCodeSnippet()}</code>
                  </pre>
                </div>
                <button
                  onClick={() => copyToClipboard(getLiveCodeSnippet())}
                  className="mt-4 w-full px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors text-sm font-medium"
                >
                  Copy Code
                </button>
              </div>
            </div>

            {/* LOCALHOST Website Integration */}
            <div className={`bg-slate-800 rounded-lg shadow-lg border overflow-hidden ${
              websiteDetails.mode === 'localhost' 
                ? 'border-blue-500 ring-2 ring-blue-500/20' 
                : 'border-slate-700'
            }`}>
              <div className={`p-4 md:p-6 border-b ${
                websiteDetails.mode === 'localhost' 
                  ? 'bg-blue-500/10 border-blue-500/20' 
                  : 'bg-slate-700/50 border-slate-700'
              }`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      LOCALHOST Website Integration
                    </h3>
                    <p className="text-slate-400 text-sm mt-1">Script tag or Node.js for local development</p>
                  </div>
                  {websiteDetails.mode === 'localhost' && (
                    <span className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded text-xs font-semibold">
                      Active
                    </span>
                  )}
                </div>
              </div>
              <div className="p-4 md:p-6">
                <div className="bg-slate-900 rounded-lg p-4 overflow-x-auto">
                  <pre className="text-xs md:text-sm text-slate-300 font-mono whitespace-pre-wrap">
                    <code>{getLocalhostCodeSnippet()}</code>
                  </pre>
                </div>
                <button
                  onClick={() => copyToClipboard(getLocalhostCodeSnippet())}
                  className="mt-4 w-full px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors text-sm font-medium"
                >
                  Copy Code
                </button>
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div className="bg-slate-800 rounded-lg shadow-lg p-4 md:p-6 border border-slate-700">
            <h3 className="text-lg font-bold text-white mb-3">Integration Instructions</h3>
            <ol className="list-decimal list-inside space-y-2 text-slate-300 text-sm md:text-base">
              <li>Copy the code snippet above that matches your website type ({websiteDetails.mode})</li>
              <li>Add the code to your website's server-side code (Express.js middleware)</li>
              <li>Make sure your website key is correctly set: <code className="bg-slate-700 px-1 py-0.5 rounded text-xs">{websiteDetails.websiteKey}</code></li>
              <li>Deploy your website and make a few requests</li>
              <li>Click "Test Connection" to verify the integration is working</li>
              <li>You should see "Connected" status if everything is set up correctly</li>
            </ol>
            <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <p className="text-blue-300 text-sm">
                <strong>Note:</strong> The tracking requests are sent asynchronously and won't block your website's normal operation. 
                If the tracking request fails, your website will continue to function normally.
              </p>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
};

export default IntegrationGuide;

