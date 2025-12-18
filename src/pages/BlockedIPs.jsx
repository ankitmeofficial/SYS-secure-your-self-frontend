import { useState, useEffect } from 'react';
import { getBlockedIPs, unblockIP } from '../utils/api';

const BlockedIPs = () => {
  const [blockedIPs, setBlockedIPs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unblocking, setUnblocking] = useState({});

  useEffect(() => {
    fetchBlockedIPs();
    const interval = setInterval(fetchBlockedIPs, 5000); // Refresh every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchBlockedIPs = async () => {
    try {
      setLoading(true);
      const response = await getBlockedIPs();
      if (response.success) {
        setBlockedIPs(response.blockedIPs || []);
      }
    } catch (error) {
      console.error('Error fetching blocked IPs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUnblock = async (ip) => {
    try {
      setUnblocking(prev => ({ ...prev, [ip]: true }));
      const response = await unblockIP(ip);
      if (response.success) {
        // Refresh the list
        await fetchBlockedIPs();
      }
    } catch (error) {
      console.error('Error unblocking IP:', error);
      alert('Failed to unblock IP. Please try again.');
    } finally {
      setUnblocking(prev => ({ ...prev, [ip]: false }));
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="bg-slate-800 rounded-lg shadow-lg p-4 md:p-6 border border-slate-700">
        <h1 className="text-xl md:text-2xl font-bold text-white mb-2">Blocked IP Addresses</h1>
        <p className="text-sm md:text-base text-slate-400">Manage IP addresses that have been blocked due to suspicious activity</p>
      </div>

      <div className="bg-slate-800 rounded-lg shadow-lg border border-slate-700 overflow-hidden">
        {loading ? (
          <div className="p-6 text-center text-slate-400">Loading blocked IPs...</div>
        ) : blockedIPs.length === 0 ? (
          <div className="p-6 text-center">
            <div className="text-slate-400 mb-4">No blocked IPs found</div>
            <p className="text-sm text-slate-500">IPs will appear here when they are automatically blocked due to DDoS detection</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-700/50">
                  <tr>
                    <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">IP Address</th>
                    <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">Reason</th>
                    <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider hidden md:table-cell">Blocked At</th>
                    <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700">
                  {blockedIPs.map((blocked, index) => (
                    <tr key={index} className="hover:bg-slate-700/30 transition-colors">
                      <td className="px-3 md:px-6 py-4 whitespace-nowrap">
                        <span className="text-xs md:text-sm text-slate-300 font-mono font-semibold">{blocked.ip}</span>
                      </td>
                      <td className="px-3 md:px-6 py-4">
                        <span className="px-2 md:px-3 py-1 text-xs font-semibold rounded-full bg-red-500/20 text-red-400">
                          {blocked.reason}
                        </span>
                      </td>
                      <td className="px-3 md:px-6 py-4 whitespace-nowrap text-xs md:text-sm text-slate-300 hidden md:table-cell">
                        {formatDate(blocked.blockedAt || blocked.createdAt)}
                      </td>
                      <td className="px-3 md:px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => handleUnblock(blocked.ip)}
                          disabled={unblocking[blocked.ip]}
                          className={`px-3 md:px-4 py-2 rounded-lg text-xs md:text-sm font-medium transition-colors ${
                            unblocking[blocked.ip]
                              ? 'bg-slate-600 text-slate-400 cursor-not-allowed'
                              : 'bg-green-600 hover:bg-green-700 text-white'
                          }`}
                        >
                          {unblocking[blocked.ip] ? 'Unblocking...' : 'Unblock'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="p-4 border-t border-slate-700">
              <span className="text-sm text-slate-400">Total blocked IPs: {blockedIPs.length}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default BlockedIPs;

