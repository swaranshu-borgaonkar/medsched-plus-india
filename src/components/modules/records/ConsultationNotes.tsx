import React, { useState, useEffect } from 'react';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import type { ConsultationNote } from '../../../types/database';
import Spinner from '../../common/Spinner';

/**
 * ConsultationNotes component
 * Enables doctors to record notes associated with an appointment.
 */
const ConsultationNotes: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const { data: notes, loading, refetch } = useRealTimeData<ConsultationNote>('consultation_notes');
  const { data: appointments } = useRealTimeData('appointments');
  const { data: patients } = useRealTimeData('patients');
  const { data: doctors } = useRealTimeData('doctors');
  
  const [newNote, setNewNote] = useState({
    appointment_id: '',
    doctor_id: profile?.user_id || '',
    note: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selectedAppointment, setSelectedAppointment] = useState<string>('');

  const handleCreateNote = async () => {
    try {
      if (!newNote.appointment_id || !newNote.note) {
        throw new Error('Appointment ID and note are required');
      }
      const insertData = {
        appointment_id: newNote.appointment_id,
        doctor_id: newNote.doctor_id || null,
        note: newNote.note,
      };
      const { error } = await supabase.from('consultation_notes').insert([insertData]);
      if (error) throw error;
      setSuccess('Note recorded successfully');
      setError(null);
      setNewNote({ appointment_id: '', doctor_id: profile?.user_id || '', note: '' });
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
        Consultation Notes
      </h1>
      {success && <div className="mb-4 p-3 bg-green-100 text-green-700 rounded-md">{success}</div>}
      {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md">{error}</div>}
      {(profile?.role === 'doctor' || profile?.role === 'admin' || profile?.role === 'nurse') && (
        <div className={`p-6 rounded-lg shadow-md mb-8 ${
          actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
        }`}>
          <h2 className={`text-lg font-semibold mb-4 ${
            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>📝 Add Consultation Note</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={`block text-sm font-medium mb-2 ${
                actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Select Appointment
              </label>
              <select
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  actualTheme === 'dark'
                    ? 'border-gray-600 bg-gray-700 text-white'
                    : 'border-gray-300 bg-white text-gray-900'
                }`}
                value={newNote.appointment_id}
                onChange={(e) => setNewNote({ ...newNote, appointment_id: e.target.value })}
              >
                <option value="">Choose an appointment...</option>
                {appointments?.map((apt: any) => {
                  const patient = patients?.find((p: any) => p.user_id === apt.patient_id);
                  return (
                    <option key={apt.id} value={apt.id}>
                      {patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown Patient'} - {new Date(apt.appointment_date).toLocaleDateString()}
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label className={`block text-sm font-medium mb-2 ${
                actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Note Type
              </label>
              <select className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                actualTheme === 'dark'
                  ? 'border-gray-600 bg-gray-700 text-white'
                  : 'border-gray-300 bg-white text-gray-900'
              }`}>
                <option>General Note</option>
                <option>Treatment Plan</option>
                <option>Follow-up</option>
                <option>Prescription</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className={`block text-sm font-medium mb-2 ${
                actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Consultation Notes
              </label>
              <textarea
                rows={4}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  actualTheme === 'dark'
                    ? 'border-gray-600 bg-gray-700 text-white placeholder-gray-400'
                    : 'border-gray-300 bg-white text-gray-900 placeholder-gray-500'
                }`}
                placeholder="Enter detailed consultation notes, observations, treatment recommendations..."
                value={newNote.note}
                onChange={(e) => setNewNote({ ...newNote, note: e.target.value })}
              />
            </div>
            <div className="md:col-span-2">
              <button 
                onClick={handleCreateNote} 
                className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-xl hover:shadow-lg transform hover:scale-[1.02] transition-all duration-200 font-medium disabled:opacity-50"
                disabled={!newNote.appointment_id || !newNote.note}
              >
                💾 Save Consultation Note
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Notes List */}
      <div className={`p-6 rounded-lg shadow-md ${
        actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
      }`}>
        <h2 className={`text-lg font-semibold mb-4 ${
          actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
        }`}>📋 Consultation Notes History</h2>
        
        {(!notes || notes.length === 0) ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📝</div>
            <h3 className={`text-lg font-semibold mb-2 ${
              actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>No Consultation Notes Found</h3>
            <p className={`mb-4 ${
              actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              No consultation notes have been recorded yet. Start by adding your first consultation note above.
            </p>
            <div className={`p-4 rounded-lg border ${
              actualTheme === 'dark' 
                ? 'bg-blue-900/20 border-blue-700' 
                : 'bg-blue-50 border-blue-200'
            }`}>
              <p className={`text-sm ${
                actualTheme === 'dark' ? 'text-blue-300' : 'text-blue-800'
              }`}>
                💡 <strong>Tip:</strong> Consultation notes help maintain detailed patient records and improve continuity of care.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {notes?.map((note: any) => {
              const appointment = appointments?.find((apt: any) => apt.id === note.appointment_id);
              const patient = appointment ? patients?.find((p: any) => p.user_id === appointment.patient_id) : null;
              const doctor = doctors?.find((d: any) => d.user_id === note.doctor_id);
              
              return (
                <div key={note.id} className={`border rounded-lg p-4 ${
                  actualTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'
                }`}>
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className={`font-semibold ${
                        actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>
                        Patient: {patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown Patient'}
                      </h3>
                      <p className={`text-sm ${
                        actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}>
                        Date: {appointment ? new Date(appointment.appointment_date).toLocaleDateString() : 'Unknown Date'}
                      </p>
                      <p className={`text-sm ${
                        actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}>
                        Doctor: {doctor ? `Dr. ${doctor.first_name} ${doctor.last_name}` : 'Unknown Doctor'}
                      </p>
                    </div>
                    <span className={`text-xs ${
                      actualTheme === 'dark' ? 'text-gray-500' : 'text-gray-500'
                    }`}>
                      {new Date(note.created_at).toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-3">
                    <p className={`whitespace-pre-wrap ${
                      actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-800'
                    }`}>{note.note}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default ConsultationNotes;