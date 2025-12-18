import { useState, useEffect } from 'react';
import { getMyWebsites, createWebsite, deleteWebsite } from '../utils/api';

const Websites = () => {
  const [websites, setWebsites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    mode: 'live'
  });
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    fetchWebsites();
  }, []);

  const fetchWebsites = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getMyWebsites();
      if (response.success) {
        setWebsites(response.websites || []);
      }
    } catch (error) {
      console.error('Error fetching websites:', error);
      setError('Failed to load websites. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.url.trim()) {
      setError('Name and URL are required');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      
      const response = await createWebsite({
        name: formData.name.trim(),
        url: formData.url.trim(),
        mode: formData.mode
      });

      if (response.success) {
        // Reset form
        setFormData({
          name: '',
          url: '',
          mode: 'live'
        });
        setShowAddForm(false);
        // Refresh list
        await fetchWebsites();
      }
    } catch (error) {
      console.error('Error creating website:', error);
      setError(error.response?.data?.message || 'Failed to create website. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this website? This will also delete all associated logs and blocked IPs.')) {
      return;
    }

    try {
      setDeletingId(id);
      setError(null);
      
      const response = await deleteWebsite(id);
      
      if (response.success) {
        // Refresh list
        await fetchWebsites();
      }
    } catch (error) {
      console.error('Error deleting website:', error);
      setError(error.response?.data?.message || 'Failed to delete website. Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      alert('Copied to clipboard!');
    }).catch(err => {
      console.error('Failed to copy:', err);
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-800 rounded-lg shadow-lg p-4 md:p-6 border border-slate-700">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">Manage Websites</h1>
            <p className="text-slate-400 text-sm md:text-base">Add and manage your monitored websites</p>
          </div>
          <button
            onClick={() => {
              setShowAddForm(!showAddForm);
              setError(null);
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            {showAddForm ? 'Cancel' : 'Add Website'}
          </button>
        </div>
      </div>

      {/* Error Message */}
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

      {/* Add Website Form */}
      {showAddForm && (
        <div className="bg-slate-800 rounded-lg shadow-lg p-4 md:p-6 border border-slate-700">
          <h2 className="text-lg md:text-xl font-bold text-white mb-4">Add New Website</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Website Name *
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="e.g., My Production Site"
                required
                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Website URL *
              </label>
              <input
                type="url"
                name="url"
                value={formData.url}
                onChange={handleInputChange}
                placeholder="https://example.com"
                required
                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Mode *
              </label>
              <select
                name="mode"
                value={formData.mode}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="live">Live (Production)</option>
                <option value="localhost">Localhost (Development)</option>
              </select>
            </div>
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={submitting}
                className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                  submitting
                    ? 'bg-slate-600 text-slate-400 cursor-not-allowed'
                    : 'bg-green-600 hover:bg-green-700 text-white'
                }`}
              >
                {submitting ? 'Creating...' : 'Create Website'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setFormData({ name: '', url: '', mode: 'live' });
                  setError(null);
                }}
                className="px-6 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Websites List */}
      {loading ? (
        <div className="bg-slate-800 rounded-lg shadow-lg p-8 border border-slate-700 text-center">
          <div className="text-slate-400">Loading websites...</div>
        </div>
      ) : websites.length === 0 ? (
        <div className="bg-slate-800 rounded-lg shadow-lg p-8 border border-slate-700 text-center">
          <div className="text-slate-400 mb-4">
            <svg className="w-16 h-16 mx-auto mb-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
            </svg>
            <p className="text-lg mb-2">No websites yet</p>
            <p className="text-sm">Click "Add Website" to get started</p>
          </div>
        </div>
      ) : (
        <div className="bg-slate-800 rounded-lg shadow-lg border border-slate-700 overflow-hidden">
          <div className="p-4 md:p-6 border-b border-slate-700">
            <h2 className="text-lg md:text-xl font-bold text-white">Your Websites</h2>
            <p className="text-sm text-slate-400 mt-1">Total: {websites.length} website{websites.length !== 1 ? 's' : ''}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-700/50">
                <tr>
                  <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">Name</th>
                  <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider hidden md:table-cell">URL</th>
                  <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">Mode</th>
                  <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider hidden lg:table-cell">Website Key</th>
                  <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider hidden lg:table-cell">Created</th>
                  <th className="px-3 md:px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {websites.map((website) => (
                  <tr key={website.id} className="hover:bg-slate-700/30 transition-colors">
                    <td className="px-3 md:px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-semibold text-white">{website.name}</div>
                      <div className="text-xs text-slate-400 md:hidden mt-1">{website.url}</div>
                    </td>
                    <td className="px-3 md:px-6 py-4 whitespace-nowrap text-sm text-slate-300 hidden md:table-cell">
                      <a 
                        href={website.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:text-blue-300 hover:underline"
                      >
                        {website.url}
                      </a>
                    </td>
                    <td className="px-3 md:px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                        website.mode === 'live'
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-yellow-500/20 text-yellow-400'
                      }`}>
                        {website.mode === 'live' ? 'Live' : 'Localhost'}
                      </span>
                    </td>
                    <td className="px-3 md:px-6 py-4 whitespace-nowrap hidden lg:table-cell">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-slate-300 bg-slate-700 px-2 py-1 rounded">
                          {website.websiteKey}
                        </span>
                        <button
                          onClick={() => copyToClipboard(website.websiteKey)}
                          className="text-blue-400 hover:text-blue-300"
                          title="Copy to clipboard"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                        </button>
                      </div>
                    </td>
                    <td className="px-3 md:px-6 py-4 whitespace-nowrap text-xs text-slate-400 hidden lg:table-cell">
                      {formatDate(website.createdAt)}
                    </td>
                    <td className="px-3 md:px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() => handleDelete(website.id)}
                        disabled={deletingId === website.id}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          deletingId === website.id
                            ? 'bg-slate-600 text-slate-400 cursor-not-allowed'
                            : 'bg-red-600 hover:bg-red-700 text-white'
                        }`}
                      >
                        {deletingId === website.id ? 'Deleting...' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {websites.length > 0 && (
            <div className="p-4 border-t border-slate-700">
              <p className="text-xs text-slate-400">
                💡 Tip: Use the website key in your integration code to track traffic for each website.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Websites;

