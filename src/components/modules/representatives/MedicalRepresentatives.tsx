import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { TABLES } from '../../../lib/constants';
import { MedicalRepresentative, Doctor } from '../../../types/database';
import { Spinner, InlineSpinner } from '../../common';
import { supabase } from '../../../lib/supabase';

// Medical Representatives Component
const MedicalRepresentatives: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const [activeTab, setActiveTab] = useState('representatives');
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateRepForm, setShowCreateRepForm] = useState(false);
  const [showVisitScheduleForm, setShowVisitScheduleForm] = useState(false);
  const [showSampleRequestForm, setShowSampleRequestForm] = useState(false);
  const [selectedRep, setSelectedRep] = useState<MedicalRepresentative | null>(
    null
  );
  const [territoryFilter, setTerritoryFilter] = useState('all');
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [newRep, setNewRep] = useState({
    user_id: '',
    company_name: '',
    territory: '',
    products: [] as string[],
    contact_doctors: [] as string[],
  });

  const [visitSchedule, setVisitSchedule] = useState({
    rep_id: '',
    doctor_id: '',
    visit_date: '',
    visit_time: '',
    purpose: '',
    notes: '',
  });

  const [sampleRequest, setSampleRequest] = useState({
    rep_id: '',
    doctor_id: '',
    product_name: '',
    quantity: 1,
    delivery_date: '',
    notes: '',
  });

  // Real-time data hooks
  const {
    data: representatives,
    loading: repsLoading,
    refetch: refetchReps,
  } = useRealTimeData<MedicalRepresentative>(TABLES.MEDICAL_REPRESENTATIVES);
  const { data: doctors } = useRealTimeData<Doctor>(TABLES.DOCTORS);
  const { data: userProfiles } = useRealTimeData<any>(TABLES.USER_PROFILES);

  // Common pharmaceutical companies
  const pharmaCompanies = [
    'Sun Pharmaceutical',
    'Cipla',
    "Dr. Reddy's Laboratories",
    'Lupin',
    'Aurobindo Pharma',
    'Glenmark Pharmaceuticals',
    'Cadila Healthcare',
    'Biocon',
    'Torrent Pharmaceuticals',
    'Alkem Laboratories',
    'Pfizer India',
    'Novartis India',
    'Abbott India',
    'GSK India',
    'Sanofi India',
    'Roche India',
    'Merck India',
    'AstraZeneca India',
  ];

  // Common pharmaceutical products
  const commonProducts = [
    'Antibiotics',
    'Cardiovascular Drugs',
    'Diabetes Medications',
    'Pain Relief',
    'Respiratory Drugs',
    'Dermatology Products',
    'Gastroenterology',
    'Oncology',
    'Neurology',
    'Orthopedic Care',
    'Ophthalmology',
    'ENT Products',
    'Gynecology',
    'Pediatric Care',
    'Vaccines',
    'Medical Devices',
  ];

  // Territory options
  const territories = [
    'North Delhi',
    'South Delhi',
    'East Delhi',
    'West Delhi',
    'Mumbai Central',
    'Mumbai Suburbs',
    'Pune',
    'Bangalore',
    'Chennai',
    'Hyderabad',
    'Kolkata',
    'Ahmedabad',
    'Jaipur',
    'Lucknow',
    'Chandigarh',
    'Bhopal',
  ];

  // Filter representatives based on search and territory
  const filteredRepresentatives =
    representatives?.filter((rep: MedicalRepresentative) => {
      const matchesSearch =
        searchTerm === '' ||
        rep.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        rep.territory?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        rep.products?.some((product) =>
          product.toLowerCase().includes(searchTerm.toLowerCase())
        );

      const matchesTerritory =
        territoryFilter === 'all' || rep.territory === territoryFilter;

      return matchesSearch && matchesTerritory;
    }) || [];

  // Get representative's user profile
  const getRepProfile = (userId: string) => {
    return userProfiles?.find((profile) => profile.user_id === userId);
  };

  // Get doctor name
  const getDoctorName = (doctorId: string) => {
    const doctor = doctors?.find((d: Doctor) => d.user_id === doctorId);
    const profile = userProfiles?.find((p) => p.user_id === doctorId);
    return profile
      ? `Dr. ${profile.first_name} ${profile.last_name}`
      : 'Unknown Doctor';
  };

  // Handle create representative
  const handleCreateRep = async () => {
    try {
      if (!newRep.user_id || !newRep.company_name || !newRep.territory) {
        throw new Error('Please fill all required fields');
      }

      const { data, error } = await supabase
        .from(TABLES.MEDICAL_REPRESENTATIVES)
        .insert([newRep]);

      if (error) throw error;

      setSuccessMessage('Medical representative created successfully!');
      setError(null);
      setShowCreateRepForm(false);
      setNewRep({
        user_id: '',
        company_name: '',
        territory: '',
        products: [],
        contact_doctors: [],
      });
      refetchReps();
    } catch (error) {
      setError(error.message);
      console.error('Error creating representative:', error);
    }
  };

  // Handle schedule visit
  const handleScheduleVisit = async () => {
    try {
      if (
        !visitSchedule.rep_id ||
        !visitSchedule.doctor_id ||
        !visitSchedule.visit_date
      ) {
        throw new Error('Please fill all required fields');
      }

      const repId = visitSchedule.rep_id;
      const { data: repData, error: repError } = await supabase
        .from(TABLES.MEDICAL_REPRESENTATIVES)
        .select('visit_schedule')
        .eq('id', repId)
        .single();

      if (repError) throw repError;

      const updatedVisitSchedule = [
        ...(repData.visit_schedule || []),
        {
          ...visitSchedule,
          id: Date.now().toString(), // Temporary ID
          status: 'scheduled',
        },
      ];

      const { error: updateError } = await supabase
        .from(TABLES.MEDICAL_REPRESENTATIVES)
        .update({ visit_schedule: updatedVisitSchedule })
        .eq('id', repId);

      if (updateError) throw updateError;

      setSuccessMessage('Visit scheduled successfully!');
      setError(null);
      setShowVisitScheduleForm(false);
      setVisitSchedule({
        rep_id: '',
        doctor_id: '',
        visit_date: '',
        visit_time: '',
        purpose: '',
        notes: '',
      });
      refetchReps();
    } catch (error) {
      setError(error.message);
      console.error('Error scheduling visit:', error);
    }
  };

  // Handle sample request
  const handleSampleRequest = async () => {
    try {
      if (
        !sampleRequest.rep_id ||
        !sampleRequest.doctor_id ||
        !sampleRequest.product_name ||
        !sampleRequest.quantity
      ) {
        throw new Error('Please fill all required fields');
      }

      const repId = sampleRequest.rep_id;
      const { data: repData, error: repError } = await supabase
        .from(TABLES.MEDICAL_REPRESENTATIVES)
        .select('samples_inventory')
        .eq('id', repId)
        .single();

      if (repError) throw repError;

      const updatedSamples = [
        ...(repData.samples_inventory || []),
        {
          ...sampleRequest,
          id: Date.now().toString(), // Temporary ID
          status: 'requested',
          request_date: new Date().toISOString(),
        },
      ];

      const { error: updateError } = await supabase
        .from(TABLES.MEDICAL_REPRESENTATIVES)
        .update({ samples_inventory: updatedSamples })
        .eq('id', repId);

      if (updateError) throw updateError;

      setSuccessMessage('Sample request submitted successfully!');
      setError(null);
      setShowSampleRequestForm(false);
      setSampleRequest({
        rep_id: '',
        doctor_id: '',
        product_name: '',
        quantity: 1,
        delivery_date: '',
        notes: '',
      });
      refetchReps();
    } catch (error) {
      setError(error.message);
      console.error('Error processing sample request:', error);
    }
  };

  // Toggle product selection
  const toggleProduct = (product: string) => {
    setNewRep((prev) => ({
      ...prev,
      products: prev.products.includes(product)
        ? prev.products.filter((p) => p !== product)
        : [...prev.products, product],
    }));
  };

  // Toggle doctor contact
  const toggleDoctorContact = (doctorId: string) => {
    setNewRep((prev) => ({
      ...prev,
      contact_doctors: prev.contact_doctors.includes(doctorId)
        ? prev.contact_doctors.filter((d) => d !== doctorId)
        : [...prev.contact_doctors, doctorId],
    }));
  };

  // Clear messages after 5 seconds
  useEffect(() => {
    if (successMessage || error) {
      const timer = setTimeout(() => {
        setSuccessMessage(null);
        setError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [successMessage, error]);

  if (repsLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <InlineSpinner text="Loading medical representatives..." />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Success/Error Messages */}
      {successMessage && (
        <div className="mb-4 p-4 bg-green-100 text-green-700 rounded-md">
          {successMessage}
        </div>
      )}
      {error && (
        <div className="mb-4 p-4 bg-red-100 text-red-700 rounded-md">
          {error}
        </div>
      )}

      {/* Header */}
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className={`text-2xl font-bold flex items-center ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              <span className="mr-3">👨‍💼</span>
              Medical Representatives
            </h1>
            <p className="text-gray-600 mt-1">
              Pharmaceutical partnerships and medical representative management
            </p>
          </div>

          {(profile?.role === 'admin' ||
            profile?.role === 'doctor' ||
            profile?.role === 'medical_representative') && (
            <div className="flex space-x-3">
              <button
                onClick={() => setShowSampleRequestForm(true)}
                className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 transition-colors"
              >
                + Sample Request
              </button>
              <button
                onClick={() => setShowVisitScheduleForm(true)}
                className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors"
              >
                + Schedule Visit
              </button>
              {profile?.role === 'admin' && (
                <button
                  onClick={() => setShowCreateRepForm(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                >
                  + Add Representative
                </button>
              )}
            </div>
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
          }`}>
            {representatives?.length || 0}
          </div>
          <div className={`text-sm ${
            actualTheme === 'dark' ? 'text-blue-300' : 'text-blue-600'
          }`}>Active Representatives</div>
        </div>
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-green-900/30 to-emerald-900/30 border-green-700' 
            : 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-200'
        }`}>
          <div className={`text-2xl font-bold ${
            actualTheme === 'dark' ? 'text-green-400' : 'text-green-600'
          }`}>
            {
              [
                ...new Set(
                  representatives?.map(
                    (rep: MedicalRepresentative) => rep.company_name
                  )
                ),
              ].length
            }
          </div>
          <div className={`text-sm ${
            actualTheme === 'dark' ? 'text-green-300' : 'text-green-600'
          }`}>Pharma Companies</div>
        </div>
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-purple-900/30 to-purple-800/30 border-purple-700' 
            : 'bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200'
        }`}>
          <div className={`text-2xl font-bold ${
            actualTheme === 'dark' ? 'text-purple-400' : 'text-purple-600'
          }`}>
            {representatives?.reduce(
              (sum: number, rep: MedicalRepresentative) =>
                sum + (rep.contact_doctors?.length || 0),
              0
            ) || 0}
          </div>
          <div className={`text-sm ${
            actualTheme === 'dark' ? 'text-purple-300' : 'text-purple-600'
          }`}>Doctor Contacts</div>
        </div>
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-orange-900/30 to-amber-900/30 border-orange-700' 
            : 'bg-gradient-to-br from-orange-50 to-amber-50 border-orange-200'
        }`}>
          <div className={`text-2xl font-bold ${
            actualTheme === 'dark' ? 'text-orange-400' : 'text-orange-600'
          }`}>
            {representatives?.reduce(
              (sum: number, rep: MedicalRepresentative) =>
                sum + (rep.visit_schedule?.length || 0),
              0
            ) || 0}
          </div>
          <div className={`text-sm ${
            actualTheme === 'dark' ? 'text-orange-300' : 'text-orange-600'
          }`}>Scheduled Visits</div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-lg shadow-md mb-8">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex">
            <button
              onClick={() => setActiveTab('representatives')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'representatives'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              👨‍💼 Representatives
            </button>
            <button
              onClick={() => setActiveTab('visits')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'visits'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              📅 Visit Schedule
            </button>
            <button
              onClick={() => setActiveTab('samples')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'samples'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              📦 Sample Inventory
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'analytics'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              📊 Analytics
            </button>
          </nav>
        </div>

        {/* Filters */}
        <div className="p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
            <div className="flex items-center space-x-4">
              {activeTab === 'representatives' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Filter by Territory
                  </label>
                  <select
                    value={territoryFilter}
                    onChange={(e) => setTerritoryFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">All Territories</option>
                    {territories.map((territory) => (
                      <option key={territory} value={territory}>
                        {territory}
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
                placeholder="Search representatives, companies, products..."
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'representatives' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRepresentatives.length === 0 ? (
            <div className="col-span-full text-center py-12">
              <div className="text-6xl mb-4">👨‍💼</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No Representatives Found
              </h3>
              <p className="text-gray-600 mb-4">
                {representatives?.length === 0
                  ? 'No medical representatives have been registered yet.'
                  : 'No representatives match your current filters.'}
              </p>
              {profile?.role === 'admin' && (
                <button
                  onClick={() => setShowCreateRepForm(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                >
                  Add First Representative
                </button>
              )}
            </div>
          ) : (
            filteredRepresentatives.map((rep: MedicalRepresentative) => {
              const repProfile = getRepProfile(rep.user_id);
              return (
                <div
                  key={rep.id}
                  className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow"
                >
                  <div className="p-6">
                    <div className="flex items-center mb-4">
                      <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white font-medium mr-4">
                        {repProfile?.first_name?.charAt(0)}
                        {repProfile?.last_name?.charAt(0)}
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          {repProfile
                            ? `${repProfile.first_name} ${repProfile.last_name}`
                            : 'Unknown Rep'}
                        </h3>
                        <p className="text-sm text-gray-500">
                          {rep.company_name}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm text-gray-600 mb-4">
                      <p className="flex items-center">
                        <span className="mr-2">🗺️</span>
                        Territory: {rep.territory}
                      </p>
                      <p className="flex items-center">
                        <span className="mr-2">👨‍⚕️</span>
                        Contact Doctors: {rep.contact_doctors?.length || 0}
                      </p>
                      <p className="flex items-center">
                        <span className="mr-2">💊</span>
                        Products: {rep.products?.length || 0}
                      </p>
                      <p className="flex items-center">
                        <span className="mr-2">📅</span>
                        Visits: {rep.visit_schedule?.length || 0}
                      </p>
                    </div>

                    <div className="mb-4">
                      <p className="text-xs text-gray-500 mb-2">
                        Key Products:
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {rep.products?.slice(0, 3).map((product, index) => (
                          <span
                            key={index}
                            className="inline-flex px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded"
                          >
                            {product}
                          </span>
                        ))}
                        {rep.products && rep.products.length > 3 && (
                          <span className="inline-flex px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded">
                            +{rep.products.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-between">
                      <button
                        onClick={() => setSelectedRep(rep)}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                      >
                        View Details
                      </button>
                      <button
                        onClick={() => {
                          setSelectedRep(rep);
                          setShowVisitScheduleForm(true);
                          setVisitSchedule((prev) => ({
                            ...prev,
                            rep_id: rep.id,
                          }));
                        }}
                        className="text-green-600 hover:text-green-800 text-sm font-medium"
                      >
                        Schedule Visit
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === 'visits' && (
        <div className="bg-white rounded-lg shadow-md">
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Upcoming Visits
            </h3>

            <div className="space-y-4">
              {representatives?.flatMap(
                (rep: MedicalRepresentative) =>
                  rep.visit_schedule?.map((visit: any, index: number) => {
                    const repProfile = getRepProfile(rep.user_id);
                    return (
                      <div
                        key={`${rep.id}-${index}`}
                        className="border border-gray-200 rounded-lg p-4"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-medium text-gray-900">
                              {visit.purpose}
                            </h4>
                            <p className="text-sm text-gray-600">
                              Representative:{' '}
                              {repProfile
                                ? `${repProfile.first_name} ${repProfile.last_name}`
                                : 'Unknown'}
                            </p>
                            <p className="text-sm text-gray-600">
                              Company: {rep.company_name}
                            </p>
                            <p className="text-sm text-gray-600">
                              Doctor: {getDoctorName(visit.doctor_id)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-green-600">
                              {new Date(visit.visit_date).toLocaleDateString(
                                'en-IN'
                              )}
                            </p>
                            <p className="text-sm text-gray-500">
                              {visit.visit_time}
                            </p>
                          </div>
                        </div>
                        {visit.notes && (
                          <div className="mt-3 p-2 bg-gray-50 rounded text-sm text-gray-600">
                            <strong>Notes:</strong> {visit.notes}
                          </div>
                        )}
                      </div>
                    );
                  }) || []
              )}

              {representatives?.every(
                (rep: MedicalRepresentative) => !rep.visit_schedule?.length
              ) && (
                <div className="text-center py-8">
                  <div className="text-6xl mb-4">📅</div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    No Visits Scheduled
                  </h3>
                  <p className="text-gray-600">
                    No upcoming visits are currently scheduled.
                  </p>
                  <button
                    onClick={() => setShowVisitScheduleForm(true)}
                    className="mt-4 bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors"
                  >
                    Schedule a Visit
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'samples' && (
        <div className="bg-white rounded-lg shadow-md">
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Sample Inventory
            </h3>

            <div className="space-y-4">
              {representatives?.flatMap(
                (rep: MedicalRepresentative) =>
                  rep.samples_inventory?.map((sample, index) => {
                    const repProfile = getRepProfile(rep.user_id);
                    return (
                      <div
                        key={`${rep.id}-${index}`}
                        className="border border-gray-200 rounded-lg p-4"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-medium text-gray-900">
                              {sample.product_name}
                            </h4>
                            <p className="text-sm text-gray-600">
                              Representative:{' '}
                              {repProfile
                                ? `${repProfile.first_name} ${repProfile.last_name}`
                                : 'Unknown'}
                            </p>
                            <p className="text-sm text-gray-600">
                              {rep.company_name}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-purple-600">
                              {sample.quantity} units
                            </p>
                            <p className="text-sm text-gray-500">Available</p>
                            {sample.expiry_date && (
                              <p className="text-xs text-orange-600">
                                Expires:{' '}
                                {new Date(
                                  sample.expiry_date
                                ).toLocaleDateString('en-IN')}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="mt-3 flex justify-between">
                          <span className="inline-flex px-2 py-1 text-xs bg-purple-100 text-purple-800 rounded">
                            {sample.batch_number}
                          </span>
                          <button
                            onClick={() => {
                              setSelectedRep(rep);
                              setShowSampleRequestForm(true);
                              setSampleRequest((prev) => ({
                                ...prev,
                                rep_id: rep.id,
                                product_name: sample.product_name,
                              }));
                            }}
                            className="text-blue-600 hover:text-blue-800 text-sm"
                          >
                            Request Sample
                          </button>
                        </div>
                      </div>
                    );
                  }) || []
              )}

              {representatives?.every(
                (rep: MedicalRepresentative) => !rep.samples_inventory?.length
              ) && (
                <div className="text-center py-8">
                  <div className="text-6xl mb-4">📦</div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    No Samples Available
                  </h3>
                  <p className="text-gray-600">
                    No sample inventory is currently available.
                  </p>
                  <button
                    onClick={() => setShowSampleRequestForm(true)}
                    className="mt-4 bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 transition-colors"
                  >
                    Request Samples
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Company Distribution */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Company Distribution
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                ...new Set(
                  representatives?.map(
                    (rep: MedicalRepresentative) => rep.company_name
                  )
                ),
              ]
                .filter(Boolean)
                .map((company) => ({
                  company,
                  count: representatives.filter(
                    (rep: MedicalRepresentative) => rep.company_name === company
                  ).length,
                }))
                .sort((a, b) => b.count - a.count)
                .map(({ company, count }) => (
                  <div
                    key={company}
                    className="border border-gray-200 rounded-lg p-4"
                  >
                    <h4 className="font-medium text-gray-900">{company}</h4>
                    <p className="text-2xl font-bold text-blue-600">{count}</p>
                    <p className="text-sm text-gray-600">Representatives</p>
                  </div>
                ))}
            </div>
          </div>

          {/* Territory Coverage */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Territory Coverage
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                ...new Set(
                  representatives?.map(
                    (rep: MedicalRepresentative) => rep.territory
                  )
                ),
              ]
                .filter(Boolean)
                .map((territory) => ({
                  territory,
                  count: representatives.filter(
                    (rep: MedicalRepresentative) => rep.territory === territory
                  ).length,
                }))
                .sort((a, b) => b.count - a.count)
                .map(({ territory, count }) => (
                  <div
                    key={territory}
                    className="border border-gray-200 rounded-lg p-4 text-center"
                  >
                    <h4 className="font-medium text-gray-900">{territory}</h4>
                    <p className="text-xl font-bold text-green-600">{count}</p>
                    <p className="text-sm text-gray-600">Reps</p>
                  </div>
                ))}
            </div>
          </div>

          {/* Performance Metrics */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Performance Metrics
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-600 mb-2">
                  {representatives?.length
                    ? Math.round(
                        representatives.reduce(
                          (avg, rep) =>
                            avg + (rep.contact_doctors?.length || 0),
                          0
                        ) / representatives.length
                      )
                    : 0}
                </div>
                <div className="text-sm text-gray-600">
                  Avg Doctor Contacts per Rep
                </div>
              </div>

              <div className="text-center">
                <div className="text-3xl font-bold text-green-600 mb-2">
                  {representatives?.length
                    ? Math.round(
                        representatives.reduce(
                          (avg, rep) => avg + (rep.visit_schedule?.length || 0),
                          0
                        ) / representatives.length
                      )
                    : 0}
                </div>
                <div className="text-sm text-gray-600">Avg Visits per Rep</div>
              </div>

              <div className="text-center">
                <div className="text-3xl font-bold text-purple-600 mb-2">
                  {representatives?.length
                    ? Math.round(
                        representatives.reduce(
                          (avg, rep) => avg + (rep.products?.length || 0),
                          0
                        ) / representatives.length
                      )
                    : 0}
                </div>
                <div className="text-sm text-gray-600">
                  Avg Products per Rep
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Representative Modal */}
      {showCreateRepForm && (
        <div className={`fixed inset-0 bg-opacity-50 overflow-y-auto h-full w-full z-50 ${
          actualTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-600'
        }`}>
          <div className={`relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md ${
            actualTheme === 'dark' 
              ? 'bg-gray-800 border-gray-600' 
              : 'bg-white border-gray-300'
          }`}>
            <div className="mt-3">
              <div className="flex justify-between items-center mb-4">
                <h3 className={`text-lg font-medium ${
                  actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  Add New Medical Representative
                </h3>
                <button
                  onClick={() => setShowCreateRepForm(false)}
                  className={`${
                    actualTheme === 'dark' 
                      ? 'text-gray-400 hover:text-gray-200' 
                      : 'text-gray-400 hover:text-gray-500'
                  }`}
                >
                  <span className="sr-only">Close</span>
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Representative *
                    </label>
                    <select
                      value={newRep.user_id}
                      onChange={(e) =>
                        setNewRep({ ...newRep, user_id: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select User</option>
                      {userProfiles
                        ?.filter(
                          (profile) => profile.role === 'medical_representative'
                        )
                        .map((profile) => (
                          <option key={profile.user_id} value={profile.user_id}>
                            {profile.first_name} {profile.last_name} -{' '}
                            {profile.company_name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Company Name *
                    </label>
                    <select
                      value={newRep.company_name}
                      onChange={(e) =>
                        setNewRep({ ...newRep, company_name: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select Company</option>
                      {pharmaCompanies.map((company) => (
                        <option key={company} value={company}>
                          {company}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Territory *
                    </label>
                    <select
                      value={newRep.territory}
                      onChange={(e) =>
                        setNewRep({ ...newRep, territory: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select Territory</option>
                      {territories.map((territory) => (
                        <option key={territory} value={territory}>
                          {territory}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Products
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {commonProducts.map((product) => (
                        <button
                          key={product}
                          type="button"
                          onClick={() => toggleProduct(product)}
                          className={`px-3 py-1 text-xs rounded-full ${
                            newRep.products.includes(product)
                              ? 'bg-blue-100 text-blue-800 border border-blue-300'
                              : 'bg-gray-100 text-gray-800 border border-gray-300'
                          }`}
                        >
                          {product}
                        </button>
                      ))}
                    </div>
                    {newRep.products.length > 0 && (
                      <div className="mt-2">
                        <p className="text-xs text-gray-500">
                          Selected: {newRep.products.join(', ')}
                        </p>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Contact Doctors
                    </label>
                    <div className="border border-gray-300 rounded-md p-2 max-h-40 overflow-y-auto">
                      {doctors?.map((doctor: Doctor) => {
                        const profile = userProfiles?.find(
                          (p) => p.user_id === doctor.user_id
                        );
                        return (
                          <div
                            key={doctor.user_id}
                            className="flex items-center mb-2"
                          >
                            <input
                              type="checkbox"
                              id={`doctor-${doctor.user_id}`}
                              checked={newRep.contact_doctors.includes(
                                doctor.user_id
                              )}
                              onChange={() =>
                                toggleDoctorContact(doctor.user_id)
                              }
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <label
                              htmlFor={`doctor-${doctor.user_id}`}
                              className="ml-2 text-sm text-gray-700"
                            >
                              {profile
                                ? `Dr. ${profile.first_name} ${profile.last_name}`
                                : 'Unknown Doctor'}
                            </label>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  onClick={() => setShowCreateRepForm(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateRep}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700"
                >
                  Create Representative
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Visit Modal */}
      {showVisitScheduleForm && (
        <div className={`fixed inset-0 bg-opacity-50 overflow-y-auto h-full w-full z-50 ${
          actualTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-600'
        }`}>
          <div className={`relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md ${
            actualTheme === 'dark' 
              ? 'bg-gray-800 border-gray-600' 
              : 'bg-white border-gray-300'
          }`}>
            <div className="mt-3">
              <div className="flex justify-between items-center mb-4">
                <h3 className={`text-lg font-medium ${
                  actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  Schedule a Visit
                </h3>
                <button
                  onClick={() => setShowVisitScheduleForm(false)}
                  className={`${
                    actualTheme === 'dark' 
                      ? 'text-gray-400 hover:text-gray-200' 
                      : 'text-gray-400 hover:text-gray-500'
                  }`}
                >
                  <span className="sr-only">Close</span>
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Medical Representative *
                  </label>
                  <select
                    value={visitSchedule.rep_id}
                    onChange={(e) =>
                      setVisitSchedule({
                        ...visitSchedule,
                        rep_id: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select Representative</option>
                    {representatives?.map((rep) => {
                      const profile = getRepProfile(rep.user_id);
                      return (
                        <option key={rep.id} value={rep.id}>
                          {profile
                            ? `${profile.first_name} ${profile.last_name}`
                            : 'Unknown'}{' '}
                          - {rep.company_name}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Doctor *
                  </label>
                  <select
                    value={visitSchedule.doctor_id}
                    onChange={(e) =>
                      setVisitSchedule({
                        ...visitSchedule,
                        doctor_id: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select Doctor</option>
                    {doctors?.map((doctor) => {
                      const profile = userProfiles?.find(
                        (p) => p.user_id === doctor.user_id
                      );
                      return (
                        <option key={doctor.user_id} value={doctor.user_id}>
                          {profile
                            ? `Dr. ${profile.first_name} ${profile.last_name}`
                            : 'Unknown Doctor'}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Visit Date *
                    </label>
                    <input
                      type="date"
                      value={visitSchedule.visit_date}
                      onChange={(e) =>
                        setVisitSchedule({
                          ...visitSchedule,
                          visit_date: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Visit Time *
                    </label>
                    <input
                      type="time"
                      value={visitSchedule.visit_time}
                      onChange={(e) =>
                        setVisitSchedule({
                          ...visitSchedule,
                          visit_time: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Purpose *
                  </label>
                  <input
                    type="text"
                    value={visitSchedule.purpose}
                    onChange={(e) =>
                      setVisitSchedule({
                        ...visitSchedule,
                        purpose: e.target.value,
                      })
                    }
                    placeholder="Product discussion, sample delivery, etc."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Notes
                  </label>
                  <textarea
                    value={visitSchedule.notes}
                    onChange={(e) =>
                      setVisitSchedule({
                        ...visitSchedule,
                        notes: e.target.value,
                      })
                    }
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  onClick={() => setShowVisitScheduleForm(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleScheduleVisit}
                  className="px-4 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700"
                >
                  Schedule Visit
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sample Request Modal */}
      {showSampleRequestForm && (
        <div className={`fixed inset-0 bg-opacity-50 overflow-y-auto h-full w-full z-50 ${
          actualTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-600'
        }`}>
          <div className={`relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md ${
            actualTheme === 'dark' 
              ? 'bg-gray-800 border-gray-600' 
              : 'bg-white border-gray-300'
          }`}>
            <div className="mt-3">
              <div className="flex justify-between items-center mb-4">
                <h3 className={`text-lg font-medium ${
                  actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  Request Samples
                </h3>
                <button
                  onClick={() => setShowSampleRequestForm(false)}
                  className={`${
                    actualTheme === 'dark' 
                      ? 'text-gray-400 hover:text-gray-200' 
                      : 'text-gray-400 hover:text-gray-500'
                  }`}
                >
                  <span className="sr-only">Close</span>
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Medical Representative *
                  </label>
                  <select
                    value={sampleRequest.rep_id}
                    onChange={(e) =>
                      setSampleRequest({
                        ...sampleRequest,
                        rep_id: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select Representative</option>
                    {representatives?.map((rep) => {
                      const profile = getRepProfile(rep.user_id);
                      return (
                        <option key={rep.id} value={rep.id}>
                          {profile
                            ? `${profile.first_name} ${profile.last_name}`
                            : 'Unknown'}{' '}
                          - {rep.company_name}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Doctor *
                  </label>
                  <select
                    value={sampleRequest.doctor_id}
                    onChange={(e) =>
                      setSampleRequest({
                        ...sampleRequest,
                        doctor_id: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select Doctor</option>
                    {doctors?.map((doctor) => {
                      const profile = userProfiles?.find(
                        (p) => p.user_id === doctor.user_id
                      );
                      return (
                        <option key={doctor.user_id} value={doctor.user_id}>
                          {profile
                            ? `Dr. ${profile.first_name} ${profile.last_name}`
                            : 'Unknown Doctor'}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    value={sampleRequest.product_name}
                    onChange={(e) =>
                      setSampleRequest({
                        ...sampleRequest,
                        product_name: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={sampleRequest.quantity}
                    onChange={(e) =>
                      setSampleRequest({
                        ...sampleRequest,
                        quantity: parseInt(e.target.value) || 1,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Delivery Date
                  </label>
                  <input
                    type="date"
                    value={sampleRequest.delivery_date}
                    onChange={(e) =>
                      setSampleRequest({
                        ...sampleRequest,
                        delivery_date: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Notes
                  </label>
                  <textarea
                    value={sampleRequest.notes}
                    onChange={(e) =>
                      setSampleRequest({
                        ...sampleRequest,
                        notes: e.target.value,
                      })
                    }
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  onClick={() => setShowSampleRequestForm(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSampleRequest}
                  className="px-4 py-2 bg-purple-600 text-white rounded-md text-sm font-medium hover:bg-purple-700"
                >
                  Submit Request
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Representative Details Modal */}
      {selectedRep && (
        <div className={`fixed inset-0 bg-opacity-50 overflow-y-auto h-full w-full z-50 ${
          actualTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-600'
        }`}>
          <div className={`relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md ${
            actualTheme === 'dark' 
              ? 'bg-gray-800 border-gray-600' 
              : 'bg-white border-gray-300'
          }`}>
            <div className="mt-3">
              <div className="flex justify-between items-center mb-4">
                <h3 className={`text-lg font-medium ${
                  actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  Representative Details
                </h3>
                <button
                  onClick={() => setSelectedRep(null)}
                  className={`${
                    actualTheme === 'dark' 
                      ? 'text-gray-400 hover:text-gray-200' 
                      : 'text-gray-400 hover:text-gray-500'
                  }`}
                >
                  <span className="sr-only">Close</span>
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex items-center">
                  <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center text-white font-medium mr-4">
                    {getRepProfile(selectedRep.user_id)?.first_name?.charAt(0)}
                    {getRepProfile(selectedRep.user_id)?.last_name?.charAt(0)}
                  </div>
                  <div>
                    <h4 className="text-xl font-semibold text-gray-900">
                      {getRepProfile(selectedRep.user_id)?.first_name}{' '}
                      {getRepProfile(selectedRep.user_id)?.last_name}
                    </h4>
                    <p className="text-gray-600">{selectedRep.company_name}</p>
                    <p className="text-sm text-blue-600">
                      {selectedRep.territory}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Email</p>
                    <p className="text-gray-900">
                      {getRepProfile(selectedRep.user_id)?.email || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Phone</p>
                    <p className="text-gray-900">
                      {getRepProfile(selectedRep.user_id)?.phone || 'N/A'}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-500">Products</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selectedRep.products?.map((product, index) => (
                      <span
                        key={index}
                        className="inline-flex px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded"
                      >
                        {product}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Contact Doctors
                  </p>
                  <div className="mt-1 space-y-1">
                    {selectedRep.contact_doctors?.map((doctorId) => (
                      <p key={doctorId} className="text-gray-900">
                        {getDoctorName(doctorId)}
                      </p>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Upcoming Visits
                  </p>
                  <div className="mt-1 space-y-2">
                    {selectedRep.visit_schedule
                      ?.slice(0, 3)
                      .map((visit, index) => (
                        <div
                          key={index}
                          className="border-l-4 border-blue-500 pl-2"
                        >
                          <p className="text-gray-900">
                            {getDoctorName(visit.doctor_id)} -{' '}
                            {new Date(visit.visit_date).toLocaleDateString(
                              'en-IN'
                            )}
                          </p>
                          <p className="text-xs text-gray-500">
                            {visit.purpose}
                          </p>
                        </div>
                      ))}
                    {selectedRep.visit_schedule?.length > 3 && (
                      <p className="text-xs text-gray-500">
                        +{selectedRep.visit_schedule.length - 3} more visits
                      </p>
                    )}
                    {!selectedRep.visit_schedule?.length && (
                      <p className="text-gray-500 text-sm">
                        No upcoming visits
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  onClick={() => setSelectedRep(null)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    setShowVisitScheduleForm(true);
                    setVisitSchedule((prev) => ({
                      ...prev,
                      rep_id: selectedRep.id,
                    }));
                    setSelectedRep(null);
                  }}
                  className="px-4 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700"
                >
                  Schedule Visit
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MedicalRepresentatives;
