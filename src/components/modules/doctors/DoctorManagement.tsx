import React, { useState } from 'react';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import type { Doctor } from '../../../types/database';
import Spinner from '../../common/Spinner';

/**
 * DoctorManagement component
 * Allows admins and doctors to manage doctor profiles including specializations and qualifications.
 */
const DoctorManagement: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const { data: doctors, loading, refetch } = useRealTimeData<Doctor>('doctors');
  const [newDoctor, setNewDoctor] = useState({
    user_id: '',
    specialty: '',
    sub_specialty: '',
    license_number: '',
    experience_years: 0,
    consultation_fee: 0,
    bio: '',
    education: [''],
    certifications: [''],
    languages: ['en'],
    online_consultation_enabled: true,
    consultation_duration: 30,
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleCreateDoctor = async () => {
    try {
      if (!newDoctor.user_id || !newDoctor.specialty) {
        throw new Error('User ID and specialty are required');
      }
      const { error } = await supabase.from('doctors').insert([newDoctor]);
      if (error) throw error;
      setSuccess('Doctor profile created successfully');
      setError(null);
      setNewDoctor({
        user_id: '',
        specialty: '',
        sub_specialty: '',
        license_number: '',
        experience_years: 0,
        consultation_fee: 0,
        bio: '',
        education: [''],
        certifications: [''],
        languages: ['en'],
        online_consultation_enabled: true,
        consultation_duration: 30,
      });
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
      <div className="mb-6">
        <h1 className={`text-2xl font-bold ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Doctor Profiles</h1>
        <p className={actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>Manage doctors and their specialties</p>
      </div>
      {success && (
        <div className={`mb-4 p-3 rounded-md ${
          actualTheme === 'dark' 
            ? 'bg-green-900/50 text-green-200' 
            : 'bg-green-100 text-green-700'
        }`}>{success}</div>
      )}
      {error && (
        <div className={`mb-4 p-3 rounded-md ${
          actualTheme === 'dark' 
            ? 'bg-red-900/50 text-red-200' 
            : 'bg-red-100 text-red-700'
        }`}>{error}</div>
      )}
      {/* Create Doctor Form */}
      {(profile?.role === 'admin' || profile?.role === 'doctor') && (
        <div className={`p-4 rounded-lg shadow-md mb-8 ${
          actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
        }`}>
          <h2 className={`text-lg font-semibold mb-4 ${
            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>Add Doctor</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              className="input-field"
              placeholder="User ID"
              value={newDoctor.user_id}
              onChange={(e) => setNewDoctor({ ...newDoctor, user_id: e.target.value })}
            />
            <input
              className="input-field"
              placeholder="Specialty (e.g., Cardiology)"
              value={newDoctor.specialty}
              onChange={(e) => setNewDoctor({ ...newDoctor, specialty: e.target.value })}
            />
            <input
              className="input-field"
              placeholder="Sub-specialty (optional)"
              value={newDoctor.sub_specialty}
              onChange={(e) => setNewDoctor({ ...newDoctor, sub_specialty: e.target.value })}
            />
            <input
              className="input-field"
              placeholder="License Number"
              value={newDoctor.license_number}
              onChange={(e) => setNewDoctor({ ...newDoctor, license_number: e.target.value })}
            />
            <textarea
              className="input-field"
              placeholder="Bio/Description"
              value={newDoctor.bio}
              onChange={(e) => setNewDoctor({ ...newDoctor, bio: e.target.value })}
              rows={3}
            />
            <input
              type="number"
              className="input-field"
              placeholder="Consultation Duration (minutes)"
              value={newDoctor.consultation_duration}
              onChange={(e) => setNewDoctor({ ...newDoctor, consultation_duration: Number(e.target.value) })}
            />
            <input
              type="number"
              className="input-field"
              placeholder="Consultation Fee"
              value={newDoctor.consultation_fee}
              onChange={(e) => setNewDoctor({ ...newDoctor, consultation_fee: Number(e.target.value) })}
            />
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="online_consultation"
                checked={newDoctor.online_consultation_enabled}
                onChange={(e) => setNewDoctor({ ...newDoctor, online_consultation_enabled: e.target.checked })}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label htmlFor="online_consultation" className={`text-sm ${
                actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Enable Online Consultations
              </label>
            </div>
            <input
              type="number"
              className="input-field"
              placeholder="Experience Years"
              value={newDoctor.experience_years}
              onChange={(e) => setNewDoctor({ ...newDoctor, experience_years: Number(e.target.value) })}
            />
          </div>
          <button onClick={handleCreateDoctor} className="btn-primary mt-4">
            Create Doctor
          </button>
        </div>
      )}
      {/* Doctor List */}
      <div className={`p-4 rounded-lg shadow-md ${
        actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
      }`}>
        <h2 className={`text-lg font-semibold mb-4 ${
          actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
        }`}>All Doctors</h2>
        <div className="overflow-x-auto">
          <table className={`min-w-full divide-y ${
            actualTheme === 'dark' ? 'divide-gray-700' : 'divide-gray-200'
          }`}>
            <thead className={actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}>
              <tr>
                <th className={`px-3 py-2 text-left text-xs font-medium uppercase ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                }`}>ID</th>
                <th className={`px-3 py-2 text-left text-xs font-medium uppercase ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                }`}>User ID</th>
                <th className={`px-3 py-2 text-left text-xs font-medium uppercase ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                }`}>Specialty</th>
                <th className={`px-3 py-2 text-left text-xs font-medium uppercase ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                }`}>Experience</th>
                <th className={`px-3 py-2 text-left text-xs font-medium uppercase ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                }`}>Fee</th>
                <th className={`px-3 py-2 text-left text-xs font-medium uppercase ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                }`}>Rating</th>
                <th className={`px-3 py-2 text-left text-xs font-medium uppercase ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                }`}>Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${
              actualTheme === 'dark' ? 'divide-gray-700' : 'divide-gray-200'
            }`}>
              {doctors?.map((doc) => (
                <tr key={doc.id}>
                  <td className={`px-3 py-2 text-sm ${
                    actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>{doc.id}</td>
                  <td className={`px-3 py-2 text-sm ${
                    actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>{doc.user_id}</td>
                  <td className={`px-3 py-2 text-sm ${
                    actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>
                    <div>{doc.specialty}</div>
                    {doc.sub_specialty && (
                      <div className={`text-xs ${
                        actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                      }`}>{doc.sub_specialty}</div>
                    )}
                  </td>
                  <td className={`px-3 py-2 text-sm ${
                    actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>{doc.experience_years} years</td>
                  <td className={`px-3 py-2 text-sm ${
                    actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>₹{doc.consultation_fee}</td>
                  <td className={`px-3 py-2 text-sm ${
                    actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>
                    {doc.rating ? `${doc.rating} ⭐ (${doc.total_reviews})` : 'No rating'}
                  </td>
                  <td className="px-3 py-2 text-sm">
                    <button
                      onClick={() => alert(`Viewing profile for Dr. ${doc.specialty} (ID: ${doc.user_id})`)}
                      className={`${
                        actualTheme === 'dark' 
                          ? 'text-blue-400 hover:text-blue-300' 
                          : 'text-blue-600 hover:text-blue-900'
                      }`}
                    >
                      View Profile
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default DoctorManagement;