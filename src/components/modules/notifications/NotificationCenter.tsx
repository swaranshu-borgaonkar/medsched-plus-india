import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import { useNotifications } from '../../../hooks/useRealTimeData';
import { supabase, handleSupabaseError } from '../../../lib/supabase';
import { Button, Badge, Card, CardHeader, CardTitle, CardContent } from '../../ui';
import { ResponsiveContainer, ResponsiveGrid } from '../../ui';
import { InlineSpinner } from '../../common';
import { formatDistanceToNow } from 'date-fns';
import {
  Bell,
  BellRing,
  Calendar,
  CreditCard,
  AlertTriangle,
  Info,
  CheckCircle,
  X,
  Eye,
  Trash2,
  Filter,
  RefreshCw,
  Settings,
  Heart,
  Pill,
  FileText,
  Users,
  Clock,
  MessageSquare,
  TrendingUp,
  Shield
} from 'lucide-react';

interface Notification {
  id: string;
  user_id?: string;
  profile_id?: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  data?: any;
  sent_via?: string[];
  scheduled_for?: string;
  sent_at?: string;
  created_at: string;
  // Legacy fields for backward compatibility
  action_url?: string;
  priority?: 'low' | 'medium' | 'high' | 'critical';
  metadata?: {
    appointment_id?: string;
    patient_id?: string;
    doctor_id?: string;
    amount?: number;
    due_date?: string;
  };
  expires_at?: string;
}

