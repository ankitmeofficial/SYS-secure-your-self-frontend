import { useState, useEffect, useCallback } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { 
  getWebsites, 
  getAnalyticsSummary, 
  getRecentLogsByWebsite, 
  getTopIPsByWebsite, 
  getTopRoutesByWebsite,
  updateDDoSThreshold
} from '../utils/api';

const Dashboard = () => {
  const [websites, setWebsites] = useState([]);
  const [selectedWebsiteId, setSelectedWebsiteId] = useState('');
  const [summary, setSummary] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);
  const [topIPs, setTopIPs] = useState([]);
  const [topRoutes, setTopRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [showThresholdModal, setShowThresholdModal] = useState(false);
  const [thresholdValues, setThresholdValues] = useState({ ddosThreshold: 20, ddosWindowSeconds: 20 });
  const [updatingThreshold, setUpdatingThreshold] = useState(false);
  const [thresholdError, setThresholdError] = useState(null);

  const fetchWebsites = useCallback(async () => {
    try {
      const response = await getWebsites();
      if (response.success && response.websites.length > 0) {
        setWebsites(response.websites);
        // Auto-select first website
        if (!selectedWebsiteId && response.websites[0]) {
          setSelectedWebsiteId(response.websites[0].id);
        }
        // Update threshold values when website is selected
        if (selectedWebsiteId) {
          const selected = response.websites.find(w => w.id === selectedWebsiteId);
          if (selected) {
            setThresholdValues({
              ddosThreshold: selected.ddosThreshold || 20,
              ddosWindowSeconds: selected.ddosWindowSeconds || 20
            });
          }
        }
      }
    } catch (error) {
      console.error('Error fetching websites:', error);
      setError('Failed to load websites');
    }
  }, [selectedWebsiteId]);

  const fetchAllData = useCallback(async () => {
    if (!selectedWebsiteId) return;

    try {
      setLoading(true);
      setError(null);

      console.log('[Dashboard] Fetching data for websiteId:', selectedWebsiteId);

      // Fetch all data in parallel
      const [summaryResponse, logsResponse, ipsResponse, routesResponse] = await Promise.all([
        getAnalyticsSummary(selectedWebsiteId),
        getRecentLogsByWebsite(selectedWebsiteId, 50),
        getTopIPsByWebsite(selectedWebsiteId, 5),
        getTopRoutesByWebsite(selectedWebsiteId, 5)
      ]);

      console.log('[Dashboard] Summary response:', summaryResponse);
      console.log('[Dashboard] Logs response:', logsResponse);
      console.log('[Dashboard] IPs response:', ipsResponse);

      if (summaryResponse.success) {
        console.log('[Dashboard] Setting summary data:', summaryResponse.data);
        setSummary(summaryResponse.data);
      } else {
        console.warn('[Dashboard] Summary response not successful:', summaryResponse);
      }

      if (logsResponse.success) {
        setRecentLogs(logsResponse.logs || []);
      }

      if (ipsResponse.success) {
        setTopIPs(ipsResponse.topIPs || []);
      }

      if (routesResponse.success) {
        setTopRoutes(routesResponse.topRoutes || []);
      }
    } catch (error) {
      console.error('[Dashboard] Error fetching analytics data:', error);
      console.error('[Dashboard] Error details:', error.response?.data || error.message);
      setError(`Failed to load analytics data: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }, [selectedWebsiteId]);

  // Fetch websites on mount
  useEffect(() => {
    fetchWebsites();
  }, [fetchWebsites]);

  // Fetch analytics data when website changes
  useEffect(() => {
    if (selectedWebsiteId) {
      fetchAllData();
      // Update threshold values when website changes
      const selected = websites.find(w => w.id === selectedWebsiteId);
      if (selected) {
        setThresholdValues({
          ddosThreshold: selected.ddosThreshold || 20,
          ddosWindowSeconds: selected.ddosWindowSeconds || 20
        });
      }
    } else {
      setSummary(null);
      setRecentLogs([]);
      setTopIPs([]);
      setTopRoutes([]);
      setLoading(false);
    }
  }, [selectedWebsiteId, fetchAllData, websites]);

  // Auto-refresh interval
  useEffect(() => {
    if (!autoRefresh || !selectedWebsiteId) return;

    const interval = setInterval(() => {
      fetchAllData();
    }, 10000); // Refresh every 10 seconds

    return () => clearInterval(interval);
  }, [autoRefresh, selectedWebsiteId, fetchAllData]);

  const formatDate = (dateString) => {
    if (!dateString) return 'No data yet';
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const formatTimeAgo = (dateString) => {
    if (!dateString) return 'No data yet';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  };

  const handleUpdateThreshold = async () => {
    if (!selectedWebsiteId) return;

    // Validate inputs before sending
    const ddosThreshold = Number(thresholdValues.ddosThreshold);
    const ddosWindowSeconds = Number(thresholdValues.ddosWindowSeconds);

    if (isNaN(ddosThreshold) || ddosThreshold < 1 || ddosThreshold > 1000) {
      setThresholdError('Request limit must be a number between 1 and 1000');
      return;
    }

    if (isNaN(ddosWindowSeconds) || ddosWindowSeconds < 1 || ddosWindowSeconds > 300) {
      setThresholdError('Time window must be a number between 1 and 300 seconds');
      return;
    }

    try {
      setUpdatingThreshold(true);
      setError(null);
      setThresholdError(null);

      const response = await updateDDoSThreshold(
        selectedWebsiteId,
        ddosThreshold,
        ddosWindowSeconds
      );

      if (response.success) {
        // Update local websites state
        setWebsites(prev => prev.map(w => 
          w.id === selectedWebsiteId 
            ? { ...w, ddosThreshold: ddosThreshold, ddosWindowSeconds: ddosWindowSeconds }
            : w
        ));
        setShowThresholdModal(false);
        setError(null);
      }
    } catch (error) {
      console.error('Error updating threshold:', error);
      const errorMessage = error.response?.data?.message || error.response?.data?.error || 'Failed to update threshold settings';
      setThresholdError(errorMessage);
      setError(errorMessage);
    } finally {
      setUpdatingThreshold(false);
    }
  };

  const SummaryCard = ({ title, value, icon, color }) => (
    <div className="bg-slate-800 rounded-2xl shadow-lg p-4 md:p-6 border border-slate-700 hover:border-slate-600 transition-colors">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-slate-400 text-xs md:text-sm font-medium mb-1">{title}</p>
          <p className={`text-2xl md:text-3xl font-bold ${color}`}>{value}</p>
        </div>
        <div className={`${color} bg-opacity-20 p-3 rounded-lg`}>
          {icon}
        </div>
      </div>
    </div>
  );

  const selectedWebsite = websites.find(w => w.id === selectedWebsiteId);

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="bg-slate-800 rounded-lg shadow-lg p-4 md:p-6 border border-slate-700">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">Website Analytics</h1>
            <p className="text-slate-400 text-sm md:text-base">Real-time traffic & DDoS monitoring</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-shrink-0">
              <label className="block text-sm font-medium text-slate-300 mb-2">Website</label>
              <select
                value={selectedWebsiteId}
                onChange={(e) => setSelectedWebsiteId(e.target.value)}
                className="w-full md:w-64 px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Select Website --</option>
                {websites.map(website => (
                  <option key={website.id} value={website.id}>
                    {website.name} ({website.mode})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoRefresh}
                  onChange={(e) => setAutoRefresh(e.target.checked)}
                  className="w-4 h-4 rounded bg-slate-700 border-slate-600 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-slate-300">Auto-refresh</span>
              </label>
              {selectedWebsiteId && (
                <button
                  onClick={() => {
                    setShowThresholdModal(true);
                    setThresholdError(null);
                    // Reset to current website values
                    const selected = websites.find(w => w.id === selectedWebsiteId);
                    if (selected) {
                      setThresholdValues({
                        ddosThreshold: selected.ddosThreshold || 20,
                        ddosWindowSeconds: selected.ddosWindowSeconds || 20
                      });
                    }
                  }}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                  </svg>
                  DDoS Settings
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* DDoS Threshold Modal */}
      {showThresholdModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-lg shadow-xl border border-slate-700 max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">DDoS Protection Settings</h2>
              <button
                onClick={() => {
                  setShowThresholdModal(false);
                  setThresholdError(null);
                }}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="space-y-4">
              {thresholdError && (
                <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-3">
                  <p className="text-red-400 text-sm">{thresholdError}</p>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Request Limit (per time window)
                </label>
                <input
                  type="number"
                  min="1"
                  max="1000"
                  value={thresholdValues.ddosThreshold}
                  onChange={(e) => {
                    const value = e.target.value === '' ? '' : parseInt(e.target.value);
                    if (value === '' || (!isNaN(value) && value >= 1 && value <= 1000)) {
                      setThresholdValues(prev => ({ ...prev, ddosThreshold: value === '' ? 20 : value }));
                    }
                  }}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <p className="text-xs text-slate-400 mt-1">Number of requests allowed before blocking (1-1000)</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Time Window (seconds)
                </label>
                <input
                  type="number"
                  min="1"
                  max="300"
                  value={thresholdValues.ddosWindowSeconds}
                  onChange={(e) => {
                    const value = e.target.value === '' ? '' : parseInt(e.target.value);
                    if (value === '' || (!isNaN(value) && value >= 1 && value <= 300)) {
                      setThresholdValues(prev => ({ ...prev, ddosWindowSeconds: value === '' ? 20 : value }));
                    }
                  }}
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <p className="text-xs text-slate-400 mt-1">Time window in seconds to count requests (1-300)</p>
              </div>

              <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
                <p className="text-sm text-blue-300">
                  <strong>Current Setting:</strong> Block IPs that make <strong>{thresholdValues.ddosThreshold}</strong> or more requests within <strong>{thresholdValues.ddosWindowSeconds}</strong> seconds.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleUpdateThreshold}
                  disabled={updatingThreshold}
                  className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                    updatingThreshold
                      ? 'bg-slate-600 text-slate-400 cursor-not-allowed'
                      : 'bg-purple-600 hover:bg-purple-700 text-white'
                  }`}
                >
                  {updatingThreshold ? 'Updating...' : 'Save Settings'}
                </button>
                <button
                  onClick={() => {
                    setShowThresholdModal(false);
                    setThresholdError(null);
                  }}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-red-400 font-semibold">{error}</p>
          </div>
        </div>
      )}

      {!selectedWebsiteId ? (
        <div className="bg-slate-800 rounded-lg shadow-lg p-8 border border-slate-700 text-center">
          <div className="text-slate-400 mb-4">
            <svg className="w-16 h-16 mx-auto mb-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-lg">Please select a website to view analytics</p>
          </div>
        </div>
      ) : loading ? (
        <div className="bg-slate-800 rounded-lg shadow-lg p-8 border border-slate-700 text-center">
          <div className="text-slate-400">Loading analytics data...</div>
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            <SummaryCard
              title="Requests (Last 10 min)"
              value={summary?.totalRequestsLast10Min || 0}
              color="text-blue-400"
              icon={
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              }
            />
            <SummaryCard
              title="Unique IPs (Last 10 min)"
              value={summary?.uniqueIPsLast10Min || 0}
              color="text-green-400"
              icon={
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              }
            />
            <SummaryCard
              title="Blocked IPs (Total)"
              value={summary?.blockedIPCountTotal || 0}
              color="text-red-400"
              icon={
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                </svg>
              }
            />
            <SummaryCard
              title="Last Activity"
              value={formatTimeAgo(summary?.lastRequestAt)}
              color="text-yellow-400"
              icon={
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              }
            />
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Requests Per Minute Chart */}
            <div className="bg-slate-800 rounded-lg shadow-lg p-4 md:p-6 border border-slate-700">
              <h2 className="text-lg md:text-xl font-bold text-white mb-4">Requests Per Minute</h2>
              {summary?.requestsPerMinute && summary.requestsPerMinute.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={summary.requestsPerMinute}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                    <XAxis 
                      dataKey="timestamp" 
                      stroke="#94a3b8"
                      tickFormatter={(value) => {
                        if (!value) return '';
                        try {
                          const date = new Date(value);
                          if (isNaN(date.getTime())) {
                            console.warn('[Dashboard] Invalid timestamp:', value);
                            return '';
                          }
                          return `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
                        } catch (e) {
                          console.error('[Dashboard] Error parsing timestamp:', value, e);
                          return '';
                        }
                      }}
                    />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#1e293b', 
                        border: '1px solid #475569',
                        borderRadius: '8px',
                        color: '#e2e8f0'
                      }}
                      labelFormatter={(value) => {
                        if (!value) return 'N/A';
                        try {
                          const date = new Date(value);
                          if (isNaN(date.getTime())) {
                            return 'Invalid date';
                          }
                          return date.toLocaleString();
                        } catch {
                          return 'Invalid date';
                        }
                      }}
                    />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="count" 
                      stroke="#3b82f6" 
                      strokeWidth={2}
                      dot={{ fill: '#3b82f6', r: 3 }}
                      name="Requests"
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-64">
                  <div className="text-slate-400">No data available</div>
                </div>
              )}
            </div>

            {/* Top IPs or Routes Chart */}
            <div className="bg-slate-800 rounded-lg shadow-lg p-4 md:p-6 border border-slate-700">
              <h2 className="text-lg md:text-xl font-bold text-white mb-4">
                {topIPs.length > 0 ? 'Top IPs (Last Hour)' : 'Top Routes (Last Hour)'}
              </h2>
              {topIPs.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={topIPs}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                    <XAxis 
                      dataKey="ip" 
                      stroke="#94a3b8"
                      angle={-45}
                      textAnchor="end"
                      height={80}
                    />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#1e293b', 
                        border: '1px solid #475569',
                        borderRadius: '8px',
                        color: '#e2e8f0'
                      }}
                    />
                    <Legend />
                    <Bar dataKey="count" fill="#10b981" name="Requests" />
                  </BarChart>
                </ResponsiveContainer>
              ) : topRoutes.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={topRoutes}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                    <XAxis 
                      dataKey="route" 
                      stroke="#94a3b8"
                      angle={-45}
                      textAnchor="end"
                      height={80}
                    />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#1e293b', 
                        border: '1px solid #475569',
                        borderRadius: '8px',
                        color: '#e2e8f0'
                      }}
                    />
                    <Legend />
                    <Bar dataKey="count" fill="#f59e0b" name="Requests" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-64">
                  <div className="text-slate-400">No data available</div>
                </div>
              )}
            </div>
          </div>

          {/* Recent Logs Table */}
          <div className="bg-slate-800 rounded-lg shadow-lg border border-slate-700 overflow-hidden">
            <div className="p-4 md:p-6 border-b border-slate-700">
              <h2 className="text-lg md:text-xl font-bold text-white">Recent Logs</h2>
              {selectedWebsite && (
                <p className="text-sm text-slate-400 mt-1">
                  Website: <span className="font-semibold text-slate-300">{selectedWebsite.name}</span>
                </p>
              )}
            </div>
            {recentLogs.length === 0 ? (
              <div className="p-8 text-center">
                <div className="text-slate-400 mb-4">
                  <svg className="w-16 h-16 mx-auto mb-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="text-lg">No traffic logs yet for this website.</p>
                </div>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-slate-700/50">
                      <tr>
                        <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">Time</th>
                        <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">IP</th>
                        <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider hidden md:table-cell">Route</th>
                        <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">Method</th>
                        <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider hidden lg:table-cell">User Agent</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700">
                      {recentLogs.map((log, index) => (
                        <tr key={index} className="hover:bg-slate-700/30 transition-colors">
                          <td className="px-3 md:px-6 py-4 whitespace-nowrap text-xs md:text-sm text-slate-300">
                            {formatDate(log.createdAt)}
                          </td>
                          <td className="px-3 md:px-6 py-4 whitespace-nowrap text-xs md:text-sm text-slate-300 font-mono">
                            {log.ip}
                          </td>
                          <td className="px-3 md:px-6 py-4 text-xs md:text-sm text-slate-300 hidden md:table-cell">
                            {log.route}
                          </td>
                          <td className="px-3 md:px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 py-1 text-xs font-semibold rounded ${
                              log.method === 'GET' ? 'bg-blue-500/20 text-blue-400' :
                              log.method === 'POST' ? 'bg-green-500/20 text-green-400' :
                              log.method === 'PUT' ? 'bg-yellow-500/20 text-yellow-400' :
                              log.method === 'DELETE' ? 'bg-red-500/20 text-red-400' :
                              'bg-slate-500/20 text-slate-400'
                            }`}>
                              {log.method}
                            </span>
                          </td>
                          <td className="px-3 md:px-6 py-4 text-xs md:text-sm text-slate-400 max-w-md truncate hidden lg:table-cell">
                            {log.userAgent || 'N/A'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="p-4 border-t border-slate-700">
                  <span className="text-sm text-slate-400">Showing {recentLogs.length} recent requests</span>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
