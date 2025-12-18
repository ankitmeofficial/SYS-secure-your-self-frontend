import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { 
  getWebsites, 
  getSuspiciousIPs, 
  getBlockedIPsByWebsite, 
  blockIP, 
  unblockIPByWebsite,
  getAnalyticsSummaryByWebsite 
} from '../utils/api';

const AIThreats = () => {
  const [websites, setWebsites] = useState([]);
  const [selectedWebsite, setSelectedWebsite] = useState('');
  const [suspiciousIPs, setSuspiciousIPs] = useState([]);
  const [blockedIPs, setBlockedIPs] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});
  const [lastAnalysisTime, setLastAnalysisTime] = useState(null);

  // Fetch websites on mount
  useEffect(() => {
    fetchWebsites();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch data when website changes
  useEffect(() => {
    if (selectedWebsite) {
      fetchData();
      const interval = setInterval(fetchData, 10000); // Refresh every 10 seconds
      return () => clearInterval(interval);
    } else {
      setSuspiciousIPs([]);
      setBlockedIPs([]);
      setChartData([]);
      setLoading(false);
    }
  }, [selectedWebsite]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const fetchData = async () => {
    if (!selectedWebsite) return;

    try {
      setLoading(true);
      
      // Fetch all data in parallel
      const [suspiciousResponse, blockedResponse, analyticsResponse] = await Promise.all([
        getSuspiciousIPs(selectedWebsite),
        getBlockedIPsByWebsite(selectedWebsite),
        getAnalyticsSummaryByWebsite(selectedWebsite)
      ]);

      // Merge suspicious IPs with blocked status
      const blockedIPMap = new Map();
      if (blockedResponse.success) {
        blockedResponse.blockedIPs.forEach(block => {
          blockedIPMap.set(block.ip, block);
        });
      }

      // Combine suspicious IPs with blocked status
      let mergedIPs = [];
      if (suspiciousResponse.success) {
        mergedIPs = suspiciousResponse.suspiciousIPs.map(suspicious => ({
          ...suspicious,
          isBlocked: blockedIPMap.has(suspicious.ip),
          blockedInfo: blockedIPMap.get(suspicious.ip)
        }));
      }

      // Also include blocked IPs that might not be in suspicious list
      if (blockedResponse.success) {
        blockedResponse.blockedIPs.forEach(block => {
          if (block.reason === 'ML anomaly detection' && !mergedIPs.find(ip => ip.ip === block.ip)) {
            mergedIPs.push({
              ip: block.ip,
              websiteId: block.websiteId,
              isBlocked: true,
              detectionType: 'ML anomaly detection',
              blockedAt: block.blockedAt || block.createdAt,
              blockedInfo: block
            });
          }
        });
      }

      setSuspiciousIPs(mergedIPs);
      setBlockedIPs(blockedResponse.success ? blockedResponse.blockedIPs : []);

      // Set chart data
      if (analyticsResponse.success && analyticsResponse.data) {
        setChartData(analyticsResponse.data.requestsPerMinute || []);
      }

      // Update last analysis time
      setLastAnalysisTime(new Date());

    } catch (error) {
      console.error('Error fetching AI threats data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBlock = async (ip) => {
    if (!selectedWebsite) return;

    try {
      setActionLoading(prev => ({ ...prev, [ip]: true }));
      await blockIP(selectedWebsite, ip, 'Manual block');
      await fetchData(); // Refresh data
    } catch (error) {
      console.error('Error blocking IP:', error);
      alert('Failed to block IP. Please try again.');
    } finally {
      setActionLoading(prev => ({ ...prev, [ip]: false }));
    }
  };

  const handleUnblock = async (ip) => {
    if (!selectedWebsite) return;

    try {
      setActionLoading(prev => ({ ...prev, [ip]: true }));
      await unblockIPByWebsite(selectedWebsite, ip);
      await fetchData(); // Refresh data
    } catch (error) {
      console.error('Error unblocking IP:', error);
      alert('Failed to unblock IP. Please try again.');
    } finally {
      setActionLoading(prev => ({ ...prev, [ip]: false }));
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const getTimeAgo = (date) => {
    if (!date) return 'Never';
    const now = new Date();
    const diff = Math.floor((now - date) / 1000 / 60); // minutes
    if (diff < 2) return 'Within last 2 minutes';
    if (diff < 60) return `${diff} minutes ago`;
    const hours = Math.floor(diff / 60);
    if (hours < 24) return `${hours} hours ago`;
    return `${Math.floor(hours / 24)} days ago`;
  };

  const selectedWebsiteData = websites.find(w => w.id === selectedWebsite);
  const blockedCount = suspiciousIPs.filter(ip => ip.isBlocked).length;

  const StatCard = ({ title, value, icon, color }) => (
    <div className="bg-slate-800 rounded-xl shadow-lg p-4 md:p-6 border border-slate-700">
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

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="bg-slate-800 rounded-lg shadow-lg p-4 md:p-6 border border-slate-700">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">AI Threat Detection</h1>
            <p className="text-slate-400 text-sm md:text-base">
              Suspicious traffic identified by ML anomaly detection
            </p>
          </div>
          <div className="flex-shrink-0">
            <label className="block text-sm font-medium text-slate-300 mb-2">Select Website</label>
            <select
              value={selectedWebsite}
              onChange={(e) => setSelectedWebsite(e.target.value)}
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
        </div>
      </div>

      {!selectedWebsite ? (
        <div className="bg-slate-800 rounded-lg shadow-lg p-8 border border-slate-700 text-center">
          <div className="text-slate-400 mb-4">
            <svg className="w-16 h-16 mx-auto mb-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-lg">Please select a website to view AI threats</p>
          </div>
        </div>
      ) : loading ? (
        <div className="bg-slate-800 rounded-lg shadow-lg p-8 border border-slate-700 text-center">
          <div className="text-slate-400">Loading AI threat data...</div>
        </div>
      ) : suspiciousIPs.length === 0 ? (
        <div className="bg-slate-800 rounded-lg shadow-lg p-8 border border-slate-700 text-center">
          <div className="text-green-400 mb-4">
            <svg className="w-16 h-16 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-2xl font-bold mb-2">🎉 No anomalies detected</p>
            <p className="text-slate-400">Everything looks clean for this website!</p>
          </div>
        </div>
      ) : (
        <>
          {/* Statistic Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            <StatCard
              title="Suspicious IPs (ML)"
              value={suspiciousIPs.length}
              color="text-yellow-400"
              icon={
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              }
            />
            <StatCard
              title="Blocked (ML Auto)"
              value={blockedCount}
              color="text-red-400"
              icon={
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                </svg>
              }
            />
            <StatCard
              title="Last Analysis"
              value={getTimeAgo(lastAnalysisTime)}
              color="text-blue-400"
              icon={
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              }
            />
          </div>

          {/* Suspicious IPs Table */}
          <div className="bg-slate-800 rounded-lg shadow-lg border border-slate-700 overflow-hidden">
            <div className="p-4 md:p-6 border-b border-slate-700">
              <h2 className="text-lg md:text-xl font-bold text-white">Suspicious IPs Detected by ML</h2>
              {selectedWebsiteData && (
                <p className="text-sm text-slate-400 mt-1">
                  Website: <span className="font-semibold text-slate-300">{selectedWebsiteData.name}</span>
                </p>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-700/50">
                  <tr>
                    <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">IP Address</th>
                    <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">Status</th>
                    <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">Detection Type</th>
                    <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider hidden md:table-cell">Blocked At</th>
                    <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700">
                  {suspiciousIPs.map((suspicious, index) => (
                    <tr key={index} className="hover:bg-slate-700/30 transition-colors">
                      <td className="px-3 md:px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-slate-300 font-mono font-semibold">{suspicious.ip}</span>
                      </td>
                      <td className="px-3 md:px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 md:px-3 py-1 text-xs font-semibold rounded-full ${
                          suspicious.isBlocked
                            ? 'bg-red-500/20 text-red-400'
                            : 'bg-yellow-500/20 text-yellow-400'
                        }`}>
                          {suspicious.isBlocked ? 'Blocked' : 'Suspicious'}
                        </span>
                      </td>
                      <td className="px-3 md:px-6 py-4">
                        <span className="text-xs text-slate-400">{suspicious.detectionType || 'ML anomaly detection'}</span>
                      </td>
                      <td className="px-3 md:px-6 py-4 whitespace-nowrap text-xs text-slate-300 hidden md:table-cell">
                        {suspicious.blockedAt ? formatDate(suspicious.blockedAt) : 'N/A'}
                      </td>
                      <td className="px-3 md:px-6 py-4 whitespace-nowrap">
                        {suspicious.isBlocked ? (
                          <button
                            onClick={() => handleUnblock(suspicious.ip)}
                            disabled={actionLoading[suspicious.ip]}
                            className={`px-3 md:px-4 py-2 rounded-lg text-xs md:text-sm font-medium transition-colors ${
                              actionLoading[suspicious.ip]
                                ? 'bg-slate-600 text-slate-400 cursor-not-allowed'
                                : 'bg-green-600 hover:bg-green-700 text-white'
                            }`}
                          >
                            {actionLoading[suspicious.ip] ? 'Unblocking...' : 'Unblock'}
                          </button>
                        ) : (
                          <button
                            onClick={() => handleBlock(suspicious.ip)}
                            disabled={actionLoading[suspicious.ip]}
                            className={`px-3 md:px-4 py-2 rounded-lg text-xs md:text-sm font-medium transition-colors ${
                              actionLoading[suspicious.ip]
                                ? 'bg-slate-600 text-slate-400 cursor-not-allowed'
                                : 'bg-red-600 hover:bg-red-700 text-white'
                            }`}
                          >
                            {actionLoading[suspicious.ip] ? 'Blocking...' : 'Block'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="p-4 border-t border-slate-700">
              <span className="text-sm text-slate-400">Total suspicious IPs: {suspiciousIPs.length}</span>
            </div>
          </div>

          {/* Traffic Chart */}
          {chartData.length > 0 && (
            <div className="bg-slate-800 rounded-lg shadow-lg p-4 md:p-6 border border-slate-700">
              <h2 className="text-lg md:text-xl font-bold text-white mb-4">Traffic Pattern (Last Hour)</h2>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                  <XAxis dataKey="time" stroke="#94a3b8" />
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
                  <Line 
                    type="monotone" 
                    dataKey="requests" 
                    stroke="#f59e0b" 
                    strokeWidth={2}
                    dot={{ fill: '#f59e0b', r: 4 }}
                    name="Requests"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AIThreats;