const NotificationCenter: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [selectedNotifications, setSelectedNotifications] = useState<string[]>([]);

  const {
    data: notifications,
    loading: notificationsLoading,
    refetch: refetchNotifications
  } = useNotifications({ profile_id: profile?.user_id });

  const filteredNotifications = notifications.filter((notification: Notification) => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !notification.read;
    if (filter === 'read') return notification.read;
    return notification.type === filter;
  });

  const unreadCount = notifications.filter((n: Notification) => !n.read).length;

  const getNotificationIcon = (type: string, priority?: string) => {
    const iconClass = `w-5 h-5 ${priority === 'critical' ? 'text-red-500' : 
                                  priority === 'high' ? 'text-orange-500' : 
                                  priority === 'medium' ? 'text-blue-500' : 'text-blue-500'}`;
    
    switch (type) {
      case 'appointment':
      case 'appointment_reminder':
        return <Calendar className={iconClass} />;
      case 'payment': return <CreditCard className={iconClass} />;
      case 'prescription': return <Pill className={iconClass} />;
      case 'emergency': return <AlertTriangle className={iconClass} />;
      case 'reminder': return <Clock className={iconClass} />;
      case 'alert': return <BellRing className={iconClass} />;
      case 'system': return <Settings className={iconClass} />;
      default: return <Info className={iconClass} />;
    }
  };

  const getPriorityBadge = (priority?: string) => {
    if (!priority) return null;
    
    const variants = {
      critical: actualTheme === 'dark' ? 'bg-red-900/30 text-red-300 border-red-700' : 'bg-red-100 text-red-800 border-red-200',
      high: actualTheme === 'dark' ? 'bg-orange-900/30 text-orange-300 border-orange-700' : 'bg-orange-100 text-orange-800 border-orange-200',
      medium: actualTheme === 'dark' ? 'bg-blue-900/30 text-blue-300 border-blue-700' : 'bg-blue-100 text-blue-800 border-blue-200',
      low: actualTheme === 'dark' ? 'bg-gray-700 text-gray-300 border-gray-600' : 'bg-gray-100 text-gray-800 border-gray-200'
    };

    return (
      <Badge className={`${variants[priority as keyof typeof variants] || (actualTheme === 'dark' ? 'bg-gray-700 text-gray-300 border-gray-600' : 'bg-gray-100 text-gray-800 border-gray-200')} border text-xs font-medium px-2 py-0.5`}>
        {priority.toUpperCase()}
      </Badge>
    );
  };

  const markAsRead = async (notificationIds: string[]) => {
    try {
      setLoading(true);
      const { error } = await supabase
        .from('notifications')
        .update({ 
          read: true
        })
        .in('id', notificationIds);

      if (error) throw error;
      refetchNotifications();
    } catch (error) {
      console.error('Error marking notifications as read:', error);
      alert(handleSupabaseError(error as Error));
    } finally {
      setLoading(false);
    }
  };

  const markAsUnread = async (notificationIds: string[]) => {
    try {
      setLoading(true);
      const { error } = await supabase
        .from('notifications')
        .update({ 
          read: false
        })
        .in('id', notificationIds);

      if (error) throw error;
      refetchNotifications();
    } catch (error) {
      console.error('Error marking notifications as unread:', error);
      alert(handleSupabaseError(error as Error));
    } finally {
      setLoading(false);
    }
  };

  const deleteNotifications = async (notificationIds: string[]) => {
    try {
      setLoading(true);
      const { error } = await supabase
        .from('notifications')
        .delete()
        .in('id', notificationIds);

      if (error) throw error;
      setSelectedNotifications([]);
      refetchNotifications();
    } catch (error) {
      console.error('Error deleting notifications:', error);
      alert(handleSupabaseError(error as Error));
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    if (!notification.read) {
      await markAsRead([notification.id]);
    }
    
    if (notification.action_url) {
      // Handle navigation to specific page/action
      console.log('Navigate to:', notification.action_url);
    }
  };

  const toggleNotificationSelection = (notificationId: string) => {
    setSelectedNotifications(prev => 
      prev.includes(notificationId)
        ? prev.filter(id => id !== notificationId)
        : [...prev, notificationId]
    );
  };

  const selectAllNotifications = () => {
    if (selectedNotifications.length === filteredNotifications.length) {
      setSelectedNotifications([]);
    } else {
      setSelectedNotifications(filteredNotifications.map((n: Notification) => n.id));
    }
  };

  // Sample notification creation function (for demo)
  const createSampleNotifications = async () => {
    const sampleNotifications = [
      {
        profile_id: profile?.user_id,
        title: 'Appointment Reminder',
        message: 'Your appointment with Dr. Sharma is tomorrow at 10:00 AM',
        type: 'appointment_reminder',
        read: false,
        sent_via: ['in_app'],
        data: { appointment_id: '123', doctor_id: 'doc-1' }
      },
      {
        profile_id: profile?.user_id,
        title: 'Payment Due',
        message: 'Your consultation fee of ₹500 is pending payment',
        type: 'payment',
        read: false,
        sent_via: ['in_app', 'email'],
        data: { amount: 500, due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() }
      },
      {
        profile_id: profile?.user_id,
        title: 'Prescription Ready',
        message: 'Your prescription is ready for pickup at Apollo Pharmacy',
        type: 'prescription',
        read: false,
        sent_via: ['in_app', 'sms']
      },
      {
        profile_id: profile?.user_id,
        title: 'System Maintenance',
        message: 'Scheduled maintenance tonight from 11 PM to 2 AM IST',
        type: 'system',
        read: false,
        sent_via: ['in_app']
      }
    ];

    try {
      const { error } = await supabase
        .from('notifications')
        .insert(sampleNotifications);

      if (error) throw error;
      refetchNotifications();
    } catch (error) {
      console.error('Error creating sample notifications:', error);
    }
  };

  if (notificationsLoading) {
    return (
      <ResponsiveContainer>
        <InlineSpinner text="Loading notifications..." />
      </ResponsiveContainer>
    );
  }

  return (
    <ResponsiveContainer>
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-4 sm:space-y-0">
          <div>
            <h1 className={`text-3xl font-bold flex items-center ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              <Bell className="w-8 h-8 mr-3 text-blue-600" />
              Notifications
              {unreadCount > 0 && (
                <Badge className="ml-3 bg-red-500 text-white">{unreadCount}</Badge>
              )}
            </h1>
            <p className={`mt-2 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>Stay updated with your healthcare activities</p>
          </div>
          
          <div className="flex items-center space-x-3">
            <Button
              variant="outline"
              onClick={refetchNotifications}
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button
              variant="outline"
              onClick={createSampleNotifications}
            >
              Create Sample
            </Button>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <ResponsiveGrid cols={{ default: 2, md: 4 }} className="mb-8">
        <Card className="p-4 bg-gradient-to-br from-blue-50 to-cyan-50 border-blue-200 dark:from-blue-900/30 dark:to-cyan-900/30 dark:border-blue-700">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-blue-600">{notifications.length}</div>
              <div className={`text-sm ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>Total</div>
            </div>
            <Bell className="w-8 h-8 text-blue-500" />
          </div>
        </Card>
        <Card className="p-4 bg-gradient-to-br from-red-50 to-rose-50 border-red-200 dark:from-red-900/30 dark:to-rose-900/30 dark:border-red-700">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-red-600">{unreadCount}</div>
              <div className={`text-sm ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>Unread</div>
            </div>
            <BellRing className="w-8 h-8 text-red-500" />
          </div>
        </Card>
        <Card className="p-4 bg-gradient-to-br from-orange-50 to-amber-50 border-orange-200 dark:from-orange-900/30 dark:to-amber-900/30 dark:border-orange-700">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-orange-600">
                {notifications.filter((n: Notification) => n.priority === 'high' || n.priority === 'critical').length || 0}
              </div>
              <div className={`text-sm ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>High Priority</div>
            </div>
            <AlertTriangle className="w-8 h-8 text-orange-500" />
          </div>
        </Card>
        <Card className="p-4 bg-gradient-to-br from-green-50 to-emerald-50 border-green-200 dark:from-green-900/30 dark:to-emerald-900/30 dark:border-green-700">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-green-600">
                {notifications.filter((n: Notification) => n.read).length}
              </div>
              <div className={`text-sm ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>Read</div>
            </div>
            <CheckCircle className="w-8 h-8 text-green-500" />
          </div>
        </Card>
      </ResponsiveGrid>

      {/* Filters and Actions */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="flex flex-wrap items-center gap-2">
              <Filter className={`w-4 h-4 ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`} />
              <span className={`text-sm font-medium ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Filter:</span>
              {['all', 'unread', 'read', 'appointment', 'payment', 'prescription', 'emergency', 'system'].map((filterType) => (
                <button
                  key={filterType}
                  onClick={() => setFilter(filterType)}
                  className={`px-3 py-1 text-xs rounded-full transition-colors capitalize ${
                    filter === filterType
                      ? 'bg-blue-600 text-white'
                      : actualTheme === 'dark' 
                        ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {filterType}
                </button>
              ))}
            </div>

            {selectedNotifications.length > 0 && (
              <div className="flex items-center space-x-2">
                <span className={`text-sm ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                  {selectedNotifications.length} selected
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => markAsRead(selectedNotifications)}
                  disabled={loading}
                >
                  <Eye className="w-3 h-3 mr-1" />
                  Mark Read
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => markAsUnread(selectedNotifications)}
                  disabled={loading}
                >
                  <BellRing className="w-3 h-3 mr-1" />
                  Mark Unread
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => deleteNotifications(selectedNotifications)}
                  disabled={loading}
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="w-3 h-3 mr-1" />
                  Delete
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Notifications List */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle>
              {filter === 'all' ? 'All Notifications' : 
               filter === 'unread' ? 'Unread Notifications' :
               filter === 'read' ? 'Read Notifications' :
               `${filter.charAt(0).toUpperCase() + filter.slice(1)} Notifications`}
            </CardTitle>
            {filteredNotifications.length > 0 && (
              <button
                onClick={selectAllNotifications}
                className="text-sm text-blue-600 hover:text-blue-700"
              >
                {selectedNotifications.length === filteredNotifications.length ? 'Deselect All' : 'Select All'}
              </button>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filteredNotifications.length === 0 ? (
            <div className="text-center py-12">
              <Bell className={`w-16 h-16 mx-auto mb-4 ${actualTheme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`} />
              <h3 className={`text-lg font-semibold mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>No Notifications</h3>
              <p className={`${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                {filter === 'unread' ? "You're all caught up! No unread notifications." :
                 filter === 'read' ? "No read notifications found." :
                 `No ${filter} notifications found.`}
              </p>
            </div>
          ) : (
            <div className={`divide-y ${actualTheme === 'dark' ? 'divide-gray-700' : 'divide-gray-200'}`}>
              {filteredNotifications.map((notification: Notification) => (
                <div
                  key={notification.id}
                  className={`p-4 transition-colors cursor-pointer ${
                    actualTheme === 'dark' 
                      ? 'hover:bg-gray-700' 
                      : 'hover:bg-gray-50'
                  } ${
                    !notification.read 
                      ? actualTheme === 'dark'
                        ? 'bg-blue-900/20 border-l-4 border-l-blue-500'
                        : 'bg-blue-50/30 border-l-4 border-l-blue-500'
                      : ''
                  }`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="flex items-start space-x-4">
                    <input
                      type="checkbox"
                      checked={selectedNotifications.includes(notification.id)}
                      onChange={(e) => {
                        e.stopPropagation();
                        toggleNotificationSelection(notification.id);
                      }}
                      className={`mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 rounded ${actualTheme === 'dark' ? 'border-gray-600' : 'border-gray-300'}`}
                    />
                    
                    <div className="flex-shrink-0 mt-1">
                      {getNotificationIcon(notification.type, notification.priority)}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-1">
                            <h4 className={`text-sm font-medium ${
                              !notification.read 
                                ? actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                                : actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                            }`}>
                              {notification.title}
                            </h4>
                            {!notification.read && (
                              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                            )}
                          </div>
                          <p className={`text-sm mb-2 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                            {notification.message}
                          </p>
                          <div className={`flex items-center space-x-3 text-xs ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                            <span>{formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}</span>
                            <span className="capitalize">{notification.type}</span>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-2 ml-4">
                          {getPriorityBadge(notification.priority)}
                          {notification.sent_via && notification.sent_via.length > 0 && (
                            <Badge className={`text-xs ${actualTheme === 'dark' ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'}`}>
                              {notification.sent_via.join(', ')}
                            </Badge>
                          )}
                          {notification.action_url && (
                            <Button size="sm" variant="outline">
                              View
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </ResponsiveContainer>
  );
};

export default NotificationCenter;