import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { useTheme } from '../../../contexts/ThemeContext';
import { TABLES } from '../../../lib/constants';
import { PLATFORM_FEATURES } from '../../../lib/constants';
import { createRBAC } from '../../../lib/rbac';
import { Appointment, Patient, Payment } from '../../../types/database';
import {
  Calendar,
  Users,
  ClipboardList,
  BarChart3,
  Video,
  Cpu,
  FileCheck,
  Link,
} from 'lucide-react';

// Icon mapping for platform features
const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  CalendarIcon: Calendar,
  UserGroupIcon: Users,
  ClipboardDocumentListIcon: ClipboardList,
  ChartBarIcon: BarChart3,
  VideoCameraIcon: Video,
  CpuChipIcon: Cpu,
  DocumentCheckIcon: FileCheck,
  LinkIcon: Link,
};

// Dashboard Component with Role-Based Access Control
interface DashboardProps {
  setCurrentView?: (view: string) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ setCurrentView }) => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const rbac = createRBAC(profile);
  const dashboardContent = rbac.getDashboardContent();
  const [stats, setStats] = useState({
    appointments: 0,
    patients: 0,
    revenue: 0,
    aiAccuracy: 87,
    telemedicineUsage: 42,
  });

  // Real-time data hooks using proper generic types
  const { data: appointments, loading: appointmentsLoading } = useRealTimeData<Appointment>(
    TABLES.APPOINTMENTS,
    profile?.role === 'patient' ? { patient_id: profile.user_id } : 
    profile?.role === 'doctor' ? { doctor_id: profile.user_id } : 
    undefined
  );
  const { data: patients, loading: patientsLoading } = useRealTimeData<Patient>(TABLES.PATIENTS);
  const { data: payments, loading: paymentsLoading } = useRealTimeData<Payment>(TABLES.PAYMENTS);

  // Update stats when data changes (exactly as in your original useEffect)
  useEffect(() => {
    const totalRevenue = payments.reduce(
      (sum: number, payment: Payment) =>
        payment.status === 'completed' ? sum + (payment.amount || 0) : sum,
      0
    );

    setStats({
      appointments: appointments.length,
      patients: patients.length,
      revenue: totalRevenue,
      aiAccuracy: 87,
      telemedicineUsage: 42,
    });
  }, [appointments, patients, payments]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Dashboard Header */}
      <div className="mb-8">
        <h1 className={`text-3xl font-bold ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent' 
            : 'text-gray-900'
        }`}>
          Welcome to MedHub+
        </h1>
        <p className={actualTheme === 'dark' ? 'text-gray-300 text-lg' : 'text-gray-600 text-lg'}>
          {dashboardContent.welcomeMessage}
        </p>
        <p className={`text-sm font-medium ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>आरोग्यम् धनसंपदा - Health is Wealth</p>
        <div className="mt-2 flex items-center space-x-2">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className={`text-sm ${
            actualTheme === 'dark' ? 'text-green-400' : 'text-green-600'
          }`}>
            All systems operational
          </span>
        </div>
      </div>

      {/* Stats Cards (exactly as in your original code) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-blue-900/40 to-cyan-900/40 border-blue-600' 
            : 'bg-gradient-to-br from-blue-50 to-cyan-100 border-blue-200'
        }`}>
          <div className="flex items-center">
            <div className={`text-3xl mr-4 ${
              actualTheme === 'dark' ? 'text-blue-400' : 'text-blue-600'
            }`}>📅</div>
            <div>
              <p className={`text-sm font-medium ${
                actualTheme === 'dark' ? 'text-blue-200' : 'text-blue-700'
              }`}>Live Appointments</p>
              <p className={`text-2xl font-bold ${
                actualTheme === 'dark' ? 'text-blue-100' : 'text-blue-900'
              }`}>
                {stats.appointments}
              </p>
              <p className={`text-xs ${
                actualTheme === 'dark' ? 'text-blue-300' : 'text-blue-600'
              }`}>Real-time updates</p>
            </div>
          </div>
        </div>

        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-emerald-900/40 to-teal-900/40 border-emerald-600' 
            : 'bg-gradient-to-br from-emerald-50 to-teal-100 border-emerald-200'
        }`}>
          <div className="flex items-center">
            <div className={`text-3xl mr-4 ${
              actualTheme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'
            }`}>👥</div>
            <div>
              <p className={`text-sm font-medium ${
                actualTheme === 'dark' ? 'text-emerald-200' : 'text-emerald-700'
              }`}>Total Patients</p>
              <p className={`text-2xl font-bold ${
                actualTheme === 'dark' ? 'text-emerald-100' : 'text-emerald-900'
              }`}>
                {stats.patients}
              </p>
              <p className={`text-xs ${
                actualTheme === 'dark' ? 'text-emerald-300' : 'text-emerald-600'
              }`}>Database count</p>
            </div>
          </div>
        </div>

        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-orange-900/40 to-red-900/40 border-orange-600' 
            : 'bg-gradient-to-br from-orange-50 to-red-100 border-orange-200'
        }`}>
          <div className="flex items-center">
            <div className={`text-3xl mr-4 ${
              actualTheme === 'dark' ? 'text-orange-400' : 'text-orange-600'
            }`}>💰</div>
            <div>
              <p className={`text-sm font-medium ${
                actualTheme === 'dark' ? 'text-orange-200' : 'text-orange-700'
              }`}>Revenue</p>
              <p className={`text-2xl font-bold ${
                actualTheme === 'dark' ? 'text-orange-100' : 'text-orange-900'
              }`}>
                ₹{stats.revenue.toLocaleString()}
              </p>
              <p className={`text-xs ${
                actualTheme === 'dark' ? 'text-orange-300' : 'text-orange-600'
              }`}>From payments table</p>
            </div>
          </div>
        </div>

        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-r from-purple-900/50 to-pink-900/50 border-purple-700' 
            : 'bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200'
        }`}>
          <div className="flex items-center">
            <div className="text-3xl text-purple-600 mr-4">🧠</div>
            <div>
              <p className={`text-sm ${
                actualTheme === 'dark' ? 'text-purple-200' : 'text-purple-700'
              }`}>AI Accuracy</p>
              <p className={`text-2xl font-bold ${
                actualTheme === 'dark' ? 'text-purple-100' : 'text-purple-900'
              }`}>
                {stats.aiAccuracy}%
              </p>
              <p className={`text-xs ${
                actualTheme === 'dark' ? 'text-purple-300' : 'text-purple-600'
              }`}>ML Performance</p>
            </div>
          </div>
        </div>

        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-r from-indigo-900/50 to-violet-900/50 border-indigo-700' 
            : 'bg-gradient-to-r from-indigo-50 to-violet-100 border-indigo-200'
        }`}>
          <div className="flex items-center">
            <div className={`text-3xl mr-4 ${
              actualTheme === 'dark' ? 'text-indigo-400' : 'text-indigo-600'
            }`}>📹</div>
            <div>
              <p className={`text-sm font-medium ${
                actualTheme === 'dark' ? 'text-indigo-200' : 'text-indigo-700'
              }`}>Telemedicine</p>
              <p className={`text-2xl font-bold ${
                actualTheme === 'dark' ? 'text-indigo-100' : 'text-indigo-900'
              }`}>
                {stats.telemedicineUsage}%
              </p>
              <p className={`text-xs ${
                actualTheme === 'dark' ? 'text-indigo-300' : 'text-indigo-600'
              }`}>Usage rate</p>
            </div>
          </div>
        </div>
      </div>

      {/* Role-Based Quick Actions */}
      {dashboardContent.quickActions.length > 0 && (
        <div className="mb-8">
          <h3 className={`text-lg font-semibold mb-4 flex items-center ${
            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            <span className="mr-2">⚡</span>
            Quick Actions for {rbac.getRoleDisplayInfo().name}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {dashboardContent.quickActions.map((action, index) => (
              <div
                key={action.id}
                onClick={() => {
                  if (setCurrentView) {
                    setCurrentView(action.route);
                  } else {
                    // Fallback for when setCurrentView is not available
                    window.location.hash = `#${action.route}`;
                  }
                }}
                className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all cursor-pointer border-l-4 border-blue-500 ${
                  actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
                }`}
              >
                <div className="text-center">
                  <div className="text-3xl mb-3">
                    {action.icon === 'calendar' && '📅'}
                    {action.icon === 'pill' && '💊'}
                    {action.icon === 'users' && '👥'}
                    {action.icon === 'video' && '📹'}
                    {action.icon === 'heart' && '❤️'}
                    {action.icon === 'activity' && '📊'}
                    {action.icon === 'bar-chart' && '📈'}
                    {action.icon === 'settings' && '⚙️'}
                    {action.icon === 'shield' && '🛡️'}
                    {action.icon === 'file-text' && '📄'}
                    {action.icon === 'leaf' && '🌿'}
                    {action.icon === 'clipboard' && '📋'}
                    {action.icon === 'info' && 'ℹ️'}
                    {action.icon === 'package' && '📦'}
                    {action.icon === 'user-plus' && '👤➕'}
                    {action.icon === 'credit-card' && '💳'}
                    {action.icon === 'clock' && '⏰'}
                    {!['calendar', 'pill', 'users', 'video', 'heart', 'activity', 'bar-chart', 'settings', 'shield', 'file-text', 'leaf', 'clipboard', 'info', 'package', 'user-plus', 'credit-card', 'clock'].includes(action.icon) && '⚡'}
                  </div>
                  <h3 className={`text-sm font-semibold mb-2 ${
                    actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>
                    {action.label}
                  </h3>
                  <p className={`text-xs ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                  }`}>
                    Role-specific action
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Feature Overview (exactly as in your original code) */}
      <div className={`p-6 rounded-lg shadow-md mb-8 ${
        actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
      }`}>
        <h3 className={`text-lg font-semibold mb-4 ${
          actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
        }`}>
          🚀 Platform Features
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {PLATFORM_FEATURES.map((feature, index) => {
            const IconComponent = iconMap[feature.icon] || Calendar;
            return (
              <div
                key={index}
                className={`text-center p-3 border rounded-lg transition-colors ${
                  actualTheme === 'dark' 
                    ? 'border-gray-600 hover:bg-gray-700' 
                    : 'border-gray-200 hover:bg-gray-50'
                }`}
              >
                <div className="flex justify-center mb-2">
                  <IconComponent className="w-6 h-6 text-blue-600" />
                </div>
                <div className={`text-xs font-medium leading-tight ${
                  actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'
                }`}>
                  {feature.name}
                </div>
                <div className={`text-xs mt-1 ${
                  actualTheme === 'dark' ? 'text-green-400' : 'text-green-600'
                }`}>✅ Active</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Data Previews (exactly as in your original code) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className={`p-6 rounded-lg shadow-md ${
          actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
        }`}>
          <h3 className={`text-lg font-semibold mb-4 flex items-center ${
            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            <span className="mr-2">📅</span>
            Recent Appointments
            <span className="ml-2 w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
          </h3>

          {appointments.length === 0 ? (
            <div className={`text-center py-8 ${
              actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
            }`}>
              <p>No appointments yet</p>
              <p className="text-sm">
                Create some appointments to see live data
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {appointments
                .slice(0, 3)
                .map((appointment: Appointment, index: number) => (
                  <div
                    key={index}
                    className={`border-l-4 border-blue-500 pl-4 py-2 rounded ${
                      actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                    }`}
                  >
                    <div className={`text-sm font-medium ${
                      actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>
                      Appointment {appointment.id?.slice(0, 8)}
                    </div>
                    <div className={`text-xs ${
                      actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                    }`}>
                      {appointment.created_at
                        ? new Date(appointment.created_at).toLocaleString()
                        : 'Just now'}
                    </div>
                    <div className={`text-xs mt-1 ${
                      actualTheme === 'dark' ? 'text-blue-400' : 'text-blue-600'
                    }`}>
                      Status: {appointment.status}
                    </div>
                  </div>
                ))}
              {appointments.length > 3 && (
                <div className="text-center">
                  <button 
                    onClick={() => {
                      if (setCurrentView) {
                        setCurrentView('appointments');
                      }
                    }}
                    className={`text-sm ${
                      actualTheme === 'dark' 
                        ? 'text-blue-400 hover:text-blue-300' 
                        : 'text-blue-600 hover:text-blue-800'
                    }`}>
                    View all {appointments.length} appointments →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className={`p-6 rounded-lg shadow-md ${
          actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
        }`}>
          <h3 className={`text-lg font-semibold mb-4 flex items-center ${
            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            <span className="mr-2">👥</span>
            Recent Patients
            <span className="ml-2 w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
          </h3>

          {patients.length === 0 ? (
            <div className={`text-center py-8 ${
              actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
            }`}>
              <p>No patients yet</p>
              <p className="text-sm">Add patients to see live data</p>
            </div>
          ) : (
            <div className="space-y-3">
              {patients.slice(0, 3).map((patient: Patient, index: number) => (
                <div
                  key={index}
                  className={`border-l-4 border-green-500 pl-4 py-2 rounded ${
                    actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                  }`}
                >
                  <div className={`text-sm font-medium ${
                    actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>
                    {patient.first_name} {patient.last_name}
                  </div>
                  <div className={`text-xs ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                  }`}>
                    {patient.created_at
                      ? new Date(patient.created_at).toLocaleString()
                      : 'Just now'}
                  </div>
                  <div className={`text-xs mt-1 ${
                    actualTheme === 'dark' ? 'text-green-400' : 'text-green-600'
                  }`}>
                    Phone: {patient.phone}
                  </div>
                </div>
              ))}
              {patients.length > 3 && (
                <div className="text-center">
                  <button 
                    onClick={() => {
                      if (setCurrentView) {
                        setCurrentView('patients');
                      }
                    }}
                    className={`text-sm ${
                      actualTheme === 'dark' 
                        ? 'text-green-400 hover:text-green-300' 
                        : 'text-green-600 hover:text-green-800'
                    }`}>
                    View all {patients.length} patients →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Performance Metrics */}
      <div className={`mt-8 p-6 rounded-lg shadow-md ${
        actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
      }`}>
        <h3 className={`text-lg font-semibold mb-4 ${
          actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
        }`}>
          📊 Performance Metrics
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600 mb-2">
              {(
                (appointments.length / (appointments.length + 10)) *
                100
              ).toFixed(1)}
              %
            </div>
            <div className={`text-sm ${
              actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'
            }`}>Appointment Fill Rate</div>
            <div className={`w-full rounded-full h-2 mt-2 ${
              actualTheme === 'dark' ? 'bg-gray-600' : 'bg-gray-200'
            }`}>
              <div
                className="bg-blue-600 h-2 rounded-full"
                style={{
                  width: `${
                    (appointments.length / (appointments.length + 10)) * 100
                  }%`,
                }}
              ></div>
            </div>
          </div>

          <div className="text-center">
            <div className="text-3xl font-bold text-green-600 mb-2">
              {patients.length > 0
                ? (
                    (payments.filter((p) => p.status === 'completed').length /
                      appointments.length) *
                      100 || 0
                  ).toFixed(1)
                : '0.0'}
              %
            </div>
            <div className={`text-sm ${
              actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'
            }`}>Payment Success Rate</div>
            <div className={`w-full rounded-full h-2 mt-2 ${
              actualTheme === 'dark' ? 'bg-gray-600' : 'bg-gray-200'
            }`}>
              <div
                className="bg-green-600 h-2 rounded-full"
                style={{
                  width: `${
                    patients.length > 0
                      ? (payments.filter((p) => p.status === 'completed')
                          .length /
                          appointments.length) *
                          100 || 0
                      : 0
                  }%`,
                }}
              ></div>
            </div>
          </div>

          <div className="text-center">
            <div className="text-3xl font-bold text-purple-600 mb-2">98.5%</div>
            <div className={`text-sm ${
              actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'
            }`}>System Uptime</div>
            <div className={`w-full rounded-full h-2 mt-2 ${
              actualTheme === 'dark' ? 'bg-gray-600' : 'bg-gray-200'
            }`}>
              <div
                className="bg-purple-600 h-2 rounded-full"
                style={{ width: '98.5%' }}
              ></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
