import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import Spinner from '../../common/Spinner';

const Notifications = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const { data: notifications, loading } = useRealTimeData('notifications', {
    user_id: profile?.user_id || '',
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className={`text-2xl font-bold ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
          Notifications -{' '}
          {profile?.role?.charAt(0).toUpperCase() + profile?.role?.slice(1)}
        </h1>
        <p className={actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>Your alerts and messages</p>
      </div>

      <div className={`rounded-lg shadow-md overflow-hidden ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
        <div className={`border-b px-6 py-4 ${actualTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
          <h3 className={`text-lg font-semibold ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            Your Notifications
          </h3>
        </div>

        {loading ? (
          <div className="flex justify-center items-center p-8">
            <Spinner />
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center p-8">
            <p className={actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}>No notifications yet</p>
            <p className={`text-sm mt-2 ${actualTheme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>
              You'll see important alerts here
            </p>
          </div>
        ) : (
          <ul className={`divide-y ${actualTheme === 'dark' ? 'divide-gray-700' : 'divide-gray-200'}`}>
            {notifications.map((notification: any) => (
              <li key={notification.id} className={`px-6 py-4 ${actualTheme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}`}>
                <div className="flex items-center">
                  <div
                    className={`flex-shrink-0 h-3 w-3 rounded-full ${
                      notification.read ? 'bg-gray-300' : 'bg-blue-500'
                    }`}
                  ></div>
                  <div className="ml-4">
                    <p className={`text-sm font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                      {notification.title}
                    </p>
                    <p className={`text-sm ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'}`}>
                      {notification.message}
                    </p>
                    <p className={`text-xs mt-1 ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-400'}`}>
                      {new Date(notification.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={`mt-6 p-6 rounded-lg shadow-md ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
        <h3 className={`text-lg font-semibold mb-4 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
          Notification Settings
        </h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                Email Notifications
              </p>
              <p className={`text-sm ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'}`}>
                Receive important updates via email
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" defaultChecked />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>SMS Alerts</p>
              <p className={`text-sm ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'}`}>Critical alerts via SMS</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" defaultChecked />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                App Notifications
              </p>
              <p className={`text-sm ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'}`}>
                In-app alerts and reminders
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" defaultChecked />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Notifications;
