import React, { useState } from 'react';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import type { FamilyMember } from '../../../types/database';
import Spinner from '../../common/Spinner';

/**
 * FamilyMembers component
 * Manage patient family members and emergency contacts.
 */
const FamilyMembers: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const { data: members, loading, refetch } = useRealTimeData<FamilyMember>('family_members');
  const [newMember, setNewMember] = useState({
    patient_id: '',
    name: '',
    relationship: '',
    contact: '',
    age: 0,
    health_info: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleCreateMember = async () => {
    try {
      if (!newMember.patient_id || !newMember.name || !newMember.relationship) {
        throw new Error('Patient ID, name and relationship are required');
      }
      const insertData = {
        patient_id: newMember.patient_id,
        name: newMember.name,
        relationship: newMember.relationship,
        contact: newMember.contact || null,
        age: newMember.age || null,
        health_info: newMember.health_info || null,
      };
      const { error } = await supabase.from('family_members').insert([insertData]);
      if (error) throw error;
      setSuccess('Family member added');
      setError(null);
      setNewMember({ patient_id: '', name: '', relationship: '', contact: '', age: 0, health_info: '' });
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
      <h1 className={`text-2xl font-bold mb-6 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Family Members</h1>
      {success && <div className="mb-4 p-3 bg-green-100 text-green-700 rounded-md">{success}</div>}
      {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md">{error}</div>}
      {(profile?.role === 'doctor' || profile?.role === 'admin') && (
        <div className="bg-white p-4 rounded-lg shadow-md mb-8">
          <h2 className="text-lg font-semibold mb-4">Add Family Member</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              className="input-field"
              placeholder="Patient ID"
              value={newMember.patient_id}
              onChange={(e) => setNewMember({ ...newMember, patient_id: e.target.value })}
            />
            <input
              className="input-field"
              placeholder="Name"
              value={newMember.name}
              onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
            />
            <input
              className="input-field"
              placeholder="Relationship"
              value={newMember.relationship}
              onChange={(e) => setNewMember({ ...newMember, relationship: e.target.value })}
            />
            <input
              className="input-field"
              placeholder="Contact"
              value={newMember.contact}
              onChange={(e) => setNewMember({ ...newMember, contact: e.target.value })}
            />
            <input
              type="number"
              className="input-field"
              placeholder="Age"
              value={newMember.age}
              onChange={(e) => setNewMember({ ...newMember, age: Number(e.target.value) })}
            />
            <textarea
              className="input-field md:col-span-2"
              placeholder="Health Info"
              value={newMember.health_info}
              onChange={(e) => setNewMember({ ...newMember, health_info: e.target.value })}
            />
          </div>
          <button onClick={handleCreateMember} className="btn-primary mt-4">
            Add Member
          </button>
        </div>
      )}
      {/* Members List */}
      <div className="bg-white p-4 rounded-lg shadow-md">
        <h2 className="text-lg font-semibold mb-4">Existing Members</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Patient</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Relationship</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {members?.map((fm) => (
                <tr key={fm.id}>
                  <td className="px-3 py-2 text-sm text-gray-900">{fm.id}</td>
                  <td className="px-3 py-2 text-sm text-gray-900">{fm.patient_id}</td>
                  <td className="px-3 py-2 text-sm text-gray-900">{fm.name}</td>
                  <td className="px-3 py-2 text-sm text-gray-900">{fm.relationship}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default FamilyMembers;