import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { TABLES } from '../../../lib/constants';
import { Patient, Appointment } from '../../../types/database';
import { Spinner, InlineSpinner } from '../../common';
import { supabase, handleSupabaseError } from '../../../lib/supabase';

// Patient List Component (enhanced from your original placeholder)
const PatientList: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [showPatientDetails, setShowPatientDetails] = useState(false);
  const [ageFilter, setAgeFilter] = useState('all');
  const [newPatient, setNewPatient] = useState({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    phone: '',
    email: '',
    address: '',
    emergency_contact: '',
    abha_id: '',
    medical_history: '',
    insurance_details: ''
  });

  // Real-time data for patients (exactly as used in Dashboard)
  const { data: patients, loading: patientsLoading, refetch } = useRealTimeData(TABLES.PATIENTS);
  const { data: appointments } = useRealTimeData(TABLES.APPOINTMENTS);

  // Calculate age from date of birth
  const calculateAge = (dateOfBirth: string) => {
    if (!dateOfBirth) return 'N/A';
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  // Filter patients based on search and age
  const filteredPatients = patients.filter((patient: Patient) => {
    const matchesSearch = searchTerm === '' || 
      patient.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.phone?.includes(searchTerm) ||
      patient.abha_id?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const age = calculateAge(patient.date_of_birth || '');
    const matchesAge = ageFilter === 'all' || 
      (ageFilter === 'child' && typeof age === 'number' && age < 18) ||
      (ageFilter === 'adult' && typeof age === 'number' && age >= 18 && age < 65) ||
      (ageFilter === 'senior' && typeof age === 'number' && age >= 65);
    
    return matchesSearch && matchesAge;
  });

  // Get patient appointments count
  const getPatientAppointmentCount = (patientId: string) => {
    return appointments.filter((apt: Appointment) => apt.patient_id === patientId).length;
  };

  // Handle create patient
  const handleCreatePatient = async () => {
    try {
      const {
        first_name,
        last_name,
        date_of_birth,
        phone,
        email,
        address,
        emergency_contact,
        abha_id,
        medical_history,
        insurance_details,
      } = newPatient;
      // Validate required fields
      if (!first_name || !last_name || !phone) {
        alert('Please provide first name, last name and phone number');
        return;
      }
      // Build payload according to database schema
      const patientData: any = {
        user_id: profile?.user_id ?? null,
        first_name,
        last_name,
        date_of_birth: date_of_birth || null,
        phone,
        email: email || null,
        address: address ? { full_address: address } : null,
        emergency_contact_name: emergency_contact || null,
        emergency_contact_phone: emergency_contact || null,
        emergency_contact_relation: null,
        abha_id: abha_id || null,
        medical_history: medical_history || null,
        insurance_provider: insurance_details || null,
        created_at: new Date().toISOString(),
      };
      const { error } = await supabase.from('patients').insert([patientData]);
      if (error) throw error;
      setShowCreateForm(false);
      setNewPatient({
        first_name: '',
        last_name: '',
        date_of_birth: '',
        phone: '',
        email: '',
        address: '',
        emergency_contact: '',
        abha_id: '',
        medical_history: '',
        insurance_details: '',
      });
      refetch();
    } catch (error: any) {
      console.error('Error creating patient:', error);
      alert(handleSupabaseError(error));
    }
  };

  // View patient details
  const viewPatientDetails = (patient: Patient) => {
    setSelectedPatient(patient);
    setShowPatientDetails(true);
  };

  if (patientsLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <InlineSpinner text="Loading patients..." />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className={`text-2xl font-bold flex items-center ${
              actualTheme === 'dark' 
                ? 'bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent' 
                : 'text-gray-900'
            }`}>
              <span className="mr-3">👥</span>
              Patient Management
            </h1>
            <p className={`mt-1 ${
              actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'
            }`}>
              Comprehensive patient records with ABHA integration
            </p>
          </div>
          
          {(profile?.role === 'doctor' || profile?.role === 'admin' || profile?.role === 'nurse' || profile?.role === 'receptionist') && (
            <button
              onClick={() => setShowCreateForm(true)}
              className={`px-6 py-3 rounded-xl hover:shadow-lg transform hover:scale-[1.02] transition-all duration-200 font-medium text-white ${actualTheme === 'dark' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-blue-600 hover:bg-blue-700'}`}
            >
              + Add Patient
            </button>
          )}
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-blue-900/30 to-cyan-900/30 border-blue-700' 
            : 'bg-gradient-to-br from-blue-50 to-cyan-50 border-blue-200'
        }`}>
          <div className={`text-2xl font-bold ${
            actualTheme === 'dark' ? 'text-blue-400' : 'text-blue-600'
          }`}>{patients.length}</div>
          <div className={`text-sm ${
            actualTheme === 'dark' ? 'text-blue-300' : 'text-blue-600'
          }`}>Total Patients</div>
        </div>
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-green-900/30 to-emerald-900/30 border-green-700' 
            : 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-200'
        }`}>
          <div className={`text-2xl font-bold ${
            actualTheme === 'dark' ? 'text-green-400' : 'text-green-600'
          }`}>
            {patients.filter((p: Patient) => {
              const age = calculateAge(p.date_of_birth || '');
              return typeof age === 'number' && age < 18;
            }).length}
          </div>
          <div className={`text-sm ${
            actualTheme === 'dark' ? 'text-green-300' : 'text-green-600'
          }`}>Children (&lt;18)</div>
        </div>
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-purple-900/30 to-purple-800/30 border-purple-700' 
            : 'bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200'
        }`}>
          <div className={`text-2xl font-bold ${
            actualTheme === 'dark' ? 'text-purple-400' : 'text-purple-600'
          }`}>
            {patients.filter((p: Patient) => {
              const age = calculateAge(p.date_of_birth || '');
              return typeof age === 'number' && age >= 18 && age < 65;
            }).length}
          </div>
          <div className={`text-sm ${
            actualTheme === 'dark' ? 'text-purple-300' : 'text-purple-600'
          }`}>Adults (18-64)</div>
        </div>
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-orange-900/30 to-orange-800/30 border-orange-700' 
            : 'bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200'
        }`}>
          <div className={`text-2xl font-bold ${
            actualTheme === 'dark' ? 'text-orange-400' : 'text-orange-600'
          }`}>
            {patients.filter((p: Patient) => {
              const age = calculateAge(p.date_of_birth || '');
              return typeof age === 'number' && age >= 65;
            }).length}
          </div>
          <div className={`text-sm ${
            actualTheme === 'dark' ? 'text-orange-300' : 'text-orange-600'
          }`}>Seniors (65+)</div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className={`p-6 rounded-lg shadow-md mb-8 ${
        actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div className="flex items-center space-x-4">
            <div>
              <label className={`block text-sm font-medium mb-1 ${
                actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Filter by Age Group
              </label>
              <select
                value={ageFilter}
                onChange={(e) => setAgeFilter(e.target.value)}
                className={`px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  actualTheme === 'dark'
                    ? 'border-gray-600 bg-gray-700 text-white'
                    : 'border-gray-300 bg-white text-gray-900'
                }`}
              >
                <option value="all">All Ages</option>
                <option value="child">Children (&lt;18)</option>
                <option value="adult">Adults (18-64)</option>
                <option value="senior">Seniors (65+)</option>
              </select>
            </div>
          </div>
          
          <div>
            <label className={`block text-sm font-medium mb-1 ${
              actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}>
              Search Patients
            </label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, phone, or ABHA ID..."
              className={`px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                actualTheme === 'dark'
                  ? 'border-gray-600 bg-gray-700 text-white placeholder-gray-400'
                  : 'border-gray-300 bg-white text-gray-900 placeholder-gray-500'
              }`}
            />
          </div>
        </div>
      </div>

      {/* Patients List */}
      <div className={`rounded-lg shadow-md overflow-hidden ${
        actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
      }`}>
        {filteredPatients.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">👥</div>
            <h3 className={`text-lg font-semibold mb-2 ${
              actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>No Patients Found</h3>
            <p className={`mb-4 ${
              actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'
            }`}>
              {patients.length === 0 
                ? "No patients have been registered yet." 
                : "No patients match your current filters."
              }
            </p>
            {(profile?.role === 'doctor' || profile?.role === 'admin' || profile?.role === 'nurse' || profile?.role === 'receptionist') && (
              <button
                onClick={() => setShowCreateForm(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                Add First Patient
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
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                  }`}>
                    Patient Info
                  </th>
                  <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                  }`}>
                    Age
                  </th>
                  <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                  }`}>
                    Contact
                  </th>
                  <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                  }`}>
                    ABHA ID
                  </th>
                  <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                  }`}>
                    Appointments
                  </th>
                  <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                  }`}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className={`divide-y ${
                actualTheme === 'dark' 
                  ? 'bg-gray-800 divide-gray-700' 
                  : 'bg-white divide-gray-200'
              }`}>
                {filteredPatients.map((patient: Patient) => (
                  <tr key={patient.id} className={`${
                    actualTheme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-50'
                  }`}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-medium">
                            {patient.first_name?.charAt(0)}{patient.last_name?.charAt(0)}
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className={`text-sm font-medium ${
                            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>
                            {patient.first_name} {patient.last_name}
                          </div>
                          <div className={`text-sm ${
                            actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                          }`}>
                            Registered: {new Date(patient.created_at).toLocaleDateString('en-IN')}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className={`text-sm ${
                        actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>
                        {calculateAge(patient.date_of_birth || '')} years
                      </div>
                      <div className={`text-sm ${
                        actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                      }`}>
                        {patient.date_of_birth ? new Date(patient.date_of_birth).toLocaleDateString('en-IN') : 'DOB not set'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className={`text-sm ${
                        actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>{patient.phone}</div>
                      <div className={`text-sm ${
                        actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                      }`}>{patient.email || 'No email'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm">
                        {patient.abha_id ? (
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            actualTheme === 'dark' 
                              ? 'bg-green-900 text-green-200' 
                              : 'bg-green-100 text-green-800'
                          }`}>
                            🆔 {patient.abha_id}
                          </span>
                        ) : (
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            actualTheme === 'dark' 
                              ? 'bg-yellow-900 text-yellow-200' 
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            ⚠️ Not linked
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className={`text-sm ${
                        actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>
                        {getPatientAppointmentCount(patient.user_id)} appointments
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => viewPatientDetails(patient)}
                          className={`${
                            actualTheme === 'dark' 
                              ? 'text-blue-400 hover:text-blue-300' 
                              : 'text-blue-600 hover:text-blue-900'
                          }`}
                        >
                          View
                        </button>
                        <button 
                          onClick={() => alert(`Editing patient: ${patient.first_name} ${patient.last_name}`)}
                          className={`${
                            actualTheme === 'dark' 
                              ? 'text-green-400 hover:text-green-300' 
                              : 'text-green-600 hover:text-green-900'
                          }`}
                        >
                          Edit
                        </button>
                        <button 
                          onClick={() => alert(`Viewing history for: ${patient.first_name} ${patient.last_name}`)}
                          className={`${
                            actualTheme === 'dark' 
                              ? 'text-purple-400 hover:text-purple-300' 
                              : 'text-purple-600 hover:text-purple-900'
                          }`}
                        >
                          History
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

      {/* Create Patient Modal */}
      {showCreateForm && (
        <div className={`fixed inset-0 bg-opacity-50 overflow-y-auto h-full w-full z-50 ${
          actualTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-600'
        }`}>
          <div className={`relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md ${
            actualTheme === 'dark' 
              ? 'bg-gray-800 border-gray-600' 
              : 'bg-white border-gray-300'
          }`}>
            <div className="mt-3">
              <h3 className={`text-lg font-medium mb-4 ${
                actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Add New Patient
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-medium mb-1 ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    First Name *
                  </label>
                  <input
                    type="text"
                    value={newPatient.first_name}
                    onChange={(e) => setNewPatient({...newPatient, first_name: e.target.value})}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      actualTheme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white'
                        : 'border-gray-300 bg-white text-gray-900'
                    }`}
                    required
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Last Name *
                  </label>
                  <input
                    type="text"
                    value={newPatient.last_name}
                    onChange={(e) => setNewPatient({...newPatient, last_name: e.target.value})}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      actualTheme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white'
                        : 'border-gray-300 bg-white text-gray-900'
                    }`}
                    required
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    value={newPatient.date_of_birth}
                    onChange={(e) => setNewPatient({...newPatient, date_of_birth: e.target.value})}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      actualTheme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white'
                        : 'border-gray-300 bg-white text-gray-900'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    value={newPatient.phone}
                    onChange={(e) => setNewPatient({...newPatient, phone: e.target.value})}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      actualTheme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white placeholder-gray-400'
                        : 'border-gray-300 bg-white text-gray-900 placeholder-gray-500'
                    }`}
                    placeholder="+91 XXXXX XXXXX"
                    required
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Email
                  </label>
                  <input
                    type="email"
                    value={newPatient.email}
                    onChange={(e) => setNewPatient({...newPatient, email: e.target.value})}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      actualTheme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white'
                        : 'border-gray-300 bg-white text-gray-900'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    ABHA ID
                  </label>
                  <input
                    type="text"
                    value={newPatient.abha_id}
                    onChange={(e) => setNewPatient({...newPatient, abha_id: e.target.value})}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      actualTheme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white placeholder-gray-400'
                        : 'border-gray-300 bg-white text-gray-900 placeholder-gray-500'
                    }`}
                    placeholder="ABHA Health ID"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={`block text-sm font-medium mb-1 ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Address
                  </label>
                  <textarea
                    value={newPatient.address}
                    onChange={(e) => setNewPatient({...newPatient, address: e.target.value})}
                    rows={2}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      actualTheme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white'
                        : 'border-gray-300 bg-white text-gray-900'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Emergency Contact
                  </label>
                  <input
                    type="tel"
                    value={newPatient.emergency_contact}
                    onChange={(e) => setNewPatient({...newPatient, emergency_contact: e.target.value})}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      actualTheme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white'
                        : 'border-gray-300 bg-white text-gray-900'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Insurance Details
                  </label>
                  <input
                    type="text"
                    value={newPatient.insurance_details}
                    onChange={(e) => setNewPatient({...newPatient, insurance_details: e.target.value})}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      actualTheme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white'
                        : 'border-gray-300 bg-white text-gray-900'
                    }`}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={`block text-sm font-medium mb-1 ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Medical History
                  </label>
                  <textarea
                    value={newPatient.medical_history}
                    onChange={(e) => setNewPatient({...newPatient, medical_history: e.target.value})}
                    rows={3}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      actualTheme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white placeholder-gray-400'
                        : 'border-gray-300 bg-white text-gray-900 placeholder-gray-500'
                    }`}
                    placeholder="Known allergies, chronic conditions, previous surgeries..."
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
                  onClick={handleCreatePatient}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Add Patient
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Patient Details Modal */}
      {showPatientDetails && selectedPatient && (
        <div className={`fixed inset-0 bg-opacity-50 overflow-y-auto h-full w-full z-50 ${
          actualTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-600'
        }`}>
          <div className={`relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md ${
            actualTheme === 'dark' 
              ? 'bg-gray-800 border-gray-600' 
              : 'bg-white border-gray-300'
          }`}>
            <div className="mt-3">
              <div className="flex justify-between items-center mb-6">
                <h3 className={`text-lg font-medium ${
                  actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  Patient Details - {selectedPatient.first_name} {selectedPatient.last_name}
                </h3>
                <button
                  onClick={() => setShowPatientDetails(false)}
                  className={`${
                    actualTheme === 'dark' 
                      ? 'text-gray-400 hover:text-gray-200' 
                      : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  ✕
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <h4 className={`font-semibold mb-2 ${
                      actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>Personal Information</h4>
                    <div className={`space-y-2 text-sm ${
                      actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      <p><strong>Name:</strong> {selectedPatient.first_name} {selectedPatient.last_name}</p>
                      <p><strong>Age:</strong> {calculateAge(selectedPatient.date_of_birth || '')} years</p>
                      <p><strong>Date of Birth:</strong> {selectedPatient.date_of_birth ? new Date(selectedPatient.date_of_birth).toLocaleDateString('en-IN') : 'Not set'}</p>
                      <p><strong>Phone:</strong> {selectedPatient.phone}</p>
                      <p><strong>Email:</strong> {selectedPatient.email || 'Not provided'}</p>
                      <p><strong>Emergency Contact:</strong> {selectedPatient.emergency_contact || 'Not provided'}</p>
                    </div>
                  </div>

                  <div>
                    <h4 className={`font-semibold mb-2 ${
                      actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>Address</h4>
                    <p className={`text-sm ${
                      actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                    }`}>
                      {selectedPatient.address 
                        ? (typeof selectedPatient.address === 'object' 
                           ? selectedPatient.address.full_address || JSON.stringify(selectedPatient.address)
                           : selectedPatient.address)
                        : 'No address provided'}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h4 className={`font-semibold mb-2 ${
                      actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>Medical Information</h4>
                    <div className={`space-y-2 text-sm ${
                      actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      <p><strong>ABHA ID:</strong> {selectedPatient.abha_id || 'Not linked'}</p>
                      <p><strong>Insurance:</strong> {selectedPatient.insurance_details || 'Not provided'}</p>
                      <p><strong>Total Appointments:</strong> {getPatientAppointmentCount(selectedPatient.user_id)}</p>
                    </div>
                  </div>

                  <div>
                    <h4 className={`font-semibold mb-2 ${
                      actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>Medical History</h4>
                    <div className={`max-h-32 overflow-y-auto p-3 rounded-md ${
                      actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                    }`}>
                      <p className={`text-sm ${
                        actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                      }`}>
                        {selectedPatient.medical_history || 'No medical history recorded'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowPatientDetails(false)}
                  className={`px-4 py-2 rounded-md transition-colors ${
                    actualTheme === 'dark'
                      ? 'bg-gray-600 text-gray-200 hover:bg-gray-500'
                      : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
                  }`}
                >
                  Close
                </button>
                <button 
                  onClick={() => alert(`Edit functionality for ${selectedPatient.first_name} ${selectedPatient.last_name} will be implemented here`)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Edit Patient
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientList;