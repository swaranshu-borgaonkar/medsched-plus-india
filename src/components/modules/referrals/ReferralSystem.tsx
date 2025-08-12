import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { TABLES } from '../../../lib/constants';
import { Referral, Patient, Doctor } from '../../../types/database';
import { Spinner, InlineSpinner } from '../../common';
import { supabase, handleSupabaseError } from '../../../lib/supabase';

// Referral System Component (enhanced from your original placeholder)
const ReferralSystem: React.FC = () => {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState('referrals');
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateReferralForm, setShowCreateReferralForm] = useState(false);
  const [showSpecialistDirectory, setShowSpecialistDirectory] = useState(false);
  const [selectedReferral, setSelectedReferral] = useState<Referral | null>(
    null
  );
  const [statusFilter, setStatusFilter] = useState('all');
  const [urgencyFilter, setUrgencyFilter] = useState('all');
  const [specialtyFilter, setSpecialtyFilter] = useState('all');

  const [newReferral, setNewReferral] = useState({
    patient_id: '',
    referred_to_doctor_id: '',
    reason: '',
    notes: '',
    urgency: 'medium' as 'low' | 'medium' | 'high' | 'urgent',
    specialty_required: '',
    clinical_summary: '',
    requested_tests: [] as string[],
    follow_up_required: true,
  });

  // Real-time data for referrals and related entities
  const {
    data: referrals,
    loading: referralsLoading,
    refetch: refetchReferrals,
  } = useRealTimeData('referrals');
  const { data: patients } = useRealTimeData(TABLES.PATIENTS);
  const { data: doctors } = useRealTimeData('doctors');
  const { data: userProfiles } = useRealTimeData(TABLES.USER_PROFILES);

  // Medical specialties for referrals
  const specialties = [
    'Cardiology',
    'Dermatology',
    'Endocrinology',
    'Gastroenterology',
    'Hematology',
    'Infectious Disease',
    'Nephrology',
    'Neurology',
    'Oncology',
    'Orthopedics',
    'Pulmonology',
    'Psychiatry',
    'Rheumatology',
    'Urology',
    'Ophthalmology',
    'ENT (Otolaryngology)',
    'Pediatrics',
    'Gynecology',
    'Surgery',
    'Emergency Medicine',
  ];

  // Common diagnostic tests
  const commonTests = [
    'Blood Tests (CBC, LFT, KFT)',
    'ECG/EKG',
    'Echocardiogram',
    'X-Ray',
    'CT Scan',
    'MRI',
    'Ultrasound',
    'Biopsy',
    'Endoscopy',
    'Colonoscopy',
    'Mammography',
    'Bone Density Scan',
    'PET Scan',
    'Stress Test',
    'Holter Monitor',
  ];

  // Urgency levels with descriptions
  const urgencyLevels = [
    {
      value: 'low',
      label: 'Low Priority',
      description: 'Routine referral, can wait 4-6 weeks',
      color: 'green',
    },
    {
      value: 'medium',
      label: 'Medium Priority',
      description: 'Should be seen within 2-4 weeks',
      color: 'yellow',
    },
    {
      value: 'high',
      label: 'High Priority',
      description: 'Urgent, needs attention within 1-2 weeks',
      color: 'orange',
    },
    {
      value: 'urgent',
      label: 'Urgent',
      description: 'Immediate attention required within 24-48 hours',
      color: 'red',
    },
  ];

  // Filter referrals based on search, status, and urgency
  const filteredReferrals = referrals.filter((referral: Referral) => {
    // Get patient and doctor info for search
    const patient = patients.find(
      (p: Patient) => p.user_id === referral.patient_id
    );
    const doctor = doctors.find(
      (d: Doctor) => d.user_id === referral.referred_to_doctor_id
    );
    const doctorProfile = userProfiles.find(
      (p) => p.user_id === referral.referred_to_doctor_id
    );

    const matchesSearch =
      searchTerm === '' ||
      patient?.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient?.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doctorProfile?.first_name
        ?.toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      doctorProfile?.last_name
        ?.toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      referral.reason?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doctor?.specialty?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' || referral.status === statusFilter;
    const matchesUrgency =
      urgencyFilter === 'all' || referral.urgency === urgencyFilter;

    return matchesSearch && matchesStatus && matchesUrgency;
  });

  // Filter doctors by specialization
  const filteredDoctors = doctors.filter((doctor: Doctor) => {
    const matchesSpecialization =
      specialtyFilter === 'all' ||
      doctor.specialty === specialtyFilter;
    return matchesSpecialization;
  });

  // Get patient name
  const getPatientName = (patientId: string) => {
    const patient = patients.find((p: Patient) => p.user_id === patientId);
    return patient
      ? `${patient.first_name} ${patient.last_name}`
      : 'Unknown Patient';
  };

  // Get doctor name
  const getDoctorName = (doctorId: string) => {
    const doctorProfile = userProfiles.find((p) => p.user_id === doctorId);
    return doctorProfile
      ? `Dr. ${doctorProfile.first_name} ${doctorProfile.last_name}`
      : 'Unknown Doctor';
  };

  // Get doctor specialization
  const getDoctorSpecialty = (doctorId: string) => {
    const doctor = doctors.find((d: Doctor) => d.user_id === doctorId);
    return doctor?.specialization || 'General Practice';
  };

  // Get status badge styling
  const getStatusBadge = (status: string) => {
    const statusStyles = {
      pending: 'bg-yellow-100 text-yellow-800',
      accepted: 'bg-blue-100 text-blue-800',
      completed: 'bg-green-100 text-green-800',
      declined: 'bg-red-100 text-red-800',
    };
    return (
      statusStyles[status as keyof typeof statusStyles] ||
      'bg-gray-100 text-gray-800'
    );
  };

  // Get urgency badge styling
  const getUrgencyBadge = (urgency: string) => {
    const urgencyStyles = {
      low: 'bg-green-100 text-green-800',
      medium: 'bg-yellow-100 text-yellow-800',
      high: 'bg-orange-100 text-orange-800',
      urgent: 'bg-red-100 text-red-800',
    };
    return (
      urgencyStyles[urgency as keyof typeof urgencyStyles] ||
      'bg-gray-100 text-gray-800'
    );
  };

  // Handle create referral
  const handleCreateReferral = async () => {
    try {
      const {
        patient_id,
        referred_to_doctor_id,
        reason,
        notes,
        urgency,
        specialty_required,
        clinical_summary,
        requested_tests,
        follow_up_required,
      } = newReferral;
      // Validate required fields
      if (!patient_id || !referred_to_doctor_id || !reason) {
        alert('Please provide patient, referred doctor and reason');
        return;
      }
      const referralData: any = {
        patient_id,
        referring_doctor_id: profile?.user_id,
        referred_to_doctor_id,
        reason,
        notes: notes || null,
        urgency,
        specialty_required: specialty_required || null,
        clinical_summary: clinical_summary || null,
        requested_tests,
        follow_up_required,
        status: 'pending',
        created_at: new Date().toISOString(),
      };
      const { error } = await supabase.from('referrals').insert([referralData]);
      if (error) throw error;
      setShowCreateReferralForm(false);
      setNewReferral({
        patient_id: '',
        referred_to_doctor_id: '',
        reason: '',
        notes: '',
        urgency: 'medium',
        specialty_required: '',
        clinical_summary: '',
        requested_tests: [],
        follow_up_required: true,
      });
      refetchReferrals();
    } catch (error: any) {
      console.error('Error creating referral:', error);
      alert(handleSupabaseError(error));
    }
  };

  // Handle referral status update
  const handleStatusUpdate = async (referralId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('referrals')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', referralId);
      if (error) throw error;
      refetchReferrals();
    } catch (error: any) {
      console.error('Error updating referral:', error);
      alert(handleSupabaseError(error));
    }
  };

  // Toggle test selection
  const toggleTest = (test: string) => {
    setNewReferral((prev) => ({
      ...prev,
      requested_tests: prev.requested_tests.includes(test)
        ? prev.requested_tests.filter((t) => t !== test)
        : [...prev.requested_tests, test],
    }));
  };

  if (referralsLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <InlineSpinner text="Loading referral system..." />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center">
              <span className="mr-3">🔄</span>
              Referral System
            </h1>
            <p className="text-gray-600 mt-1">
              Doctor-to-doctor referrals and specialist network
            </p>
          </div>

          {profile?.role === 'doctor' && (
            <div className="flex space-x-3">
              <button
                onClick={() => setShowSpecialistDirectory(true)}
                className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors"
              >
                🔍 Find Specialist
              </button>
              <button
                onClick={() => setShowCreateReferralForm(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                + Create Referral
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="text-2xl font-bold text-blue-600">
            {referrals.length}
          </div>
          <div className="text-sm text-gray-600">Total Referrals</div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="text-2xl font-bold text-yellow-600">
            {referrals.filter((r: Referral) => r.status === 'pending').length}
          </div>
          <div className="text-sm text-gray-600">Pending Review</div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="text-2xl font-bold text-green-600">
            {referrals.filter((r: Referral) => r.status === 'completed').length}
          </div>
          <div className="text-sm text-gray-600">Completed</div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="text-2xl font-bold text-red-600">
            {referrals.filter((r: Referral) => r.urgency === 'urgent').length}
          </div>
          <div className="text-sm text-gray-600">Urgent Cases</div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-lg shadow-md mb-8">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex">
            <button
              onClick={() => setActiveTab('referrals')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'referrals'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              🔄 My Referrals
            </button>
            <button
              onClick={() => setActiveTab('received')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'received'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              📥 Received Referrals
            </button>
            <button
              onClick={() => setActiveTab('specialists')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'specialists'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              👨‍⚕️ Specialist Network
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'analytics'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              📊 Referral Analytics
            </button>
          </nav>
        </div>

        {/* Filters */}
        <div className="p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
            <div className="flex items-center space-x-4">
              {(activeTab === 'referrals' || activeTab === 'received') && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Filter by Status
                    </label>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="all">All Status</option>
                      <option value="pending">Pending</option>
                      <option value="accepted">Accepted</option>
                      <option value="completed">Completed</option>
                      <option value="declined">Declined</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Filter by Urgency
                    </label>
                    <select
                      value={urgencyFilter}
                      onChange={(e) => setUrgencyFilter(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="all">All Urgency</option>
                      <option value="urgent">Urgent</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                </>
              )}
              {activeTab === 'specialists' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Filter by Specialization
                  </label>
                  <select
                    value={specialtyFilter}
                    onChange={(e) => setSpecialtyFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">All Specialties</option>
                    {specialties.map((spec) => (
                      <option key={spec} value={spec}>
                        {spec}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Search
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search referrals, patients, doctors..."
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tab Content */}
      {(activeTab === 'referrals' || activeTab === 'received') && (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          {filteredReferrals.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🔄</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {activeTab === 'referrals'
                  ? 'No Referrals Sent'
                  : 'No Referrals Received'}
              </h3>
              <p className="text-gray-600 mb-4">
                {activeTab === 'referrals'
                  ? "You haven't sent any referrals yet."
                  : "You haven't received any referrals yet."}
              </p>
              {activeTab === 'referrals' && profile?.role === 'doctor' && (
                <button
                  onClick={() => setShowCreateReferralForm(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                >
                  Create First Referral
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Patient
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {activeTab === 'referrals'
                        ? 'Referred To'
                        : 'Referring Doctor'}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Specialization
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Reason
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Urgency
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredReferrals.map((referral: Referral) => (
                    <tr key={referral.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {getPatientName(referral.patient_id)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {activeTab === 'referrals'
                            ? getDoctorName(referral.referred_to_doctor_id)
                            : getDoctorName(referral.referring_doctor_id)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {getDoctorSpecialty(
                            activeTab === 'referrals'
                              ? referral.referred_to_doctor_id
                              : referral.referring_doctor_id
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900 max-w-xs truncate">
                          {referral.reason}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getUrgencyBadge(
                            referral.urgency
                          )}`}
                        >
                          {referral.urgency.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(
                            referral.status
                          )}`}
                        >
                          {referral.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {new Date(referral.created_at).toLocaleDateString(
                            'en-IN'
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          {activeTab === 'received' &&
                            referral.status === 'pending' && (
                              <>
                                <button
                                  onClick={() =>
                                    handleStatusUpdate(referral.id, 'accepted')
                                  }
                                  className="text-green-600 hover:text-green-900"
                                >
                                  Accept
                                </button>
                                <button
                                  onClick={() =>
                                    handleStatusUpdate(referral.id, 'declined')
                                  }
                                  className="text-red-600 hover:text-red-900"
                                >
                                  Decline
                                </button>
                              </>
                            )}
                          {referral.status === 'accepted' && (
                            <button
                              onClick={() =>
                                handleStatusUpdate(referral.id, 'completed')
                              }
                              className="text-blue-600 hover:text-blue-900"
                            >
                              Complete
                            </button>
                          )}
                          <button
                            onClick={() => setSelectedReferral(referral)}
                            className="text-gray-600 hover:text-gray-900"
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
      )}

      {activeTab === 'specialists' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDoctors.length === 0 ? (
            <div className="col-span-full text-center py-12">
              <div className="text-6xl mb-4">👨‍⚕️</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No Specialists Found
              </h3>
              <p className="text-gray-600">
                No specialists match your current filters.
              </p>
            </div>
          ) : (
            filteredDoctors.map((doctor: Doctor) => {
              const doctorProfile = userProfiles.find(
                (p) => p.user_id === doctor.user_id
              );
              const referralCount = referrals.filter(
                (r: Referral) => r.referred_to_doctor_id === doctor.user_id
              ).length;

              return (
                <div
                  key={doctor.id}
                  className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow"
                >
                  <div className="p-6">
                    <div className="flex items-center mb-4">
                      <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white font-medium mr-4">
                        {doctorProfile?.first_name?.charAt(0)}
                        {doctorProfile?.last_name?.charAt(0)}
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          {getDoctorName(doctor.user_id)}
                        </h3>
                        <p className="text-sm text-gray-500">
                          {doctor.specialty}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm text-gray-600 mb-4">
                      <p className="flex items-center">
                        <span className="mr-2">🏥</span>
                        {doctor.hospital_affiliation || 'Independent Practice'}
                      </p>
                      <p className="flex items-center">
                        <span className="mr-2">⭐</span>
                        {doctor.experience_years} years experience
                      </p>
                      <p className="flex items-center">
                        <span className="mr-2">🔄</span>
                        {referralCount} referrals received
                      </p>
                      <p className="flex items-center">
                        <span className="mr-2">💰</span>₹
                        {doctor.consultation_fee} consultation
                      </p>
                      <div
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          doctor.availability_status === 'available'
                            ? 'bg-green-100 text-green-800'
                            : doctor.availability_status === 'busy'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {doctor.availability_status?.toUpperCase()}
                      </div>
                    </div>

                    <div className="flex justify-between">
                      <button
                        onClick={() => {
                          setNewReferral((prev) => ({
                            ...prev,
                            referred_to_doctor_id: doctor.user_id,
                          }));
                          setShowCreateReferralForm(true);
                        }}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                      >
                        Refer Patient
                      </button>
                      <button className="text-green-600 hover:text-green-800 text-sm font-medium">
                        View Profile
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Referral Trends */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Referral Analytics
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-600 mb-2">
                  {referrals.length > 0
                    ? Math.round(
                        (referrals.filter(
                          (r: Referral) => r.status === 'completed'
                        ).length /
                          referrals.length) *
                          100
                      )
                    : 0}
                  %
                </div>
                <div className="text-sm text-gray-600">Completion Rate</div>
                <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full"
                    style={{
                      width: `${
                        referrals.length > 0
                          ? (referrals.filter(
                              (r: Referral) => r.status === 'completed'
                            ).length /
                              referrals.length) *
                            100
                          : 0
                      }%`,
                    }}
                  ></div>
                </div>
              </div>

              <div className="text-center">
                <div className="text-3xl font-bold text-green-600 mb-2">
                  {referrals.filter((r: Referral) => r.status === 'accepted')
                    .length > 0
                    ? Math.round(
                        (referrals.filter(
                          (r: Referral) => r.status === 'accepted'
                        ).length /
                          referrals.filter(
                            (r: Referral) => r.status !== 'pending'
                          ).length) *
                          100
                      )
                    : 0}
                  %
                </div>
                <div className="text-sm text-gray-600">Acceptance Rate</div>
                <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                  <div
                    className="bg-green-600 h-2 rounded-full"
                    style={{
                      width: `${
                        referrals.filter(
                          (r: Referral) => r.status === 'accepted'
                        ).length > 0
                          ? (referrals.filter(
                              (r: Referral) => r.status === 'accepted'
                            ).length /
                              referrals.filter(
                                (r: Referral) => r.status !== 'pending'
                              ).length) *
                            100
                          : 0
                      }%`,
                    }}
                  ></div>
                </div>
              </div>

              <div className="text-center">
                <div className="text-3xl font-bold text-orange-600 mb-2">
                  {referrals.length > 0
                    ? Math.round(
                        (referrals.filter(
                          (r: Referral) =>
                            r.urgency === 'urgent' || r.urgency === 'high'
                        ).length /
                          referrals.length) *
                          100
                      )
                    : 0}
                  %
                </div>
                <div className="text-sm text-gray-600">High Priority Cases</div>
                <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                  <div
                    className="bg-orange-600 h-2 rounded-full"
                    style={{
                      width: `${
                        referrals.length > 0
                          ? (referrals.filter(
                              (r: Referral) =>
                                r.urgency === 'urgent' || r.urgency === 'high'
                            ).length /
                              referrals.length) *
                            100
                          : 0
                      }%`,
                    }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          {/* Top Specializations */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Top Specializations
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {specialties
                .map((spec) => ({
                  specialty: spec,
                  count: doctors.filter(
                    (d: Doctor) => d.specialization === spec
                  ).length,
                  referrals: referrals.filter((r: Referral) => {
                    const doctor = doctors.find(
                      (d: Doctor) => d.user_id === r.referred_to_doctor_id
                    );
                    return doctor?.specialization === spec;
                  }).length,
                }))
                .sort((a, b) => b.referrals - a.referrals)
                .slice(0, 6)
                .map(({ specialty, count, referrals: refCount }) => (
                  <div
                    key={specialty}
                    className="border border-gray-200 rounded-lg p-4"
                  >
                    <h4 className="font-medium text-gray-900">
                      {specialty}
                    </h4>
                    <p className="text-sm text-gray-600">{count} specialists</p>
                    <p className="text-lg font-bold text-blue-600">
                      {refCount}
                    </p>
                    <p className="text-xs text-gray-500">referrals</p>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Create Referral Modal */}
      {showCreateReferralForm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Create Patient Referral
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Patient *
                    </label>
                    <select
                      value={newReferral.patient_id}
                      onChange={(e) =>
                        setNewReferral({
                          ...newReferral,
                          patient_id: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select Patient</option>
                      {patients.map((patient: Patient) => (
                        <option key={patient.id} value={patient.user_id}>
                          {patient.first_name} {patient.last_name} -{' '}
                          {patient.phone}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Specialist *
                    </label>
                    <select
                      value={newReferral.referred_to_doctor_id}
                      onChange={(e) =>
                        setNewReferral({
                          ...newReferral,
                          referred_to_doctor_id: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select Specialist</option>
                      {doctors.map((doctor: Doctor) => {
                        const doctorProfile = userProfiles.find(
                          (p) => p.user_id === doctor.user_id
                        );
                        return (
                          <option key={doctor.id} value={doctor.user_id}>
                            {doctorProfile
                              ? `Dr. ${doctorProfile.first_name} ${doctorProfile.last_name}`
                              : 'Unknown'}{' '}
                            - {doctor.specialty}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Urgency Level *
                    </label>
                    <select
                      value={newReferral.urgency}
                      onChange={(e) =>
                        setNewReferral({
                          ...newReferral,
                          urgency: e.target.value as any,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      {urgencyLevels.map((level) => (
                        <option key={level.value} value={level.value}>
                          {level.label} - {level.description}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Reason for Referral *
                    </label>
                    <textarea
                      value={newReferral.reason}
                      onChange={(e) =>
                        setNewReferral({
                          ...newReferral,
                          reason: e.target.value,
                        })
                      }
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Brief reason for the referral..."
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Clinical Summary
                    </label>
                    <textarea
                      value={newReferral.clinical_summary}
                      onChange={(e) =>
                        setNewReferral({
                          ...newReferral,
                          clinical_summary: e.target.value,
                        })
                      }
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Patient's clinical history, symptoms, current medications..."
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Requested Tests/Investigations
                    </label>
                    <div className="max-h-40 overflow-y-auto border border-gray-300 rounded-md p-3">
                      {commonTests.map((test) => (
                        <label key={test} className="flex items-center mb-2">
                          <input
                            type="checkbox"
                            checked={newReferral.requested_tests.includes(test)}
                            onChange={() => toggleTest(test)}
                            className="mr-2"
                          />
                          <span className="text-sm">{test}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Additional Notes
                    </label>
                    <textarea
                      value={newReferral.notes}
                      onChange={(e) =>
                        setNewReferral({
                          ...newReferral,
                          notes: e.target.value,
                        })
                      }
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Any additional information for the specialist..."
                    />
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="follow_up_required"
                      checked={newReferral.follow_up_required}
                      onChange={(e) =>
                        setNewReferral({
                          ...newReferral,
                          follow_up_required: e.target.checked,
                        })
                      }
                      className="mr-2"
                    />
                    <label
                      htmlFor="follow_up_required"
                      className="text-sm text-gray-700"
                    >
                      Follow-up with referring doctor required
                    </label>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                    <div className="flex">
                      <div className="flex-shrink-0">
                        <span className="text-blue-400">ℹ️</span>
                      </div>
                      <div className="ml-3">
                        <h3 className="text-sm font-medium text-blue-800">
                          Referral Guidelines
                        </h3>
                        <div className="mt-2 text-sm text-blue-700">
                          <ul className="list-disc list-inside space-y-1">
                            <li>Provide comprehensive clinical summary</li>
                            <li>Specify urgency level accurately</li>
                            <li>Include relevant test results</li>
                            <li>Clear reason for specialist consultation</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowCreateReferralForm(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateReferral}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Send Referral
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Specialist Directory Modal */}
      {showSpecialistDirectory && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-6xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-medium text-gray-900">
                  Specialist Directory
                </h3>
                <button
                  onClick={() => setShowSpecialistDirectory(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Filter by Specialization
                </label>
                <select
                  value={specialtyFilter}
                  onChange={(e) => setSpecialtyFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Specialties</option>
                  {specialties.map((spec) => (
                    <option key={spec} value={spec}>
                      {spec}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto">
                {filteredDoctors.map((doctor: Doctor) => {
                  const doctorProfile = userProfiles.find(
                    (p) => p.user_id === doctor.user_id
                  );
                  const referralCount = referrals.filter(
                    (r: Referral) => r.referred_to_doctor_id === doctor.user_id
                  ).length;

                  return (
                    <div
                      key={doctor.id}
                      className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50"
                    >
                      <div className="flex items-center mb-3">
                        <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-medium mr-3">
                          {doctorProfile?.first_name?.charAt(0)}
                          {doctorProfile?.last_name?.charAt(0)}
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900">
                            {getDoctorName(doctor.user_id)}
                          </h4>
                          <p className="text-sm text-gray-500">
                            {doctor.specialty}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1 text-sm text-gray-600 mb-3">
                        <p>Experience: {doctor.experience_years} years</p>
                        <p>Referrals: {referralCount}</p>
                        <p>Fee: ₹{doctor.consultation_fee}</p>
                      </div>

                      <button
                        onClick={() => {
                          setNewReferral((prev) => ({
                            ...prev,
                            referred_to_doctor_id: doctor.user_id,
                          }));
                          setShowSpecialistDirectory(false);
                          setShowCreateReferralForm(true);
                        }}
                        className="w-full bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 transition-colors"
                      >
                        Select Specialist
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end mt-6">
                <button
                  onClick={() => setShowSpecialistDirectory(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Referral Details Modal */}
      {selectedReferral && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-medium text-gray-900">
                  Referral Details
                </h3>
                <button
                  onClick={() => setSelectedReferral(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">
                      Referral Information
                    </h4>
                    <div className="space-y-2 text-sm">
                      <p>
                        <strong>Patient:</strong>{' '}
                        {getPatientName(selectedReferral.patient_id)}
                      </p>
                      <p>
                        <strong>Referring Doctor:</strong>{' '}
                        {getDoctorName(selectedReferral.referring_doctor_id)}
                      </p>
                      <p>
                        <strong>Specialist:</strong>{' '}
                        {getDoctorName(selectedReferral.referred_to_doctor_id)}
                      </p>
                      <p>
                        <strong>Specialization:</strong>{' '}
                        {getDoctorSpecialty(
                          selectedReferral.referred_to_doctor_id
                        )}
                      </p>
                      <p>
                        <strong>Date:</strong>{' '}
                        {new Date(
                          selectedReferral.created_at
                        ).toLocaleDateString('en-IN')}
                      </p>
                      <p>
                        <strong>Status:</strong>
                        <span
                          className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(
                            selectedReferral.status
                          )}`}
                        >
                          {selectedReferral.status.toUpperCase()}
                        </span>
                      </p>
                      <p>
                        <strong>Urgency:</strong>
                        <span
                          className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getUrgencyBadge(
                            selectedReferral.urgency
                          )}`}
                        >
                          {selectedReferral.urgency.toUpperCase()}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">
                      Reason for Referral
                    </h4>
                    <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-md">
                      {selectedReferral.reason}
                    </p>
                  </div>

                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">
                      Clinical Summary
                    </h4>
                    <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-md">
                      {selectedReferral.notes || 'No clinical summary provided'}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">
                      Additional Notes
                    </h4>
                    <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-md">
                      {selectedReferral.notes || 'No additional notes provided'}
                    </p>
                  </div>

                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">
                      Follow-up Required
                    </h4>
                    <p className="text-sm text-gray-600">
                      {selectedReferral.follow_up_required ? 'Yes' : 'No'}
                    </p>
                  </div>

                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">
                      Actions
                    </h4>
                    <div className="space-y-2">
                      {selectedReferral.status === 'pending' && (
                        <div className="flex space-x-2">
                          <button
                            onClick={() => {
                              handleStatusUpdate(
                                selectedReferral.id,
                                'accepted'
                              );
                              setSelectedReferral(null);
                            }}
                            className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
                          >
                            Accept Referral
                          </button>
                          <button
                            onClick={() => {
                              handleStatusUpdate(
                                selectedReferral.id,
                                'declined'
                              );
                              setSelectedReferral(null);
                            }}
                            className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700"
                          >
                            Decline Referral
                          </button>
                        </div>
                      )}
                      {selectedReferral.status === 'accepted' && (
                        <button
                          onClick={() => {
                            handleStatusUpdate(
                              selectedReferral.id,
                              'completed'
                            );
                            setSelectedReferral(null);
                          }}
                          className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
                        >
                          Mark as Completed
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setSelectedReferral(null)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
                >
                  Close
                </button>
                <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">
                  Download Referral
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReferralSystem;
