import React, { useState } from 'react';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import type { Waitlist } from '../../../types/database';
import Spinner from '../../common/Spinner';

/**
 * WaitlistManagement component
 * Receptionists and nurses can manage appointment waitlists.
 */
const WaitlistManagement: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const { data: waitlist, loading, refetch } = useRealTimeData<Waitlist>('waitlists');
  const [newEntry, setNewEntry] = useState({
    patient_id: '',
    appointment_type: '',
    requested_time: '',
    notes: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleCreateEntry = async () => {
    try {
      if (!newEntry.patient_id || !newEntry.appointment_type || !newEntry.requested_time) {
        throw new Error('Patient, appointment type and time are required');
      }
      const insertData = {
        patient_id: newEntry.patient_id,
        appointment_type: newEntry.appointment_type,
        requested_time: newEntry.requested_time,
        notes: newEntry.notes || null,
      };
      const { error } = await supabase.from('waitlists').insert([insertData]);
      if (error) throw error;
      setSuccess('Patient added to waitlist');
      setError(null);
      setNewEntry({ patient_id: '', appointment_type: '', requested_time: '', notes: '' });
      refetch();
    } catch (err: any) {
      setError(err.message);
      setSuccess(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className={`text-3xl font-bold mb-6 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
        Waitlist Management
      </h1>
      {success && <div className={`mb-4 p-3 rounded-md ${
        actualTheme === 'dark' ? 'bg-green-900/20 text-green-300' : 'bg-green-100 text-green-700'
      }`}>{success}</div>}
      {error && <div className={`mb-4 p-3 rounded-md ${
        actualTheme === 'dark' ? 'bg-red-900/20 text-red-300' : 'bg-red-100 text-red-700'
      }`}>{error}</div>}
      {(profile?.role === 'receptionist' || profile?.role === 'nurse') && (
        <div className={`p-4 rounded-lg shadow-md mb-8 ${
          actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
        }`}>
          <h2 className={`text-lg font-semibold mb-4 ${
            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>Add to Waitlist</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              className="input-field"
              placeholder="Patient ID"
              value={newEntry.patient_id}
              onChange={(e) => setNewEntry({ ...newEntry, patient_id: e.target.value })}
            />
            <input
              className="input-field"
              placeholder="Appointment Type (e.g. general, dental)"
              value={newEntry.appointment_type}
              onChange={(e) => setNewEntry({ ...newEntry, appointment_type: e.target.value })}
            />
            <input
              type="datetime-local"
              className="input-field md:col-span-2"
              placeholder="Requested Time"
              value={newEntry.requested_time}
              onChange={(e) => setNewEntry({ ...newEntry, requested_time: e.target.value })}
            />
            <textarea
              className="input-field md:col-span-2"
              placeholder="Notes"
              value={newEntry.notes}
              onChange={(e) => setNewEntry({ ...newEntry, notes: e.target.value })}
            />
          </div>
          <button onClick={handleCreateEntry} className="btn-primary mt-4">
            Add Entry
          </button>
        </div>
      )}
      {/* Waitlist entries */}
      <div className={`p-4 rounded-lg shadow-md ${
        actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
      }`}>
        <h2 className={`text-lg font-semibold mb-4 ${
          actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
        }`}>Current Waitlist</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className={actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}>
              <tr>
                <th className={`px-3 py-2 text-left text-xs font-medium uppercase ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                }`}>ID</th>
                <th className={`px-3 py-2 text-left text-xs font-medium uppercase ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                }`}>Patient</th>
                <th className={`px-3 py-2 text-left text-xs font-medium uppercase ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                }`}>Type</th>
                <th className={`px-3 py-2 text-left text-xs font-medium uppercase ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                }`}>Requested</th>
                <th className={`px-3 py-2 text-left text-xs font-medium uppercase ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                }`}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {waitlist?.map((wl) => (
                <tr key={wl.id}>
                  <td className={`px-3 py-2 text-sm ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                  }`}>{wl.id}</td>
                  <td className={`px-3 py-2 text-sm ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                  }`}>{wl.patient_id}</td>
                  <td className={`px-3 py-2 text-sm ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                  }`}>{wl.appointment_type}</td>
                  <td className={`px-3 py-2 text-sm ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                  }`}>{wl.requested_time}</td>
                  <td className={`px-3 py-2 text-sm capitalize ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                  }`}>{wl.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default WaitlistManagement;