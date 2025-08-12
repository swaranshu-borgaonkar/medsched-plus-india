import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { TABLES } from '../../../lib/constants';
import { Hospital, Doctor, Patient } from '../../../types/database';
import { Spinner, InlineSpinner } from '../../common';
import { supabase, handleSupabaseError } from '../../../lib/supabase';

// Hospital Management Component (enhanced from your original placeholder)
const HospitalManagement: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedHospital, setSelectedHospital] = useState<Hospital | null>(null);
  const [showHospitalDetails, setShowHospitalDetails] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [newHospital, setNewHospital] = useState({
    name: '',
    address: '',
    phone: '',
    email: '',
    license_number: '',
    specialties: [] as string[],
    facilities: [] as string[],
    bed_capacity: 0,
    status: 'active' as 'active' | 'inactive'
  });

  // Real-time data for hospitals and related entities
  const { data: hospitals, loading: hospitalsLoading, refetch } = useRealTimeData('hospitals');
  const { data: doctors } = useRealTimeData('doctors');
  const { data: patients } = useRealTimeData(TABLES.PATIENTS);

  // Common specialties and facilities
  const commonSpecialties = [
    'General Medicine', 'Cardiology', 'Orthopedics', 'Neurology', 'Pediatrics',
    'Gynecology', 'Surgery', 'Emergency Medicine', 'Radiology', 'Pathology',
    'Dermatology', 'Psychiatry', 'Ophthalmology', 'ENT', 'Anesthesiology'
  ];

  const commonFacilities = [
    'Emergency Services', 'ICU', 'Operating Theater', 'Laboratory', 'Radiology',
    'Pharmacy', 'Blood Bank', 'Ambulance Service', 'Dialysis Unit', 'CT Scan',
    'MRI', 'X-Ray', 'Ultrasound', 'Physiotherapy', 'Cafeteria', 'Parking'
  ];

  // Transform hospital data for display
  const transformedHospitals = hospitals.map((hospital: Hospital) => ({
    ...hospital,
    phone: hospital.contact_number,
    license_number: hospital.registration_number,
    status: hospital.is_active ? 'active' : 'inactive' as 'active' | 'inactive',
    address: typeof hospital.address === 'object' ? hospital.address?.full_address || '' : hospital.address || ''
  }));

  // Filter hospitals based on search and status
  const filteredHospitals = transformedHospitals.filter((hospital) => {
    const matchesSearch = searchTerm === '' || 
      hospital.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      hospital.address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      hospital.license_number?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || hospital.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  // Get hospital doctors count
  const getHospitalDoctorsCount = (hospitalId: string) => {
    return doctors.filter((doc: Doctor) => doc.hospital_affiliation === hospitalId).length;
  };

  // Handle create hospital
  const handleCreateHospital = async () => {
    try {
      const {
        name,
        address,
        phone,
        email,
        license_number,
        specialties,
        facilities,
        bed_capacity,
        status,
      } = newHospital;
      // Validate mandatory fields
      if (!name || !address || !phone || !license_number) {
        alert('Please provide hospital name, address, phone and license number');
        return;
      }
      // Prepare payload for insertion
      const hospitalData: any = {
        name,
        address: address ? { full_address: address } : null,
        contact_number: phone,
        email: email || null,
        registration_number: license_number,
        is_active: status === 'active',
        bed_capacity: bed_capacity || 0,
        specialties,
        facilities,
        created_at: new Date().toISOString(),
      };
      const { error } = await supabase.from('hospitals').insert([hospitalData]);
      if (error) throw error;
      setShowCreateForm(false);
      setNewHospital({
        name: '',
        address: '',
        phone: '',
        email: '',
        license_number: '',
        specialties: [],
        facilities: [],
        bed_capacity: 0,
        status: 'active',
      });
      refetch();
    } catch (error: any) {
      console.error('Error creating hospital:', error);
      alert(handleSupabaseError(error));
    }
  };

  // View hospital details
  const viewHospitalDetails = (hospital: Hospital) => {
    setSelectedHospital(hospital);
    setShowHospitalDetails(true);
  };

  // Handle specialty toggle
  const toggleSpecialty = (specialty: string) => {
    setNewHospital(prev => ({
      ...prev,
      specialties: prev.specialties.includes(specialty)
        ? prev.specialties.filter(s => s !== specialty)
        : [...prev.specialties, specialty]
    }));
  };

  // Handle facility toggle
  const toggleFacility = (facility: string) => {
    setNewHospital(prev => ({
      ...prev,
      facilities: prev.facilities.includes(facility)
        ? prev.facilities.filter(f => f !== facility)
        : [...prev.facilities, facility]
    }));
  };

  // Get status badge styling - FIXED: Handle undefined status
  const getStatusBadge = (status: string | undefined) => {
    const actualStatus = status || 'active';
    return actualStatus === 'active' 
      ? 'bg-green-100 text-green-800' 
      : 'bg-red-100 text-red-800';
  };

  if (hospitalsLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <InlineSpinner text="Loading hospitals..." />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className={`text-2xl font-bold flex items-center ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              <span className="mr-3">🏥</span>
              Hospital Management
            </h1>
            <p className={`mt-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
              Manage multiple hospitals and healthcare facilities
            </p>
          </div>
          
          {(profile?.role === 'admin' || profile?.role === 'doctor') && (
            <button
              onClick={() => setShowCreateForm(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
            >
              + Add Hospital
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
          }`}>{hospitals.length}</div>
          <div className={`text-sm ${
            actualTheme === 'dark' ? 'text-blue-300' : 'text-blue-600'
          }`}>Total Hospitals</div>
        </div>
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-green-900/30 to-emerald-900/30 border-green-700' 
            : 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-200'
        }`}>
          <div className={`text-2xl font-bold ${
            actualTheme === 'dark' ? 'text-green-400' : 'text-green-600'
          }`}>
            {transformedHospitals.filter((h) => h.status === 'active').length}
          </div>
          <div className={`text-sm ${
            actualTheme === 'dark' ? 'text-green-300' : 'text-green-600'
          }`}>Active Hospitals</div>
        </div>
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-purple-900/30 to-purple-800/30 border-purple-700' 
            : 'bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200'
        }`}>
          <div className={`text-2xl font-bold ${
            actualTheme === 'dark' ? 'text-purple-400' : 'text-purple-600'
          }`}>
            {transformedHospitals.reduce((sum: number, h) => sum + (h.bed_capacity || 0), 0)}
          </div>
          <div className={`text-sm ${
            actualTheme === 'dark' ? 'text-purple-300' : 'text-purple-600'
          }`}>Total Bed Capacity</div>
        </div>
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-orange-900/30 to-amber-900/30 border-orange-700' 
            : 'bg-gradient-to-br from-orange-50 to-amber-50 border-orange-200'
        }`}>
          <div className={`text-2xl font-bold ${
            actualTheme === 'dark' ? 'text-orange-400' : 'text-orange-600'
          }`}>{doctors.length}</div>
          <div className={`text-sm ${
            actualTheme === 'dark' ? 'text-orange-300' : 'text-orange-600'
          }`}>Affiliated Doctors</div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className={`p-6 rounded-lg shadow-md mb-8 ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div className="flex items-center space-x-4">
            <div>
              <label className={`block text-sm font-medium mb-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                Filter by Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={`px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${actualTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search Hospitals
            </label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, address, or license..."
              className={`px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${actualTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'}`}
            />
          </div>
        </div>
      </div>

      {/* Hospitals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredHospitals.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <div className="text-6xl mb-4">🏥</div>
            <h3 className={`text-lg font-semibold mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>No Hospitals Found</h3>
            <p className={`mb-4 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
              {hospitals.length === 0 
                ? "No hospitals have been registered yet." 
                : "No hospitals match your current filters."
              }
            </p>
            {(profile?.role === 'admin' || profile?.role === 'doctor') && (
              <button
                onClick={() => setShowCreateForm(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                Add First Hospital
              </button>
            )}
          </div>
        ) : (
          filteredHospitals.map((hospital: Hospital) => (
            <div key={hospital.id} className={`rounded-lg shadow-md hover:shadow-lg transition-shadow ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <h3 className={`text-lg font-semibold ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{hospital.name}</h3>
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(hospital.status)}`}>
                    {(hospital.status || 'active').toUpperCase()}
                  </span>
                </div>
                
                <div className={`space-y-2 text-sm ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                  <p className="flex items-center">
                    <span className="mr-2">📍</span>
                    {hospital.address}
                  </p>
                  <p className="flex items-center">
                    <span className="mr-2">📞</span>
                    {hospital.phone}
                  </p>
                  <p className="flex items-center">
                    <span className="mr-2">📧</span>
                    {hospital.email}
                  </p>
                  <p className="flex items-center">
                    <span className="mr-2">🛏️</span>
                    {hospital.bed_capacity} beds
                  </p>
                  <p className="flex items-center">
                    <span className="mr-2">👨‍⚕️</span>
                    {getHospitalDoctorsCount(hospital.id)} doctors
                  </p>
                </div>

                <div className="mt-4">
                  <p className={`text-xs mb-2 ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Specialties:</p>
                  <div className="flex flex-wrap gap-1">
                    {hospital.specialties?.slice(0, 3).map((spec, index) => (
                      <span key={index} className="inline-flex px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">
                        {spec}
                      </span>
                    ))}
                    {hospital.specialties && hospital.specialties.length > 3 && (
                      <span className={`inline-flex px-2 py-1 text-xs rounded ${actualTheme === 'dark' ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'}`}>
                        +{hospital.specialties.length - 3} more
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex justify-between">
                  <button
                    onClick={() => viewHospitalDetails(hospital)}
                    className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                  >
                    View Details
                  </button>
                  <button className="text-green-600 hover:text-green-800 text-sm font-medium">
                    Edit
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default HospitalManagement;