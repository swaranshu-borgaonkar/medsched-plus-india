import React, { useState } from 'react';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import type { VaccinationRecord } from '../../../types/database';
import Spinner from '../../common/Spinner';

/**
 * VaccinationRecords component
 * Allows clinicians to record and view patient vaccination history.
 */
const VaccinationRecords: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const { data: records, loading, refetch } = useRealTimeData<VaccinationRecord>('vaccination_records');
  const [newRecord, setNewRecord] = useState({
    patient_id: '',
    vaccine_name: '',
    dose_number: 1,
    date_administered: '',
    next_due_date: '',
    facility_id: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleCreateRecord = async () => {
    try {
      if (!newRecord.patient_id || !newRecord.vaccine_name || !newRecord.date_administered) {
        throw new Error('Patient, vaccine name and administration date are required');
      }
      const insertData = {
        patient_id: newRecord.patient_id,
        vaccine_name: newRecord.vaccine_name,
        dose_number: newRecord.dose_number,
        date_administered: newRecord.date_administered,
        next_due_date: newRecord.next_due_date || null,
        facility_id: newRecord.facility_id || null,
      };
      const { error } = await supabase.from('vaccination_records').insert([insertData]);
      if (error) throw error;
      setSuccess('Vaccination record added');
      setError(null);
      setNewRecord({ patient_id: '', vaccine_name: '', dose_number: 1, date_administered: '', next_due_date: '', facility_id: '' });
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
        Vaccination Records
      </h1>
      {success && <div className="mb-4 p-3 bg-green-100 text-green-700 rounded-md">{success}</div>}
      {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md">{error}</div>}
      {(profile?.role === 'doctor' || profile?.role === 'nurse') && (
        <div className={`p-4 rounded-lg shadow-md mb-8 ${
          actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
        }`}>
          <h2 className={`text-lg font-semibold mb-4 ${
            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>Add Vaccination Record</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              className="input-field"
              placeholder="Patient ID"
              value={newRecord.patient_id}
              onChange={(e) => setNewRecord({ ...newRecord, patient_id: e.target.value })}
            />
            <input
              className="input-field"
              placeholder="Vaccine Name"
              value={newRecord.vaccine_name}
              onChange={(e) => setNewRecord({ ...newRecord, vaccine_name: e.target.value })}
            />
            <input
              type="number"
              className="input-field"
              placeholder="Dose Number"
              value={newRecord.dose_number}
              onChange={(e) => setNewRecord({ ...newRecord, dose_number: Number(e.target.value) })}
            />
            <input
              type="date"
              className="input-field"
              placeholder="Date Administered"
              value={newRecord.date_administered}
              onChange={(e) => setNewRecord({ ...newRecord, date_administered: e.target.value })}
            />
            <input
              type="date"
              className="input-field"
              placeholder="Next Due Date"
              value={newRecord.next_due_date}
              onChange={(e) => setNewRecord({ ...newRecord, next_due_date: e.target.value })}
            />
            <input
              className="input-field"
              placeholder="Facility ID (optional)"
              value={newRecord.facility_id}
              onChange={(e) => setNewRecord({ ...newRecord, facility_id: e.target.value })}
            />
          </div>
          <button onClick={handleCreateRecord} className="btn-primary mt-4">
            Add Record
          </button>
        </div>
      )}
      {/* Records List */}
      <div className={`p-4 rounded-lg shadow-md ${
        actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
      }`}>
        <h2 className={`text-lg font-semibold mb-4 ${
          actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
        }`}>Existing Vaccinations</h2>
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
                }`}>Vaccine</th>
                <th className={`px-3 py-2 text-left text-xs font-medium uppercase ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                }`}>Dose</th>
                <th className={`px-3 py-2 text-left text-xs font-medium uppercase ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                }`}>Administered</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {records?.map((vr) => (
                <tr key={vr.id}>
                  <td className={`px-3 py-2 text-sm ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                  }`}>{vr.id}</td>
                  <td className={`px-3 py-2 text-sm ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                  }`}>{vr.patient_id}</td>
                  <td className={`px-3 py-2 text-sm ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                  }`}>{vr.vaccine_name}</td>
                  <td className={`px-3 py-2 text-sm ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                  }`}>{vr.dose_number}</td>
                  <td className={`px-3 py-2 text-sm ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                  }`}>{vr.date_administered}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default VaccinationRecords;