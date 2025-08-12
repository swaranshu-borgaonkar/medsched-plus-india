import React, { useState } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { useTheme } from '../../../contexts/ThemeContext';
import { TABLES } from '../../../lib/constants';
import { Appointment, Patient, Doctor } from '../../../types/database';
import { supabase, handleSupabaseError } from '../../../lib/supabase';
import { InlineSpinner } from '../../common';
import NotificationService from '../../../services/notificationService';
import AppointmentReminderService from '../../../services/appointmentReminderService';

// Appointment List Component (enhanced from your original placeholder)
const AppointmentList: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newAppointment, setNewAppointment] = useState({
    patient_id: '',
    doctor_id: '',
    appointment_date: '',
    notes: '',
    appointment_type: 'offline' as 'online' | 'offline',
  });

  // Real-time data using the actual hook with proper typing
  const {
    data: appointments,
    loading: appointmentsLoading,
    refetch,
  } = useRealTimeData<Appointment>(
    TABLES.APPOINTMENTS,
    profile?.role === 'patient' ? { patient_id: profile.user_id } : 
    profile?.role === 'doctor' ? { doctor_id: profile.user_id } : 
    undefined
  );
  const { data: patients } = useRealTimeData<Patient>(TABLES.PATIENTS);
  const { data: doctors } = useRealTimeData<Doctor>(TABLES.DOCTORS);

  // Filter appointments based on status and search
  const filteredAppointments = appointments.filter(
    (appointment: Appointment) => {
      const matchesStatus =
        selectedStatus === 'all' || appointment.status === selectedStatus;
      const matchesSearch =
        searchTerm === '' ||
        appointment.id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        appointment.notes?.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesStatus && matchesSearch;
    }
  );

  // Get patient/doctor names for display
  const getPatientName = (patientId: string) => {
    const patient = patients.find((p: Patient) => p.id === patientId || p.user_id === patientId);
    return patient
      ? `${patient.first_name} ${patient.last_name}`
      : 'Unknown Patient';
  };

  const getDoctorName = (doctorId: string) => {
    const doctor = doctors.find((d: Doctor) => d.id === doctorId || d.user_id === doctorId);
    return doctor 
      ? `Dr. ${doctor.first_name || doctor.name || 'Unknown'} ${doctor.last_name || ''}`.trim()
      : 'Unknown Doctor';
  };

  // Status badge styling with theme support
  const getStatusBadge = (status: string) => {
    const statusStyles = {
      light: {
        scheduled: 'bg-blue-100 text-blue-800',
        completed: 'bg-green-100 text-green-800',
        cancelled: 'bg-red-100 text-red-800',
        in_progress: 'bg-yellow-100 text-yellow-800',
      },
      dark: {
        scheduled: 'bg-blue-900/50 text-blue-400',
        completed: 'bg-green-900/50 text-green-400',
        cancelled: 'bg-red-900/50 text-red-400',
        in_progress: 'bg-yellow-900/50 text-yellow-400',
      }
    };
    return (
      statusStyles[actualTheme][status as keyof typeof statusStyles[typeof actualTheme]] ||
      (actualTheme === 'dark' ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-800')
    );
  };

  // Handle create appointment
  const handleCreateAppointment = async () => {
    try {
      const { patient_id, doctor_id, appointment_date, notes, appointment_type } =
        newAppointment;
      // Validate required fields
      if (!patient_id || !doctor_id || !appointment_date) {
        alert('Please provide patient, doctor and appointment date');
        return;
      }
      // Construct payload matching the database schema
      const appointmentData = {
        patient_id,
        doctor_id,
        appointment_date,
        start_time: appointment_date, // Use appointment_date as start_time for simplicity
        end_time: null,
        appointment_type: appointment_type,
        status: 'scheduled',
        reason: notes || null,
        notes: notes || null,
        created_at: new Date().toISOString(),
      };
      const { data: insertedAppointment, error } = await supabase
        .from('appointments')
        .insert([appointmentData])
        .select('*')
        .single();
      
      if (error) throw error;

      // Send notification to patient and doctor
      if (insertedAppointment) {
        // Get patient and doctor details for notification
        const patient = patients.find(p => p.user_id === patient_id);
        const doctor = doctors.find(d => d.user_id === doctor_id);
        
        if (patient && doctor) {
          await NotificationService.sendAppointmentNotification(
            'SCHEDULED',
            patient_id,
            doctor_id,
            {
              id: insertedAppointment.id,
              appointment_date: new Date(appointment_date).toLocaleDateString(),
              appointment_time: new Date(appointment_date).toLocaleTimeString(),
              doctor_name: `${doctor.first_name} ${doctor.last_name}`,
              patient_name: `${patient.first_name} ${patient.last_name}`
            }
          );

          // Schedule automatic reminders
          await AppointmentReminderService.scheduleReminders(insertedAppointment.id);
        }
      }

      setShowCreateForm(false);
      setNewAppointment({
        patient_id: '',
        doctor_id: '',
        appointment_date: '',
        notes: '',
        appointment_type: 'offline',
      });
      refetch();
    } catch (error) {
      console.error('Error creating appointment:', error);
      alert(handleSupabaseError(error as Error));
    }
  };

  // Handle status update
  const handleStatusUpdate = async (
    appointmentId: string,
    newStatus: string
  ) => {
    try {
      // Get current appointment details before updating
      const appointment = appointments.find(apt => apt.id === appointmentId);
      
      const { error } = await supabase
        .from('appointments')
        .update({
          status: newStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('id', appointmentId);
      if (error) throw error;

      // Send notifications based on status update
      if (appointment) {
        const patient = patients.find(p => p.user_id === appointment.patient_id);
        const doctor = doctors.find(d => d.user_id === appointment.doctor_id);
        
        if (patient && doctor) {
          const appointmentData = {
            id: appointment.id,
            appointment_date: new Date(appointment.appointment_date).toLocaleDateString(),
            appointment_time: new Date(appointment.appointment_date).toLocaleTimeString(),
            doctor_name: `${doctor.first_name} ${doctor.last_name}`,
            patient_name: `${patient.first_name} ${patient.last_name}`
          };

          switch (newStatus) {
            case 'cancelled':
              await NotificationService.sendAppointmentNotification(
                'CANCELLED',
                appointment.patient_id,
                appointment.doctor_id,
                appointmentData
              );
              // Cancel scheduled reminders
              await AppointmentReminderService.cancelReminders(appointmentId);
              break;
            case 'completed':
              await NotificationService.sendAppointmentNotification(
                'COMPLETED',
                appointment.patient_id,
                appointment.doctor_id,
                appointmentData
              );
              break;
          }
        }
      }

      refetch();
    } catch (error) {
      console.error('Error updating appointment:', error);
      alert(handleSupabaseError(error as Error));
    }
  };

  if (appointmentsLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <InlineSpinner text="Loading appointments..." />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-4 sm:space-y-0">
          <div>
            <h1 className={`text-2xl sm:text-3xl font-bold flex items-center ${
              actualTheme === 'dark' 
                ? 'bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent' 
                : 'text-gray-900'
            }`}>
              <span className={`mr-3 ${actualTheme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`}>📅</span>
              {profile?.role === 'patient' ? 'My Appointments' : 'Appointments Management'}
            </h1>
            <p className={`mt-1 text-sm sm:text-base ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
              {profile?.role === 'patient' 
                ? 'View and manage your scheduled appointments' 
                : 'Manage and view appointments with real-time scheduling'
              }
            </p>
          </div>

          {(profile?.role === 'doctor' ||
            profile?.role === 'admin' ||
            profile?.role === 'nurse') && (
            <button
              onClick={() => setShowCreateForm(true)}
              className={`text-white px-4 py-2 sm:px-6 sm:py-3 rounded-xl hover:shadow-lg transform hover:scale-[1.02] transition-all duration-200 font-medium text-sm sm:text-base ${
                actualTheme === 'dark' 
                  ? 'bg-blue-600 hover:bg-blue-700' 
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              + New Appointment
            </button>
          )}
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
        <div className={`p-4 sm:p-6 rounded-xl border hover:shadow-lg transition-all duration-200 ${
          actualTheme === 'dark'
            ? 'bg-gradient-to-br from-blue-900/30 to-blue-800/30 border-blue-700'
            : 'bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <div className={`text-xl sm:text-2xl font-bold ${
                actualTheme === 'dark' ? 'text-blue-400' : 'text-blue-600'
              }`}>
                {appointments.length}
              </div>
              <div className={`text-xs sm:text-sm font-medium ${
                actualTheme === 'dark' ? 'text-blue-300' : 'text-blue-800'
              }`}>Total Appointments</div>
            </div>
            <span className="text-2xl">📅</span>
          </div>
        </div>
        <div className={`p-4 sm:p-6 rounded-xl border hover:shadow-lg transition-all duration-200 ${
          actualTheme === 'dark'
            ? 'bg-gradient-to-br from-green-900/30 to-green-800/30 border-green-700'
            : 'bg-gradient-to-br from-green-50 to-green-100 border-green-200'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <div className={`text-xl sm:text-2xl font-bold ${
                actualTheme === 'dark' ? 'text-green-400' : 'text-green-600'
              }`}>
                {
                  appointments.filter((a: Appointment) => a.status === 'completed')
                    .length
                }
              </div>
              <div className={`text-xs sm:text-sm font-medium ${
                actualTheme === 'dark' ? 'text-green-300' : 'text-green-800'
              }`}>Completed</div>
            </div>
            <span className="text-2xl">✅</span>
          </div>
        </div>
        <div className={`p-4 sm:p-6 rounded-xl border hover:shadow-lg transition-all duration-200 ${
          actualTheme === 'dark'
            ? 'bg-gradient-to-br from-yellow-900/30 to-yellow-800/30 border-yellow-700'
            : 'bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <div className={`text-xl sm:text-2xl font-bold ${
                actualTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'
              }`}>
                {
                  appointments.filter((a: Appointment) => a.status === 'scheduled')
                    .length
                }
              </div>
              <div className={`text-xs sm:text-sm font-medium ${
                actualTheme === 'dark' ? 'text-yellow-300' : 'text-yellow-800'
              }`}>Scheduled</div>
            </div>
            <span className="text-2xl">⏰</span>
          </div>
        </div>
        <div className={`p-4 sm:p-6 rounded-xl border hover:shadow-lg transition-all duration-200 ${
          actualTheme === 'dark'
            ? 'bg-gradient-to-br from-red-900/30 to-red-800/30 border-red-700'
            : 'bg-gradient-to-br from-red-50 to-red-100 border-red-200'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <div className={`text-xl sm:text-2xl font-bold ${
                actualTheme === 'dark' ? 'text-red-400' : 'text-red-600'
              }`}>
                {
                  appointments.filter((a: Appointment) => a.status === 'cancelled')
                    .length
                }
              </div>
              <div className={`text-xs sm:text-sm font-medium ${
                actualTheme === 'dark' ? 'text-red-300' : 'text-red-800'
              }`}>Cancelled</div>
            </div>
            <span className="text-2xl">❌</span>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className={`p-6 rounded-lg shadow-md mb-8 ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div className="flex items-center space-x-4">
            <div>
              <label className={`block text-sm font-medium mb-1 ${actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                Filter by Status
              </label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className={`px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  actualTheme === 'dark'
                    ? 'border-gray-600 bg-gray-700 text-white'
                    : 'border-gray-300 bg-white text-gray-900'
                }`}
              >
                <option value="all">All Status</option>
                <option value="scheduled">Scheduled</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div>
            <label className={`block text-sm font-medium mb-1 ${
              actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'
            }`}>
              Search Appointments
            </label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by ID or notes..."
              className={`px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                actualTheme === 'dark'
                  ? 'border-gray-600 bg-gray-700 text-white placeholder-gray-400'
                  : 'border-gray-300 bg-white text-gray-900 placeholder-gray-500'
              }`}
            />
          </div>
        </div>
      </div>

      {/* Appointments List */}
      <div className={`rounded-lg shadow-md overflow-hidden ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
        {filteredAppointments.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📅</div>
            <h3 className={`text-lg font-semibold mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              No Appointments Found
            </h3>
            <p className={`mb-4 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
              {appointments.length === 0
                ? 'No appointments have been created yet.'
                : 'No appointments match your current filters.'}
            </p>
            {(profile?.role === 'doctor' ||
              profile?.role === 'admin' ||
              profile?.role === 'receptionist') && (
              <button
                onClick={() => setShowCreateForm(true)}
                className={`px-4 py-2 rounded-md transition-colors ${
                  actualTheme === 'dark'
                    ? 'bg-blue-600 hover:bg-blue-700 text-white'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                Create First Appointment
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={`min-w-full divide-y ${
              actualTheme === 'dark' ? 'divide-gray-700' : 'divide-gray-200'
            }`}>
              <thead className={actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}>
                <tr>
                  <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                    actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                  }`}>
                    Appointment ID
                  </th>
                  <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                    actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                  }`}>
                    Patient
                  </th>
                  <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                    actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                  }`}>
                    Doctor
                  </th>
                  <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                    actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                  }`}>
                    Date & Time
                  </th>
                  <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                    actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                  }`}>
                    Type
                  </th>
                  <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                    actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                  }`}>
                    Status
                  </th>
                  <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                    actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                  }`}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className={`divide-y ${actualTheme === 'dark' ? 'bg-gray-800 divide-gray-700' : 'bg-white divide-gray-200'}`}>
                {filteredAppointments.map((appointment: Appointment) => (
                  <tr key={appointment.id} className={actualTheme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className={`text-sm font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                        {appointment.id?.slice(0, 8)}...
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className={`text-sm ${
                        actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-900'
                      }`}>
                        {getPatientName(appointment.patient_id)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className={`text-sm ${
                        actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-900'
                      }`}>
                        {getDoctorName(appointment.doctor_id)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className={`text-sm ${
                        actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-900'
                      }`}>
                        {appointment.appointment_date
                          ? new Date(
                              appointment.appointment_date
                            ).toLocaleString('en-IN')
                          : 'Not set'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          appointment.appointment_type === 'online'
                            ? actualTheme === 'dark' ? 'bg-purple-900/50 text-purple-400' : 'bg-purple-100 text-purple-800'
                            : actualTheme === 'dark' ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {appointment.appointment_type === 'online'
                          ? '📹 Online'
                          : '🏥 Offline'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(
                          appointment.status
                        )}`}
                      >
                        {appointment.status.replace('_', ' ').toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        {appointment.status === 'scheduled' && (
                          <button
                            onClick={() =>
                              handleStatusUpdate(appointment.id, 'in_progress')
                            }
                            className={actualTheme === 'dark' ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-900'}
                          >
                            Start
                          </button>
                        )}
                        {appointment.status === 'in_progress' && (
                          <button
                            onClick={() =>
                              handleStatusUpdate(appointment.id, 'completed')
                            }
                            className={actualTheme === 'dark' ? 'text-green-400 hover:text-green-300' : 'text-green-600 hover:text-green-900'}
                          >
                            Complete
                          </button>
                        )}
                        {appointment.status !== 'cancelled' &&
                          appointment.status !== 'completed' && (
                            <button
                              onClick={() =>
                                handleStatusUpdate(appointment.id, 'cancelled')
                              }
                              className={actualTheme === 'dark' ? 'text-red-400 hover:text-red-300' : 'text-red-600 hover:text-red-900'}
                            >
                              Cancel
                            </button>
                          )}
                        <button 
                          onClick={() => {
                            // Open appointment details
                            alert(`Viewing appointment details for ${appointment.id?.slice(0, 8)}...\nPatient: ${getPatientName(appointment.patient_id)}\nDoctor: ${getDoctorName(appointment.doctor_id)}\nDate: ${new Date(appointment.appointment_date).toLocaleDateString()}\nStatus: ${appointment.status}`);
                          }}
                          className={actualTheme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-600 hover:text-gray-900'}
                        >
                          View
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Appointment Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className={`relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md ${
            actualTheme === 'dark'
              ? 'bg-gray-800 border-gray-700'
              : 'bg-white border-gray-200'
          }`}>
            <div className="mt-3">
              <h3 className={`text-lg font-medium mb-4 ${
                actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Create New Appointment
              </h3>

              <div className="space-y-4">
                <div>
                  <label className={`block text-sm font-medium mb-1 ${actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                    Patient
                  </label>
                  <select
                    value={newAppointment.patient_id}
                    onChange={(e) =>
                      setNewAppointment({
                        ...newAppointment,
                        patient_id: e.target.value,
                      })
                    }
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      actualTheme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white'
                        : 'border-gray-300 bg-white text-gray-900'
                    }`}
                  >
                    <option value="">Select Patient</option>
                    {patients.map((patient: Patient) => (
                      <option key={patient.id} value={patient.user_id}>
                        {patient.first_name} {patient.last_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                    Doctor
                  </label>
                  <select
                    value={newAppointment.doctor_id}
                    onChange={(e) =>
                      setNewAppointment({
                        ...newAppointment,
                        doctor_id: e.target.value,
                      })
                    }
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      actualTheme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white'
                        : 'border-gray-300 bg-white text-gray-900'
                    }`}
                  >
                    <option value="">Select Doctor</option>
                    {doctors.map((doctor: Doctor) => (
                      <option key={doctor.id} value={doctor.id}>
                        {getDoctorName(doctor.id)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                    Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={newAppointment.appointment_date}
                    onChange={(e) =>
                      setNewAppointment({
                        ...newAppointment,
                        appointment_date: e.target.value,
                      })
                    }
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      actualTheme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white'
                        : 'border-gray-300 bg-white text-gray-900'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                    Type
                  </label>
                  <select
                    value={newAppointment.appointment_type}
                    onChange={(e) =>
                      setNewAppointment({
                        ...newAppointment,
                        appointment_type: e.target.value as
                          | 'online'
                          | 'offline',
                      })
                    }
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      actualTheme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white'
                        : 'border-gray-300 bg-white text-gray-900'
                    }`}
                  >
                    <option value="offline">🏥 In-Person</option>
                    <option value="online">📹 Online</option>
                  </select>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                    Notes
                  </label>
                  <textarea
                    value={newAppointment.notes}
                    onChange={(e) =>
                      setNewAppointment({
                        ...newAppointment,
                        notes: e.target.value,
                      })
                    }
                    rows={3}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      actualTheme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white placeholder-gray-400'
                        : 'border-gray-300 bg-white text-gray-900 placeholder-gray-500'
                    }`}
                    placeholder="Additional notes..."
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowCreateForm(false)}
                  className={`px-4 py-2 rounded-md transition-colors ${
                    actualTheme === 'dark'
                      ? 'bg-gray-600 text-gray-200 hover:bg-gray-500'
                      : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
                  }`}
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateAppointment}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Create Appointment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppointmentList;
