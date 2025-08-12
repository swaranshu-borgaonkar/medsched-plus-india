import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { getAccessibleNavItems, createRBAC } from '../../lib/rbac';
import { validateAllRoles, testRoleNavigation } from '../../lib/role-validator';
import {
  BarChart3,
  Calendar,
  Users,
  Building2,
  Pill,
  Landmark,
  UserCheck,
  FileSignature,
  ArrowRightLeft,
  Video,
  Brain,
  TrendingUp,
  ChevronRight,
  Home,
  Activity,
  Star,
  HelpCircle,
  FileText,
  MessageCircle,
  Bug,
  Stethoscope,
  ClipboardList,
  FlaskConical as Flask,
  ShieldCheck,
  Syringe,
  Clock,
  Wrench,
  NotebookPen,
  Briefcase,
  CreditCard,
  Bell,
  Users as UsersIcon,
  Settings,
} from 'lucide-react';

// Icon mapping for professional medical icons
const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  dashboard: Home,
  appointments: Calendar,
  patients: Users,
  hospitals: Building2,
  pharmacy: Pill,
  government: Landmark,
  representatives: UserCheck,
  signatures: FileSignature,
  referrals: ArrowRightLeft,
  telemedicine: Video,
  'ai-assistant': Brain,
  analytics: TrendingUp,
  doctors: Stethoscope,
  prescriptions: Pill,
  'medical-records': FileText,
  'consultation-notes': NotebookPen,
  'lab-reports': Flask,
  insurance: Briefcase,
  payments: CreditCard,
  'treatment-plans': ClipboardList,
  family: UsersIcon,
  equipment: Wrench,
  staff: UsersIcon,
  compliance: ShieldCheck,
  vaccination: Syringe,
  waitlist: Clock,
  notifications: Bell,
  settings: Settings,
  help: HelpCircle,
};

interface NavigationProps {
  currentView: string;
  setCurrentView: (view: string) => void;
}

