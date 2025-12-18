import { useLocation, useNavigate } from 'react-router-dom';
import { logout } from '../utils/api';

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  
  const getPageTitle = () => {
    if (location.pathname === '/dashboard') return 'Dashboard';
    if (location.pathname === '/ai-threats') return 'AI Threats';
    if (location.pathname === '/blocked-ips') return 'Blocked IPs';
    if (location.pathname === '/integration') return 'Integration Guide';
    if (location.pathname === '/websites') return 'Websites';
    return 'Dashboard';
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getUserInfo = () => {
    try {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        return JSON.parse(userStr);
      }
    } catch (error) {
      console.error('Error parsing user info:', error);
    }
    return null;
  };

  const user = getUserInfo();

  return (
    <nav className="bg-slate-800 border-b border-slate-700 px-4 md:px-6 py-3 md:py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h2 className="text-base md:text-lg font-semibold text-white">{getPageTitle()}</h2>
        </div>
        <div className="flex items-center space-x-4">
          {user && (
            <div className="hidden md:flex items-center space-x-3 px-3 py-1.5 bg-slate-700 rounded-lg">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-xs text-slate-300">{user.name || user.email}</span>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs md:text-sm font-medium rounded-lg transition-colors"
          >
            Logout
          </button>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-xs md:text-sm text-slate-300 hidden md:inline">System Online</span>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

