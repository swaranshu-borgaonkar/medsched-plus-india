import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import MobileDrawer from '../ui/MobileDrawer';
import {
  Home,
  Calendar,
  Users,
  FileText,
  Pill,
  TestTube,
  CreditCard,
  Settings,
  Activity,
  Stethoscope,
  UserPlus,
  Wrench,
  Building,
  Shield,
  BarChart,
  Video,
  Brain,
  Phone,
  ChevronRight,
  LogOut,
  User
} from 'lucide-react';

interface MobileNavigationProps {
  isOpen: boolean;
  onClose: () => void;
  currentView: string;
  setCurrentView: (view: string) => void;
}

interface NavSection {
  title: string;
  items: NavItem[];
  roles?: string[];
}

interface NavItem {
  id: string;
  label: string;
  icon: React.ElementType;
  roles?: string[];
  badge?: string | number;
}

const MobileNavigation: React.FC<MobileNavigationProps> = ({
  isOpen,
  onClose,
  currentView,
  setCurrentView
}) => {
  const { actualTheme } = useTheme();
  const { profile, signOut } = useAuth();
  const [expandedSection, setExpandedSection] = useState<string>('');

  const navigationSections: NavSection[] = [
    {
      title: 'Dashboard',
      items: [
        { id: 'dashboard', label: 'Overview', icon: Home },
        { id: 'analytics', label: 'Analytics', icon: BarChart, roles: ['admin', 'doctor'] },
      ]
    },
    {
      title: 'Patient Management',
      items: [
        { id: 'appointments', label: 'Appointments', icon: Calendar },
        { id: 'patients', label: 'Patients', icon: Users },
        { id: 'waitlist', label: 'Waitlist', icon: UserPlus },
        { id: 'records', label: 'Medical Records', icon: FileText },
        { id: 'family-members', label: 'Family Members', icon: Users },
      ]
    },
    {
      title: 'Healthcare Services',
      items: [
        { id: 'prescriptions', label: 'Prescriptions', icon: Pill },
        { id: 'lab-reports', label: 'Lab Reports', icon: TestTube },
        { id: 'vaccination', label: 'Vaccinations', icon: Activity },
        { id: 'telemedicine', label: 'Telemedicine', icon: Video },
        { id: 'treatment-plans', label: 'Treatment Plans', icon: FileText },
      ]
    },
    {
      title: 'Medical Staff',
      items: [
        { id: 'doctors', label: 'Doctors', icon: Stethoscope, roles: ['admin'] },
        { id: 'staff', label: 'Staff Management', icon: Users, roles: ['admin'] },
        { id: 'medical-representatives', label: 'Medical Reps', icon: UserPlus, roles: ['admin'] },
      ]
    },
    {
      title: 'AI & Technology',
      items: [
        { id: 'ai-tools', label: 'AI Tools', icon: Brain },
        { id: 'advanced-analytics', label: 'Advanced Analytics', icon: BarChart, roles: ['admin'] },
      ]
    },
    {
      title: 'Operations',
      items: [
        { id: 'equipment', label: 'Equipment', icon: Wrench, roles: ['admin', 'staff'] },
        { id: 'pharmacy', label: 'Pharmacy Hub', icon: Pill },
        { id: 'payments', label: 'Payments', icon: CreditCard },
        { id: 'insurance', label: 'Insurance', icon: Shield },
        { id: 'hospitals', label: 'Hospitals', icon: Building, roles: ['admin'] },
      ]
    },
    {
      title: 'Support & Settings',
      items: [
        { id: 'help-support', label: 'Help & Support', icon: Phone },
        { id: 'profile-settings', label: 'Settings', icon: Settings },
      ]
    }
  ];

  const handleNavItemClick = (itemId: string) => {
    setCurrentView(itemId);
    onClose();
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  const hasPermission = (roles?: string[]): boolean => {
    if (!roles || roles.length === 0) return true;
    return roles.includes(profile?.role || '');
  };

  const toggleSection = (sectionTitle: string) => {
    setExpandedSection(expandedSection === sectionTitle ? '' : sectionTitle);
  };

  return (
    <MobileDrawer
      isOpen={isOpen}
      onClose={onClose}
      title="Navigation"
      position="left"
      size="md"
    >
      <div className="flex flex-col h-full">
        {/* User Profile Section */}
        <div className={`p-4 border-b ${
          actualTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'
        }`}>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center text-white text-sm font-bold">
              {profile?.first_name?.charAt(0)}
              {profile?.last_name?.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-medium truncate ${
                actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                {profile?.first_name} {profile?.last_name}
              </p>
              <p className={`text-xs truncate capitalize ${
                actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
              }`}>
                {profile?.role?.replace('_', ' ')}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Sections */}
        <div className="flex-1 overflow-y-auto">
          {navigationSections.map((section) => {
            const visibleItems = section.items.filter(item => hasPermission(item.roles));
            if (visibleItems.length === 0) return null;

            const isExpanded = expandedSection === section.title || expandedSection === '';

            return (
              <div key={section.title} className="border-b border-gray-200 dark:border-gray-700">
                <button
                  onClick={() => toggleSection(section.title)}
                  className={`w-full px-4 py-3 flex items-center justify-between text-left ${
                    actualTheme === 'dark'
                      ? 'text-gray-300 hover:bg-gray-700'
                      : 'text-gray-600 hover:bg-gray-50'
                  } transition-colors`}
                >
                  <span className="text-xs font-medium uppercase tracking-wider">
                    {section.title}
                  </span>
                  <ChevronRight className={`w-4 h-4 transition-transform ${
                    isExpanded ? 'rotate-90' : ''
                  }`} />
                </button>

                {isExpanded && (
                  <div className="pb-2">
                    {visibleItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = currentView === item.id;

                      return (
                        <button
                          key={item.id}
                          onClick={() => handleNavItemClick(item.id)}
                          className={`w-full px-6 py-2.5 flex items-center space-x-3 text-left transition-colors ${
                            isActive
                              ? actualTheme === 'dark'
                                ? 'bg-blue-900/50 text-blue-400 border-r-2 border-blue-400'
                                : 'bg-blue-50 text-blue-700 border-r-2 border-blue-500'
                              : actualTheme === 'dark'
                              ? 'text-gray-300 hover:bg-gray-700 hover:text-white'
                              : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                          }`}
                        >
                          <Icon className="w-5 h-5 flex-shrink-0" />
                          <span className="flex-1 text-sm font-medium">{item.label}</span>
                          {item.badge && (
                            <span className="bg-red-500 text-white text-xs rounded-full px-2 py-0.5 min-w-[20px] text-center">
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Quick Actions */}
        <div className={`p-4 border-t ${
          actualTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'
        }`}>
          <div className="space-y-2">
            <button
              onClick={() => handleNavItemClick('profile-settings')}
              className={`w-full px-3 py-2 flex items-center space-x-3 rounded-lg text-left transition-colors ${
                actualTheme === 'dark'
                  ? 'text-gray-300 hover:bg-gray-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <User className="w-4 h-4" />
              <span className="text-sm">My Profile</span>
            </button>
            
            <button
              onClick={handleSignOut}
              className={`w-full px-3 py-2 flex items-center space-x-3 rounded-lg text-left transition-colors ${
                actualTheme === 'dark'
                  ? 'text-red-400 hover:bg-red-900/20'
                  : 'text-red-600 hover:bg-red-50'
              }`}
            >
              <LogOut className="w-4 h-4" />
              <span className="text-sm">Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </MobileDrawer>
  );
};

export default MobileNavigation;