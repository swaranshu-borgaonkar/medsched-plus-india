import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';

const Analytics = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const { data: appointments } = useRealTimeData('appointments');
  const { data: patients } = useRealTimeData('patients');
  const { data: payments } = useRealTimeData('payments');

  const totalRevenue = payments.reduce((sum, payment) => 
    payment.status === 'completed' ? sum + (payment.amount || 0) : sum, 0
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className={`text-2xl font-bold ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent' 
            : 'text-gray-900'
        }`}>
          Advanced Analytics - {profile?.role?.charAt(0).toUpperCase() + profile?.role?.slice(1)}
        </h1>
        <p className={actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>Comprehensive insights and business intelligence</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-emerald-900/40 to-teal-900/40 border-emerald-600' 
            : 'bg-gradient-to-br from-emerald-50 to-teal-100 border-emerald-200'
        }`}>
          <h3 className={`text-lg font-semibold mb-4 flex items-center ${
            actualTheme === 'dark' ? 'text-emerald-100' : 'text-emerald-900'
          }`}>
            <span className={`mr-2 ${actualTheme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'}`}>📈</span>
            Key Metrics
          </h3>
          <div className="space-y-4">
            <div>
              <p className={`text-sm font-medium ${
                actualTheme === 'dark' ? 'text-emerald-300' : 'text-emerald-700'
              }`}>Total Appointments</p>
              <p className={`text-xl font-bold ${
                actualTheme === 'dark' ? 'text-emerald-100' : 'text-emerald-900'
              }`}>{appointments.length}</p>
            </div>
            <div>
              <p className={`text-sm font-medium ${
                actualTheme === 'dark' ? 'text-emerald-300' : 'text-emerald-700'
              }`}>Total Patients</p>
              <p className={`text-xl font-bold ${
                actualTheme === 'dark' ? 'text-emerald-100' : 'text-emerald-900'
              }`}>{patients.length}</p>
            </div>
            <div>
              <p className={`text-sm font-medium ${
                actualTheme === 'dark' ? 'text-emerald-300' : 'text-emerald-700'
              }`}>Total Revenue</p>
              <p className={`text-xl font-bold ${
                actualTheme === 'dark' ? 'text-emerald-100' : 'text-emerald-900'
              }`}>₹{totalRevenue.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <div className={`p-6 rounded-lg shadow-md col-span-2 ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
          <h3 className={`text-lg font-semibold mb-4 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>📊 Trends</h3>
          <div className={`p-4 rounded-md text-center ${actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'}`}>
            <p className={actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}>Chart visualization would appear here</p>
            <p className={`text-sm mt-2 ${actualTheme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>(Integration with charting library like Chart.js or Recharts)</p>
          </div>
        </div>
      </div>

      <div className={`p-6 rounded-lg shadow-md ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
        <h3 className={`text-lg font-semibold mb-4 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>🔍 Detailed Reports</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div 
            onClick={() => alert('Opening Appointment Types detailed analytics')}
            className={`border rounded-lg p-4 cursor-pointer transition-colors ${actualTheme === 'dark' ? 'border-gray-600 hover:bg-gray-700' : 'border-gray-200 hover:bg-gray-50'}`}
          >
            <h4 className={`font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Appointment Types</h4>
            <p className={`text-sm ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Breakdown by consultation type</p>
          </div>
          <div 
            onClick={() => alert('Opening Revenue Sources detailed analytics')}
            className={`border rounded-lg p-4 cursor-pointer transition-colors ${actualTheme === 'dark' ? 'border-gray-600 hover:bg-gray-700' : 'border-gray-200 hover:bg-gray-50'}`}
          >
            <h4 className={`font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Revenue Sources</h4>
            <p className={`text-sm ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>By department and service</p>
          </div>
          <div 
            onClick={() => alert('Opening Patient Demographics detailed analytics')}
            className={`border rounded-lg p-4 cursor-pointer transition-colors ${actualTheme === 'dark' ? 'border-gray-600 hover:bg-gray-700' : 'border-gray-200 hover:bg-gray-50'}`}
          >
            <h4 className={`font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Patient Demographics</h4>
            <p className={`text-sm ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Age, gender, location analysis</p>
          </div>
          <div 
            onClick={() => alert('Opening Provider Performance detailed analytics')}
            className={`border rounded-lg p-4 cursor-pointer transition-colors ${actualTheme === 'dark' ? 'border-gray-600 hover:bg-gray-700' : 'border-gray-200 hover:bg-gray-50'}`}
          >
            <h4 className={`font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Provider Performance</h4>
            <p className={`text-sm ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Doctor productivity metrics</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;