import React, { useState } from 'react';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import type { StaffSchedule, TrainingRecord } from '../../../types/database';
import Spinner from '../../common/Spinner';

/**
 * StaffManagement component
 * Admins can schedule staff shifts and record training activities.
 */
const StaffManagement: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const { data: schedules, loading: schedulesLoading, refetch: refetchSchedules } = useRealTimeData<StaffSchedule>('staff_schedules');
  const { data: trainings, loading: trainingsLoading, refetch: refetchTrainings } = useRealTimeData<TrainingRecord>('training_records');
  const [newSchedule, setNewSchedule] = useState({
    staff_id: '',
    work_date: '',
    shift_start: '',
    shift_end: '',
    department: '',
  });
  const [newTraining, setNewTraining] = useState({
    staff_id: '',
    training_name: '',
    training_date: '',
    status: 'pending',
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleCreateSchedule = async () => {
    try {
      if (!newSchedule.staff_id || !newSchedule.work_date || !newSchedule.shift_start || !newSchedule.shift_end) {
        throw new Error('Staff ID, date and shift timings are required');
      }
      const insertData = { ...newSchedule };
      const { error } = await supabase.from('staff_schedules').insert([insertData]);
      if (error) throw error;
      setSuccess('Schedule created');
      setError(null);
      setNewSchedule({ staff_id: '', work_date: '', shift_start: '', shift_end: '', department: '' });
      refetchSchedules();
    } catch (err: any) {
      setError(err.message);
      setSuccess(null);
    }
  };

  const handleCreateTraining = async () => {
    try {
      if (!newTraining.staff_id || !newTraining.training_name || !newTraining.training_date) {
        throw new Error('Staff ID, training name and date are required');
      }
      const insertData = { ...newTraining };
      const { error } = await supabase.from('training_records').insert([insertData]);
      if (error) throw error;
      setSuccess('Training record created');
      setError(null);
      setNewTraining({ staff_id: '', training_name: '', training_date: '', status: 'pending' });
      refetchTrainings();
    } catch (err: any) {
      setError(err.message);
      setSuccess(null);
    }
  };

  if (schedulesLoading || trainingsLoading) {
    return (
      <div className="flex justify-center py-8">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className={`text-2xl font-bold mb-6 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Staff Management</h1>
      {success && <div className={`mb-4 p-3 ${actualTheme === 'dark' ? 'bg-green-800 text-green-200' : 'bg-green-100 text-green-700'} rounded-md`}>{success}</div>}
      {error && <div className={`mb-4 p-3 ${actualTheme === 'dark' ? 'bg-red-800 text-red-200' : 'bg-red-100 text-red-700'} rounded-md`}>{error}</div>}
      {profile?.role === 'admin' && (
        <div className="space-y-8 mb-8">
          {/* Schedule form */}
          <div className={`${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'} p-4 rounded-lg shadow-md`}>
            <h2 className={`text-lg font-semibold mb-4 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Create Schedule</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                className="input-field"
                placeholder="Staff ID"
                value={newSchedule.staff_id}
                onChange={(e) => setNewSchedule({ ...newSchedule, staff_id: e.target.value })}
              />
              <input
                type="date"
                className="input-field"
                placeholder="Work Date"
                value={newSchedule.work_date}
                onChange={(e) => setNewSchedule({ ...newSchedule, work_date: e.target.value })}
              />
              <input
                type="time"
                className="input-field"
                placeholder="Shift Start"
                value={newSchedule.shift_start}
                onChange={(e) => setNewSchedule({ ...newSchedule, shift_start: e.target.value })}
              />
              <input
                type="time"
                className="input-field"
                placeholder="Shift End"
                value={newSchedule.shift_end}
                onChange={(e) => setNewSchedule({ ...newSchedule, shift_end: e.target.value })}
              />
              <input
                className="input-field md:col-span-2"
                placeholder="Department"
                value={newSchedule.department}
                onChange={(e) => setNewSchedule({ ...newSchedule, department: e.target.value })}
              />
            </div>
            <button onClick={handleCreateSchedule} className="btn-primary mt-4">
              Create Schedule
            </button>
          </div>
          {/* Training form */}
          <div className={`${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'} p-4 rounded-lg shadow-md`}>
            <h2 className={`text-lg font-semibold mb-4 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Record Training</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                className="input-field"
                placeholder="Staff ID"
                value={newTraining.staff_id}
                onChange={(e) => setNewTraining({ ...newTraining, staff_id: e.target.value })}
              />
              <input
                className="input-field"
                placeholder="Training Name"
                value={newTraining.training_name}
                onChange={(e) => setNewTraining({ ...newTraining, training_name: e.target.value })}
              />
              <input
                type="date"
                className="input-field"
                placeholder="Training Date"
                value={newTraining.training_date}
                onChange={(e) => setNewTraining({ ...newTraining, training_date: e.target.value })}
              />
              <select
                className="input-field"
                value={newTraining.status}
                onChange={(e) => setNewTraining({ ...newTraining, status: e.target.value })}
              >
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <button onClick={handleCreateTraining} className="btn-primary mt-4">
              Record Training
            </button>
          </div>
        </div>
      )}
      {/* Schedules and Trainings lists */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className={`${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'} p-4 rounded-lg shadow-md`}>
          <h2 className={`text-lg font-semibold mb-4 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Schedules</h2>
          <div className="overflow-x-auto">
            <table className={`min-w-full divide-y ${actualTheme === 'dark' ? 'divide-gray-600' : 'divide-gray-200'}`}>
              <thead className={`${actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}`}>
                <tr>
                  <th className={`px-3 py-2 text-left text-xs font-medium ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} uppercase`}>ID</th>
                  <th className={`px-3 py-2 text-left text-xs font-medium ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} uppercase`}>Staff</th>
                  <th className={`px-3 py-2 text-left text-xs font-medium ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} uppercase`}>Date</th>
                  <th className={`px-3 py-2 text-left text-xs font-medium ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} uppercase`}>Shift</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${actualTheme === 'dark' ? 'divide-gray-600' : 'divide-gray-200'}`}>
                {schedules?.map((sc) => (
                  <tr key={sc.id}>
                    <td className={`px-3 py-2 text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{sc.id}</td>
                    <td className={`px-3 py-2 text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{sc.staff_id}</td>
                    <td className={`px-3 py-2 text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{sc.work_date}</td>
                    <td className={`px-3 py-2 text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                      {sc.shift_start} - {sc.shift_end}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className={`${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'} p-4 rounded-lg shadow-md`}>
          <h2 className={`text-lg font-semibold mb-4 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Training Records</h2>
          <div className="overflow-x-auto">
            <table className={`min-w-full divide-y ${actualTheme === 'dark' ? 'divide-gray-600' : 'divide-gray-200'}`}>
              <thead className={`${actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}`}>
                <tr>
                  <th className={`px-3 py-2 text-left text-xs font-medium ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} uppercase`}>ID</th>
                  <th className={`px-3 py-2 text-left text-xs font-medium ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} uppercase`}>Staff</th>
                  <th className={`px-3 py-2 text-left text-xs font-medium ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} uppercase`}>Training</th>
                  <th className={`px-3 py-2 text-left text-xs font-medium ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} uppercase`}>Date</th>
                  <th className={`px-3 py-2 text-left text-xs font-medium ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} uppercase`}>Status</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${actualTheme === 'dark' ? 'divide-gray-600' : 'divide-gray-200'}`}>
                {trainings?.map((tr) => (
                  <tr key={tr.id}>
                    <td className={`px-3 py-2 text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{tr.id}</td>
                    <td className={`px-3 py-2 text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{tr.staff_id}</td>
                    <td className={`px-3 py-2 text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{tr.training_name}</td>
                    <td className={`px-3 py-2 text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{tr.training_date}</td>
                    <td className={`px-3 py-2 text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'} capitalize`}>{tr.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StaffManagement;