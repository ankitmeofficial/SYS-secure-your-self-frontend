import axios from 'axios';

// Prefer explicit env; otherwise use current origin in production, localhost in dev
const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (typeof window !== 'undefined' && window.location.origin !== 'http://localhost:5173'
    ? `${window.location.origin}/api`
    : 'http://localhost:5000/api');

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to check for blocked IP status
api.interceptors.response.use(
  (response) => {
    // Check if IP is blocked from response headers
    if (response.headers['x-ip-blocked'] === 'true') {
      response.data._ipBlocked = true;
      response.data._blockReason = response.headers['x-block-reason'] || 'Unknown reason';
    }
    return response;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Request logs API
export const getRecentLogs = async (limit = 50) => {
  try {
    const response = await api.get(`/logs/recent?limit=${limit}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching recent logs:', error);
    throw error;
  }
};

// Blocked IPs API
export const getBlockedIPs = async () => {
  try {
    const response = await api.get('/ips/blocked');
    return response.data;
  } catch (error) {
    console.error('Error fetching blocked IPs:', error);
    throw error;
  }
};

export const unblockIP = async (ip) => {
  try {
    const response = await api.post('/ips/unblock', { ip });
    return response.data;
  } catch (error) {
    console.error('Error unblocking IP:', error);
    throw error;
  }
};

// Health check API
export const checkHealth = async () => {
  try {
    const response = await api.get('/health');
    return response.data;
  } catch (error) {
    console.error('Error checking health:', error);
    throw error;
  }
};

// Analytics API (legacy - use getAnalyticsSummary with websiteId instead)
// Kept for backward compatibility
export const getAnalyticsSummaryLegacy = async () => {
  try {
    const response = await api.get('/analytics/summary');
    return response.data;
  } catch (error) {
    console.error('Error fetching analytics summary:', error);
    throw error;
  }
};

export const getAnalyticsByIP = async (ip) => {
  try {
    const response = await api.get(`/analytics/by-ip?ip=${encodeURIComponent(ip)}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching IP analytics:', error);
    throw error;
  }
};

// Authentication API
export const register = async (name, email, password) => {
  try {
    const response = await api.post('/auth/register', { name, email, password });
    return response.data;
  } catch (error) {
    console.error('Error registering:', error);
    throw error;
  }
};

export const login = async (email, password) => {
  try {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  } catch (error) {
    console.error('Error logging in:', error);
    throw error;
  }
};

export const getCurrentUser = async () => {
  try {
    const response = await api.get('/auth/me');
    return response.data;
  } catch (error) {
    console.error('Error fetching current user:', error);
    throw error;
  }
};

export const logout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

// Website API
export const getWebsites = async () => {
  try {
    const response = await api.get('/websites/my');
    return response.data;
  } catch (error) {
    console.error('Error fetching websites:', error);
    throw error;
  }
};

// Alias for consistency
export const getMyWebsites = getWebsites;

// Create a new website
export const createWebsite = async (data) => {
  try {
    const response = await api.post('/websites/create', data);
    return response.data;
  } catch (error) {
    console.error('Error creating website:', error);
    throw error;
  }
};

// Delete a website
export const deleteWebsite = async (id) => {
  try {
    const response = await api.delete(`/websites/${id}`);
    return response.data;
  } catch (error) {
    console.error('Error deleting website:', error);
    throw error;
  }
};

// Test integration status for a website
export const testIntegration = async (websiteId) => {
  try {
    const response = await api.get(`/websites/test/${websiteId}`);
    return response.data;
  } catch (error) {
    console.error('Error testing integration:', error);
    throw error;
  }
};

// Update DDoS threshold settings for a website
export const updateDDoSThreshold = async (websiteId, ddosThreshold, ddosWindowSeconds) => {
  try {
    const response = await api.put(`/websites/${websiteId}/ddos-threshold`, {
      ddosThreshold,
      ddosWindowSeconds
    });
    return response.data;
  } catch (error) {
    console.error('Error updating DDoS threshold:', error);
    throw error;
  }
};

// ML Anomalies API
export const getSuspiciousIPs = async (websiteId) => {
  try {
    const response = await api.get(`/analytics/anomalies?websiteId=${websiteId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching suspicious IPs:', error);
    throw error;
  }
};

// Blocked IPs API (with websiteId filter)
export const getBlockedIPsByWebsite = async (websiteId) => {
  try {
    const response = await api.get(`/ips/blocked?websiteId=${websiteId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching blocked IPs:', error);
    throw error;
  }
};

// Block IP API
export const blockIP = async (websiteId, ip, reason = 'Manual block') => {
  try {
    const response = await api.post('/ips/block', { websiteId, ip, reason });
    return response.data;
  } catch (error) {
    console.error('Error blocking IP:', error);
    throw error;
  }
};

// Unblock IP API (with websiteId)
export const unblockIPByWebsite = async (websiteId, ip) => {
  try {
    const response = await api.post('/ips/unblock', { websiteId, ip });
    return response.data;
  } catch (error) {
    console.error('Error unblocking IP:', error);
    throw error;
  }
};

// Analytics Summary API (with websiteId filter)
export const getAnalyticsSummaryByWebsite = async (websiteId) => {
  try {
    const response = await api.get(`/analytics/summary?websiteId=${websiteId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching analytics summary:', error);
    throw error;
  }
};

// Analytics API - Per Website (Authenticated)
export const getAnalyticsSummary = async (websiteId) => {
  try {
    const response = await api.get(`/analytics/summary?websiteId=${websiteId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching analytics summary:', error);
    throw error;
  }
};

export const getRecentLogsByWebsite = async (websiteId, limit = 50) => {
  try {
    const response = await api.get(`/analytics/recent-logs?websiteId=${websiteId}&limit=${limit}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching recent logs:', error);
    throw error;
  }
};

export const getTopIPsByWebsite = async (websiteId, limit = 5) => {
  try {
    const response = await api.get(`/analytics/top-ips?websiteId=${websiteId}&limit=${limit}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching top IPs:', error);
    throw error;
  }
};

export const getTopRoutesByWebsite = async (websiteId, limit = 5) => {
  try {
    const response = await api.get(`/analytics/top-routes?websiteId=${websiteId}&limit=${limit}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching top routes:', error);
    throw error;
  }
};

export default api;

