// Header.tsx - Professional header with responsive design and user menu
import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../contexts/ThemeContext';
import { useResponsive } from '../../hooks/useResponsive';
import MobileNavigation from './MobileNavigation';
import {
  LogOut,
  User,
  Settings,
  Bell,
  Search,
  Menu,
  X,
  Moon,
  Sun,
  Monitor,
  ChevronDown,
  Shield,
  HelpCircle,
  Activity,
} from 'lucide-react';

interface HeaderProps {
  currentView?: string;
  setCurrentView?: (view: string) => void;
}

const Header: React.FC<HeaderProps> = ({ currentView, setCurrentView }) => {
  const { user, profile, signOut } = useAuth();
  const { theme, actualTheme, toggleTheme } = useTheme();
  const { isMobile, isTablet } = useResponsive();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);

  // Get real notifications (you can replace this with actual data later)
  const notifications = [
    { id: 1, text: 'New appointment request', time: '5 min ago', unread: true, action: 'appointments' },
    { id: 2, text: 'Lab results available', time: '1 hour ago', unread: true, action: 'lab-reports' },
    { id: 3, text: 'Prescription refill reminder', time: '2 hours ago', unread: false, action: 'prescriptions' },
  ];

  const unreadCount = notifications.filter((n) => n.unread).length;

  const handleNotificationClick = (notification: any) => {
    // Navigate to relevant section based on notification type
    if (setCurrentView && notification.action) {
      setCurrentView(notification.action);
      setShowNotifications(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    setIsLoading(true);
    try {
      await signOut();
      // signOut now sets loading false immediately, so we're good
      setIsLoading(false);
    } catch (error) {
      console.error('Logout error:', error);
      setIsLoading(false);
    }
  };

  const getThemeIcon = () => {
    switch (theme) {
      case 'light': return Sun;
      case 'dark': return Moon;
      case 'system': return Monitor;
      default: return Sun;
    }
  };

  const getThemeLabel = () => {
    switch (theme) {
      case 'light': return 'Light mode';
      case 'dark': return 'Dark mode';
      case 'system': return 'System theme';
      default: return 'Theme';
    }
  };

  return (
    <>
      <header className={`shadow-sm border-b sticky top-0 z-40 ${
        actualTheme === 'dark' 
          ? 'bg-gray-800 border-gray-700' 
          : 'bg-white border-gray-200'
      }`}>
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Left Section - Brand & Search */}
            <div className="flex items-center space-x-4">
              {/* Brand Logo */}
              <div className="flex items-center space-x-3">
                <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl">
                  <span className="text-white font-bold text-lg">M+</span>
                </div>
                <div className="hidden sm:block">
                  <h1 className={`text-xl font-bold ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    MedHub+
                  </h1>
                  <p className={`text-xs -mt-1 ${
                    actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                  }`}>आरोग्यम् धनसंपदा</p>
                </div>
              </div>

              {/* Mobile Menu Toggle */}
              {isMobile && (
                <button
                  className={`p-2 rounded-lg transition-colors ${
                    actualTheme === 'dark' 
                      ? 'hover:bg-gray-700 text-gray-300' 
                      : 'hover:bg-gray-100 text-gray-700'
                  }`}
                  onClick={() => setShowMobileMenu(!showMobileMenu)}
                >
                  <Menu className="w-5 h-5" />
                </button>
              )}

              {/* Search Bar - Responsive */}
              <div className={`relative ${isMobile ? 'hidden' : 'block'}`}>
                <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${
                  actualTheme === 'dark' ? 'text-gray-500' : 'text-gray-400'
                }`} />
                <input
                  type="text"
                  placeholder={isMobile ? "Search..." : "Search patients, appointments..."}
                  className={`pl-10 pr-4 py-2 ${
                    isTablet ? 'w-48' : 'w-64 lg:w-96'
                  } border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                    actualTheme === 'dark'
                      ? 'border-gray-600 bg-gray-700 text-white placeholder-gray-400'
                      : 'border-gray-300 bg-white text-gray-900 placeholder-gray-500'
                  }`}
                />
              </div>
            </div>

            {/* Right Section - Actions */}
            <div className={`flex items-center ${isMobile ? 'space-x-2' : 'space-x-4'}`}>
              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className={`p-2 rounded-lg transition-colors ${
                  actualTheme === 'dark' 
                    ? 'hover:bg-gray-700 text-gray-300' 
                    : 'hover:bg-gray-100 text-gray-700'
                }`}
                title={getThemeLabel()}
              >
                {React.createElement(getThemeIcon(), { className: "w-5 h-5" })}
              </button>

              {/* Notifications */}
              <div className="relative" ref={notificationRef}>
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className={`relative p-2 rounded-lg transition-colors ${
                    actualTheme === 'dark'
                      ? 'hover:bg-gray-700 text-gray-300'
                      : 'hover:bg-gray-100 text-gray-700'
                  }`}
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full"></span>
                  )}
                </button>

                {/* Notifications Dropdown */}
                {showNotifications && (
                  <div className={`absolute right-0 mt-2 w-80 rounded-xl shadow-lg border animate-fade-in ${
                    actualTheme === 'dark'
                      ? 'bg-gray-800 border-gray-700'
                      : 'bg-white border-gray-200'
                  }`}>
                    <div className={`p-4 border-b ${
                      actualTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'
                    }`}>
                      <h3 className={`font-semibold ${
                        actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>Notifications</h3>
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                      {notifications.map((notification) => (
                        <div
                          key={notification.id}
                          onClick={() => handleNotificationClick(notification)}
                          className={`p-4 transition-colors cursor-pointer ${
                            actualTheme === 'dark'
                              ? `hover:bg-gray-700 ${notification.unread ? 'bg-blue-900/30' : ''}`
                              : `hover:bg-gray-50 ${notification.unread ? 'bg-blue-50/50' : ''}`
                          }`}
                        >
                          <div className="flex justify-between items-start">
                            <p className={`text-sm ${
                              actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-800'
                            }`}>{notification.text}</p>
                            {notification.unread && (
                              <span className="w-2 h-2 bg-blue-500 rounded-full mt-1.5"></span>
                            )}
                          </div>
                          <p className={`text-xs mt-1 ${
                            actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                          }`}>{notification.time}</p>
                        </div>
                      ))}
                    </div>
                    <div className={`p-3 border-t ${
                      actualTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'
                    }`}>
                      <button 
                        onClick={() => {
                          setCurrentView?.('notification-center');
                          setShowNotifications(false);
                        }}
                        className={`text-sm font-medium w-full text-center ${
                          actualTheme === 'dark'
                            ? 'text-blue-400 hover:text-blue-300'
                            : 'text-blue-600 hover:text-blue-700'
                        }`}
                      >
                        View all notifications
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* User Menu */}
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className={`flex items-center space-x-3 p-2 rounded-lg transition-colors ${
                    actualTheme === 'dark'
                      ? 'hover:bg-gray-700'
                      : 'hover:bg-gray-100'
                  }`}
                >
                  <div className={`${isMobile ? 'w-7 h-7 text-xs' : 'w-8 h-8 text-sm'} bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold`}>
                    {profile?.first_name?.charAt(0)}
                    {profile?.last_name?.charAt(0)}
                  </div>
                  {!isMobile && (
                    <div className="text-left">
                      <p className={`text-sm font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                        {profile?.first_name} {profile?.last_name}
                      </p>
                      <p className={`text-xs capitalize ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                        {profile?.role?.replace('_', ' ')}
                      </p>
                    </div>
                  )}
                  {!isMobile && <ChevronDown className={`w-4 h-4 ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`} />}
                </button>

                {/* User Dropdown */}
                {showUserMenu && !isMobile && (
                  <div className={`absolute right-0 mt-2 w-56 rounded-xl shadow-lg border animate-fade-in ${
                    actualTheme === 'dark' 
                      ? 'bg-gray-800 border-gray-700' 
                      : 'bg-white border-gray-200'
                  }`}>
                    <div className={`p-4 border-b ${
                      actualTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'
                    }`}>
                      <p className={`text-sm font-medium ${
                        actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>
                        {profile?.first_name} {profile?.last_name}
                      </p>
                      <p className={`text-xs mt-1 ${
                        actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                      }`}>{user?.email}</p>
                      <div className="flex items-center mt-2">
                        <Shield className="w-3 h-3 text-green-500 mr-1" />
                        <span className="text-xs text-green-600 capitalize">
                          {profile?.role?.replace('_', ' ')}
                        </span>
                      </div>
                    </div>

                    <div className="py-2">
                      <button 
                        onClick={() => {
                          setCurrentView?.('profile-settings');
                          setShowUserMenu(false);
                        }}
                        className={`w-full px-4 py-2 text-left text-sm transition-colors flex items-center ${
                          actualTheme === 'dark'
                            ? 'text-gray-300 hover:bg-gray-700'
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        <User className="w-4 h-4 mr-3" />
                        My Profile
                      </button>
                      <button 
                        onClick={() => {
                          setCurrentView?.('profile-settings');
                          setShowUserMenu(false);
                        }}
                        className={`w-full px-4 py-2 text-left text-sm transition-colors flex items-center ${
                          actualTheme === 'dark'
                            ? 'text-gray-300 hover:bg-gray-700'
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        <Settings className="w-4 h-4 mr-3" />
                        Settings
                      </button>
                      <button 
                        onClick={() => {
                          setCurrentView?.('help-support');
                          setShowUserMenu(false);
                        }}
                        className={`w-full px-4 py-2 text-left text-sm transition-colors flex items-center ${
                          actualTheme === 'dark'
                            ? 'text-gray-300 hover:bg-gray-700'
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        <HelpCircle className="w-4 h-4 mr-3" />
                        Help & Support
                      </button>
                    </div>

                    <div className={`border-t py-2 ${
                      actualTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'
                    }`}>
                      <button
                        onClick={handleSignOut}
                        disabled={isLoading}
                        className={`w-full px-4 py-2 text-left text-sm text-red-600 transition-colors flex items-center disabled:opacity-50 ${
                          actualTheme === 'dark'
                            ? 'hover:bg-red-900/20'
                            : 'hover:bg-red-50'
                        }`}
                      >
                        <LogOut className="w-4 h-4 mr-3" />
                        {isLoading ? 'Signing out...' : 'Sign Out'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Search Bar */}
        {isMobile && (
          <div className="px-4 pb-3">
            <div className="relative">
              <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${
                actualTheme === 'dark' ? 'text-gray-500' : 'text-gray-400'
              }`} />
              <input
                type="text"
                placeholder="Search..."
                className={`pl-10 pr-4 py-2 w-full border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  actualTheme === 'dark'
                    ? 'border-gray-600 bg-gray-700 text-white placeholder-gray-400'
                    : 'border-gray-300 bg-white text-gray-900 placeholder-gray-500'
                }`}
              />
            </div>
          </div>
        )}
      </header>

      {/* Mobile Navigation */}
      <MobileNavigation
        isOpen={showMobileMenu}
        onClose={() => setShowMobileMenu(false)}
        currentView={currentView || 'dashboard'}
        setCurrentView={setCurrentView || (() => {})}
      />

      <style>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fade-in {
          animation: fade-in 0.2s ease-out;
        }
      `}</style>
    </>
  );
};

export default Header;