const Navigation: React.FC<NavigationProps> = ({ currentView, setCurrentView }) => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const [isCollapsed, setIsCollapsed] = useState(false);
  
  // Validate all roles on mount (development only)
  useEffect(() => {
    if (import.meta.env.MODE === 'development') {
      validateAllRoles();
      if (profile?.role) {
        testRoleNavigation(profile.role);
      }
    }
  }, [profile?.role]);
  
  // Get RBAC instance for this user
  const rbac = createRBAC(profile);
  
  // Get filtered navigation items based on user role and permissions
  const availableItems = getAccessibleNavItems(profile);

  const getIconComponent = (iconKey: string) => {
    const IconComponent = iconMap[iconKey] || BarChart3;
    return IconComponent;
  };

  return (
    <>
      {/* Desktop Navigation */}
      <nav
        className={`hidden md:block shadow-lg border-r min-h-screen transition-all duration-300 ${
          isCollapsed ? 'w-20' : 'w-72'
        } ${
          actualTheme === 'dark' 
            ? 'bg-gray-800 border-gray-700' 
            : 'bg-white border-gray-100'
        }`}
      >
        <div className="p-6">
          {/* Collapse Toggle */}
          <div className="flex justify-end mb-6">
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className={`p-2 rounded-lg transition-colors ${
                actualTheme === 'dark'
                  ? 'text-gray-400 hover:text-blue-400 hover:bg-gray-700'
                  : 'text-gray-500 hover:text-blue-600 hover:bg-blue-50'
              }`}
            >
              <ChevronRight
                className={`w-5 h-5 transition-transform ${
                  isCollapsed ? 'rotate-0' : 'rotate-180'
                }`}
              />
            </button>
          </div>

          {!isCollapsed && (
            <h2 className={`text-xl font-bold mb-6 flex items-center ${
              actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              <Activity className="w-6 h-6 mr-3 text-blue-600" />
              Navigation
            </h2>
          )}

          {/* User Profile Summary */}
          {profile && (
            <div
              className={`mb-8 p-4 rounded-2xl border ${
                actualTheme === 'dark'
                  ? 'bg-gradient-to-r from-gray-700 to-gray-600 border-gray-600'
                  : 'bg-gradient-to-r from-blue-50 to-purple-50 border-blue-100'
              } ${isCollapsed ? 'px-2' : ''}`}
            >
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-blue-500 rounded-xl flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                  {profile.first_name?.charAt(0)}
                  {profile.last_name?.charAt(0)}
                </div>
                {!isCollapsed && (
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold truncate ${
                      actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>
                      {profile.first_name} {profile.last_name}
                    </p>
                    <p className="text-xs text-blue-600 font-medium">
                      {rbac.getRoleDisplayInfo().name}
                    </p>
                    <div className="flex items-center mt-1">
                      <div className="w-2 h-2 bg-blue-500 rounded-full mr-1"></div>
                      <span className={`text-xs ${
                        actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                      }`}>
                        {availableItems.length} modules available
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Navigation Items */}
          <div className="space-y-2">
            {availableItems.map((item) => {
              const IconComponent = getIconComponent(item.id);
              const isActive = currentView === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentView(item.id)}
                  className={`w-full flex items-center px-4 py-3 text-left rounded-xl transition-all duration-200 group ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg'
                      : actualTheme === 'dark'
                      ? 'text-gray-300 hover:bg-gray-700 hover:text-blue-400'
                      : 'text-gray-700 hover:bg-blue-50 hover:text-blue-600'
                  } ${isCollapsed ? 'justify-center px-2' : ''}`}
                  title={isCollapsed ? item.label : ''}
                >
                  <IconComponent className={`w-5 h-5 ${isCollapsed ? '' : 'mr-3'} flex-shrink-0`} />
                  {!isCollapsed && (
                    <>
                      <span className="font-medium flex-1">{item.label}</span>
                      {isActive && <div className="w-2 h-2 bg-white rounded-full opacity-75"></div>}
                    </>
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick Stats Section */}
          {!isCollapsed && (
            <div className={`mt-8 p-4 rounded-2xl border ${
              actualTheme === 'dark'
                ? 'bg-gradient-to-br from-gray-700 to-gray-600 border-gray-600'
                : 'bg-gradient-to-br from-purple-50 to-blue-50 border-purple-100'
            }`}>
              <h3 className={`text-sm font-bold mb-3 flex items-center ${
                actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                <Star className="w-4 h-4 mr-2 text-purple-600" />
                Quick Stats
              </h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className={actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>Platform Version:</span>
                  <span className="font-semibold text-purple-600">v2.0</span>
                </div>
                <div className="flex justify-between">
                  <span className={actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>Status:</span>
                  <span className="font-semibold text-green-600 flex items-center">
                    <Activity className="w-3 h-3 mr-1 animate-pulse" />
                    Online
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className={actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>Role Access:</span>
                  <span className="font-semibold text-blue-600">
                    {availableItems.length} modules
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Help & Support */}
          {!isCollapsed && (
            <div className={`mt-6 p-4 rounded-2xl ${
              actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
            }`}>
              <h3 className={`text-sm font-bold mb-3 flex items-center ${
                actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                <HelpCircle className={`w-4 h-4 mr-2 ${
                  actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`} />
                Need Help?
              </h3>
              <div className="space-y-2">
                <button className={`w-full text-left text-xs transition-colors flex items-center py-1 ${
                  actualTheme === 'dark' 
                    ? 'text-gray-300 hover:text-blue-400' 
                    : 'text-gray-600 hover:text-blue-600'
                }`}>
                  <FileText className="w-3 h-3 mr-2" />
                  Documentation
                </button>
                <button className={`w-full text-left text-xs transition-colors flex items-center py-1 ${
                  actualTheme === 'dark' 
                    ? 'text-gray-300 hover:text-blue-400' 
                    : 'text-gray-600 hover:text-blue-600'
                }`}>
                  <MessageCircle className="w-3 h-3 mr-2" />
                  Contact Support
                </button>
                <button className={`w-full text-left text-xs transition-colors flex items-center py-1 ${
                  actualTheme === 'dark' 
                    ? 'text-gray-300 hover:text-blue-400' 
                    : 'text-gray-600 hover:text-blue-600'
                }`}>
                  <Bug className="w-3 h-3 mr-2" />
                  Report Issue
                </button>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Mobile Bottom Navigation */}
      <nav className={`md:hidden fixed bottom-0 left-0 right-0 border-t shadow-2xl z-50 ${
        actualTheme === 'dark'
          ? 'bg-gray-800 border-gray-700'
          : 'bg-white border-gray-200'
      }`}>
        <div className="flex justify-around items-center py-2">
          {availableItems.slice(0, 5).map((item) => {
            const IconComponent = getIconComponent(item.id);
            const isActive = currentView === item.id;

            return (
              <button
                key={item.id}
                onClick={() => setCurrentView(item.id)}
                className={`flex flex-col items-center p-2 rounded-lg transition-all duration-200 ${
                  isActive
                    ? actualTheme === 'dark' 
                      ? 'text-blue-400 bg-blue-900/50' 
                      : 'text-blue-600 bg-blue-50'
                    : actualTheme === 'dark'
                      ? 'text-gray-400 hover:text-blue-400'
                      : 'text-gray-600 hover:text-blue-600'
                }`}
              >
                <IconComponent className="w-5 h-5 mb-1" />
                <span className="text-xs font-medium truncate max-w-16">{item.label}</span>
                {isActive && <div className="w-1 h-1 bg-blue-600 rounded-full mt-1"></div>}
              </button>
            );
          })}

          {/* More button for additional items */}
          {availableItems.length > 5 && (
            <button className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
              actualTheme === 'dark'
                ? 'text-gray-400 hover:text-blue-400'
                : 'text-gray-600 hover:text-blue-600'
            }`}>
              <div className="w-5 h-5 mb-1 flex items-center justify-center">
                <div className="grid grid-cols-2 gap-0.5">
                  <div className="w-1 h-1 bg-current rounded-full"></div>
                  <div className="w-1 h-1 bg-current rounded-full"></div>
                  <div className="w-1 h-1 bg-current rounded-full"></div>
                  <div className="w-1 h-1 bg-current rounded-full"></div>
                </div>
              </div>
              <span className="text-xs font-medium">More</span>
            </button>
          )}
        </div>
      </nav>

      {/* Mobile Floating Profile Button */}
      <div className="md:hidden fixed top-20 right-4 z-40">
        {profile && (
          <div className={`rounded-2xl shadow-lg p-3 border ${
            actualTheme === 'dark'
              ? 'bg-gray-800 border-gray-700'
              : 'bg-white border-gray-100'
          }`}>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center text-white text-xs font-bold">
                {profile.first_name?.charAt(0)}
                {profile.last_name?.charAt(0)}
              </div>
              <div className="text-xs">
                <p className={`font-medium truncate max-w-20 ${
                  actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>{profile.first_name}</p>
                <p className="text-blue-600 capitalize font-medium">
                  {profile.role?.replace('_', ' ')}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default Navigation;
