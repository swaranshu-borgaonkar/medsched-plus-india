import React, { useState } from 'react';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import type { TreatmentPlan } from '../../../types/database';
import Spinner from '../../common/Spinner';

/**
 * TreatmentPlans component
 * Doctors can create and view treatment plans for patients.
 */
const TreatmentPlans: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const { data: plans, loading, refetch } = useRealTimeData<TreatmentPlan>('treatment_plans');
  const [newPlan, setNewPlan] = useState({
    patient_id: '',
    doctor_id: profile?.user_id || '',
    plan_name: '',
    description: '',
    start_date: '',
    end_date: '',
    medications: '',
    status: 'active' as TreatmentPlan['status'],
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleCreatePlan = async () => {
    try {
      if (!newPlan.patient_id || !newPlan.plan_name) {
        throw new Error('Patient ID and plan name are required');
      }
      const insertData = {
        patient_id: newPlan.patient_id,
        doctor_id: newPlan.doctor_id || null,
        plan_name: newPlan.plan_name,
        description: newPlan.description,
        start_date: newPlan.start_date || null,
        end_date: newPlan.end_date || null,
        medications: newPlan.medications
          ? newPlan.medications.split(',').map((m) => m.trim()).filter((m) => m)
          : null,
        status: newPlan.status,
      };
      const { error } = await supabase.from('treatment_plans').insert([insertData]);
      if (error) throw error;
      setSuccess('Treatment plan created successfully');
      setError(null);
      setNewPlan({ patient_id: '', doctor_id: profile?.user_id || '', plan_name: '', description: '', start_date: '', end_date: '', medications: '', status: 'active' });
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
      <h1 className={`text-2xl font-bold mb-6 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Treatment Plans</h1>
      {success && <div className="mb-4 p-3 bg-green-100 text-green-700 rounded-md">{success}</div>}
      {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md">{error}</div>}
      {profile?.role === 'doctor' && (
        <div className="bg-white p-4 rounded-lg shadow-md mb-8">
          <h2 className="text-lg font-semibold mb-4">Create Treatment Plan</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              className="input-field"
              placeholder="Patient ID"
              value={newPlan.patient_id}
              onChange={(e) => setNewPlan({ ...newPlan, patient_id: e.target.value })}
            />
            <input
              className="input-field"
              placeholder="Plan Name"
              value={newPlan.plan_name}
              onChange={(e) => setNewPlan({ ...newPlan, plan_name: e.target.value })}
            />
            <input
              type="date"
              className="input-field"
              placeholder="Start Date"
              value={newPlan.start_date}
              onChange={(e) => setNewPlan({ ...newPlan, start_date: e.target.value })}
            />
            <input
              type="date"
              className="input-field"
              placeholder="End Date"
              value={newPlan.end_date}
              onChange={(e) => setNewPlan({ ...newPlan, end_date: e.target.value })}
            />
            <input
              className="input-field"
              placeholder="Medications (comma-separated)"
              value={newPlan.medications}
              onChange={(e) => setNewPlan({ ...newPlan, medications: e.target.value })}
            />
            <textarea
              className="input-field md:col-span-2"
              placeholder="Description"
              value={newPlan.description}
              onChange={(e) => setNewPlan({ ...newPlan, description: e.target.value })}
            />
          </div>
          <button onClick={handleCreatePlan} className="btn-primary mt-4">
            Create Plan
          </button>
        </div>
      )}
      {/* Plans List */}
      <div className="bg-white p-4 rounded-lg shadow-md">
        <h2 className="text-lg font-semibold mb-4">Existing Plans</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Patient</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Plan</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {plans?.map((plan) => (
                <tr key={plan.id}>
                  <td className="px-3 py-2 text-sm text-gray-900">{plan.id}</td>
                  <td className="px-3 py-2 text-sm text-gray-900">{plan.patient_id}</td>
                  <td className="px-3 py-2 text-sm text-gray-900">{plan.plan_name}</td>
                  <td className="px-3 py-2 text-sm text-gray-900 capitalize">{plan.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default TreatmentPlans;