import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { TABLES } from '../../../lib/constants';
import { GovernmentScheme, Patient } from '../../../types/database';
import { Spinner, InlineSpinner } from '../../common';
import { supabase, handleSupabaseError } from '../../../lib/supabase';

// Government Schemes Component (enhanced from your original placeholder)
const GovernmentSchemes: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const [activeTab, setActiveTab] = useState('pmjay');
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateSchemeForm, setShowCreateSchemeForm] = useState(false);
  const [showPatientEnrollment, setShowPatientEnrollment] = useState(false);
  const [selectedScheme, setSelectedScheme] = useState<GovernmentScheme | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  
  const [newScheme, setNewScheme] = useState({
    scheme_name: '',
    scheme_type: 'pmjay' as 'pmjay' | 'abha' | 'state_scheme' | 'central_scheme',
    eligibility_criteria: '',
    coverage_amount: 0,
    status: 'active' as 'active' | 'inactive'
  });

  const [enrollmentData, setEnrollmentData] = useState({
    patient_id: '',
    scheme_id: '',
    abha_id: '',
    family_id: '',
    income_certificate: '',
    ration_card_number: ''
  });

  // Real-time data for government schemes and related entities
  const { data: schemes, loading: schemesLoading, refetch: refetchSchemes } = useRealTimeData('government_schemes');
  const { data: patients } = useRealTimeData(TABLES.PATIENTS);

  // PMJAY scheme templates
  const pmjayPackages = [
    { name: 'General Medicine', coverage: 50000, category: 'Basic' },
    { name: 'Cardiology', coverage: 200000, category: 'Specialty' },
    { name: 'Oncology', coverage: 500000, category: 'Super Specialty' },
    { name: 'Neurosurgery', coverage: 300000, category: 'Super Specialty' },
    { name: 'Orthopedics', coverage: 150000, category: 'Specialty' },
    { name: 'Emergency Services', coverage: 100000, category: 'Emergency' }
  ];

  // ABHA features
  const abhaFeatures = [
    'Digital Health ID',
    'Health Records Linkage',
    'Consent Management',
    'Healthcare Provider Registry',
    'Insurance Claim Processing',
    'Telemedicine Integration'
  ];

  // State schemes (examples)
  const stateSchemes = [
    { name: 'Mahatma Jyotiba Phule Jan Arogya Yojana', state: 'Maharashtra', coverage: 150000 },
    { name: 'Chief Minister Comprehensive Health Insurance Scheme', state: 'Tamil Nadu', coverage: 500000 },
    { name: 'Aarogyasri Health Care Trust', state: 'Telangana', coverage: 300000 },
    { name: 'Rashtriya Swasthya Bima Yojana', state: 'Multiple', coverage: 30000 }
  ];

  // Filter schemes based on active tab and search
  const filteredSchemes = schemes.filter((scheme: GovernmentScheme) => {
    const matchesTab = activeTab === 'all' || scheme.scheme_type === activeTab;
    const matchesSearch = searchTerm === '' || 
      scheme.scheme_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      scheme.eligibility_criteria?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || scheme.status === statusFilter;
    
    return matchesTab && matchesSearch && matchesStatus;
  });

  // Get enrolled patients count for a scheme
  const getEnrolledPatientsCount = (schemeId: string) => {
    const scheme = schemes.find((s: GovernmentScheme) => s.id === schemeId);
    return scheme?.beneficiaries?.length || 0;
  };

  // Get patients with ABHA ID
  const getPatientsWithABHA = () => {
    return patients.filter((patient: Patient) => patient.abha_id && patient.abha_id.trim() !== '');
  };

  // Handle create scheme
  const handleCreateScheme = async () => {
    try {
      const {
        scheme_name,
        scheme_type,
        eligibility_criteria,
        coverage_amount,
        status,
      } = newScheme;
      if (!scheme_name || !coverage_amount) {
        alert('Please provide scheme name and coverage amount');
        return;
      }
      // Prepare payload according to database schema
      const schemeData: any = {
        name: scheme_name,
        scheme_code: `SCM-${Date.now()}`,
        description: eligibility_criteria || null,
        benefits: coverage_amount || null,
        eligibility: eligibility_criteria || null,
        is_active: status === 'active',
        scheme_type,
        coverage_amount: coverage_amount || null,
        created_at: new Date().toISOString(),
      };
      const { error } = await supabase
        .from('govt_health_schemes')
        .insert([schemeData]);
      if (error) throw error;
      setShowCreateSchemeForm(false);
      setNewScheme({
        scheme_name: '',
        scheme_type: 'pmjay',
        eligibility_criteria: '',
        coverage_amount: 0,
        status: 'active',
      });
      refetchSchemes();
    } catch (error: any) {
      console.error('Error creating scheme:', error);
      alert(handleSupabaseError(error));
    }
  };

  // Handle patient enrollment
  const handlePatientEnrollment = async () => {
    try {
      const { patient_id, scheme_id } = enrollmentData;
      if (!patient_id || !scheme_id) {
        alert('Please select patient and scheme');
        return;
      }
      // Fetch existing beneficiaries array
      const { data: schemeData, error: fetchError } = await supabase
        .from('govt_health_schemes')
        .select('beneficiaries')
        .eq('id', scheme_id)
        .single();
      if (fetchError) throw fetchError;
      const currentBeneficiaries = schemeData?.beneficiaries || [];
      // Avoid duplicates
      const updatedBeneficiaries = currentBeneficiaries.includes(patient_id)
        ? currentBeneficiaries
        : [...currentBeneficiaries, patient_id];
      const { error: updateError } = await supabase
        .from('govt_health_schemes')
        .update({ beneficiaries: updatedBeneficiaries })
        .eq('id', scheme_id);
      if (updateError) throw updateError;
      setShowPatientEnrollment(false);
      setEnrollmentData({
        patient_id: '',
        scheme_id: '',
        abha_id: '',
        family_id: '',
        income_certificate: '',
        ration_card_number: '',
      });
      refetchSchemes();
    } catch (error: any) {
      console.error('Error enrolling patient:', error);
      alert(handleSupabaseError(error));
    }
  };

  // Generate ABHA ID (mock implementation)
  const generateABHAId = () => {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `91-${timestamp}-${random}`;
  };

  // Get status badge styling
  const getStatusBadge = (status: string) => {
    return status === 'active' 
      ? actualTheme === 'dark' ? 'bg-green-900/50 text-green-200' : 'bg-green-100 text-green-800'
      : actualTheme === 'dark' ? 'bg-red-900/50 text-red-200' : 'bg-red-100 text-red-800';
  };

  // Get scheme type badge styling
  const getSchemeBadge = (type: string) => {
    const typeStyles = {
      pmjay: actualTheme === 'dark' ? 'bg-blue-900/50 text-blue-200' : 'bg-blue-100 text-blue-800',
      abha: actualTheme === 'dark' ? 'bg-purple-900/50 text-purple-200' : 'bg-purple-100 text-purple-800',
      state_scheme: actualTheme === 'dark' ? 'bg-orange-900/50 text-orange-200' : 'bg-orange-100 text-orange-800',
      central_scheme: actualTheme === 'dark' ? 'bg-green-900/50 text-green-200' : 'bg-green-100 text-green-800'
    };
    return typeStyles[type as keyof typeof typeStyles] || (actualTheme === 'dark' ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-800');
  };

  if (schemesLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <InlineSpinner text="Loading government schemes..." />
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
              <span className="mr-3">🏛️</span>
              Government Schemes
            </h1>
            <p className={`mt-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
              PMJAY & ABHA integration for healthcare schemes
            </p>
          </div>
          
          {(profile?.role === 'admin' || profile?.role === 'receptionist') && (
            <div className="flex space-x-3">
              <button
                onClick={() => setShowPatientEnrollment(true)}
                className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors"
              >
                + Enroll Patient
              </button>
              <button
                onClick={() => setShowCreateSchemeForm(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                + Add Scheme
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className={`p-6 rounded-lg shadow-md ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="text-2xl font-bold text-blue-600">{schemes.length}</div>
          <div className={`text-sm ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>Active Schemes</div>
        </div>
        <div className={`p-6 rounded-lg shadow-md ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="text-2xl font-bold text-green-600">
            {schemes.reduce((sum: number, scheme: GovernmentScheme) => 
              sum + (scheme.beneficiaries?.length || 0), 0
            )}
          </div>
          <div className={`text-sm ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>Total Beneficiaries</div>
        </div>
        <div className={`p-6 rounded-lg shadow-md ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="text-2xl font-bold text-purple-600">
            {getPatientsWithABHA().length}
          </div>
          <div className={`text-sm ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>ABHA Linked Patients</div>
        </div>
        <div className={`p-6 rounded-lg shadow-md ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="text-2xl font-bold text-orange-600">
            ₹{schemes.reduce((sum: number, scheme: GovernmentScheme) => 
              sum + (scheme.coverage_amount || 0), 0
            ).toLocaleString()}
          </div>
          <div className={`text-sm ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>Total Coverage</div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className={`rounded-lg shadow-md mb-8 ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex">
            <button
              onClick={() => setActiveTab('pmjay')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'pmjay'
                  ? 'border-blue-500 text-blue-600'
                  : `border-transparent ${actualTheme === 'dark' ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'} hover:border-gray-300`
              }`}
            >
              🏥 PM-JAY
            </button>
            <button
              onClick={() => setActiveTab('abha')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'abha'
                  ? 'border-blue-500 text-blue-600'
                  : `border-transparent ${actualTheme === 'dark' ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'} hover:border-gray-300`
              }`}
            >
              🆔 ABHA
            </button>
            <button
              onClick={() => setActiveTab('state_scheme')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'state_scheme'
                  ? 'border-blue-500 text-blue-600'
                  : `border-transparent ${actualTheme === 'dark' ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'} hover:border-gray-300`
              }`}
            >
              🗺️ State Schemes
            </button>
            <button
              onClick={() => setActiveTab('all')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'all'
                  ? 'border-blue-500 text-blue-600'
                  : `border-transparent ${actualTheme === 'dark' ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'} hover:border-gray-300`
              }`}
            >
              📋 All Schemes
            </button>
          </nav>
        </div>

        {/* Filters */}
        <div className="p-6">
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
              <label className={`block text-sm font-medium mb-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                Search Schemes
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search schemes..."
                className={`px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${actualTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'pmjay' && (
        <div className="space-y-6">
          {/* PMJAY Information */}
          <div className={`rounded-lg p-6 border ${actualTheme === 'dark' ? 'bg-blue-900/30 border-blue-700' : 'bg-blue-50 border-blue-200'}`}>
            <h3 className={`text-lg font-semibold mb-4 ${actualTheme === 'dark' ? 'text-blue-200' : 'text-blue-900'}`}>
              🏥 Pradhan Mantri Jan Arogya Yojana (PM-JAY)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className={`mb-4 ${actualTheme === 'dark' ? 'text-blue-300' : 'text-blue-800'}`}>
                  PM-JAY provides health coverage of ₹5 lakh per family per year for secondary and tertiary care hospitalization.
                </p>
                <div className="space-y-2 text-sm">
                  <p><strong>Coverage:</strong> ₹5,00,000 per family per year</p>
                  <p><strong>Beneficiaries:</strong> 12+ crore families</p>
                  <p><strong>Hospitals:</strong> 24,000+ empaneled</p>
                  <p><strong>Procedures:</strong> 1,900+ medical packages</p>
                </div>
              </div>
              <div>
                <h4 className={`font-semibold mb-2 ${actualTheme === 'dark' ? 'text-blue-200' : 'text-blue-900'}`}>Treatment Packages</h4>
                <div className="space-y-2">
                  {pmjayPackages.map((pkg, index) => (
                    <div key={index} className={`flex justify-between p-2 rounded border ${actualTheme === 'dark' ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-200'}`}>
                      <span className="text-sm">{pkg.name}</span>
                      <span className="text-sm font-medium text-blue-600">
                        ₹{pkg.coverage.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* PMJAY Schemes */}
          <div className={`rounded-lg shadow-md ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="p-6">
              <h3 className={`text-lg font-semibold mb-4 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>PM-JAY Enrolled Patients</h3>
              {filteredSchemes.filter(s => s.scheme_type === 'pmjay').length === 0 ? (
                <div className="text-center py-8">
                  <p className={`${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>No PM-JAY enrollments found</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredSchemes.filter(s => s.scheme_type === 'pmjay').map((scheme: GovernmentScheme) => (
                    <div key={scheme.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className={`font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{scheme.scheme_name}</h4>
                          <p className={`text-sm mt-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>{scheme.eligibility_criteria}</p>
                          <p className="text-sm text-blue-600 mt-1">
                            Coverage: ₹{scheme.coverage_amount?.toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getSchemeBadge(scheme.scheme_type)}`}>
                            PM-JAY
                          </span>
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(scheme.status)}`}>
                            {scheme.status.toUpperCase()}
                          </span>
                        </div>
                      </div>
                      <div className={`mt-2 text-sm ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                        {getEnrolledPatientsCount(scheme.id)} beneficiaries enrolled
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'abha' && (
        <div className="space-y-6">
          {/* ABHA Information */}
          <div className={`rounded-lg p-6 border ${actualTheme === 'dark' ? 'bg-purple-900/30 border-purple-700' : 'bg-purple-50 border-purple-200'}`}>
            <h3 className={`text-lg font-semibold mb-4 ${actualTheme === 'dark' ? 'text-purple-200' : 'text-purple-900'}`}>
              🆔 Ayushman Bharat Health Account (ABHA)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className={`mb-4 ${actualTheme === 'dark' ? 'text-purple-300' : 'text-purple-800'}`}>
                  ABHA provides a unique health ID to every citizen, enabling seamless access to health services and maintaining health records digitally.
                </p>
                <div className="space-y-2 text-sm">
                  <p><strong>Total Registrations:</strong> {getPatientsWithABHA().length} patients</p>
                  <p><strong>Digital Health Records:</strong> Linked</p>
                  <p><strong>Interoperability:</strong> Enabled</p>
                  <p><strong>Consent Management:</strong> Active</p>
                </div>
              </div>
              <div>
                <h4 className={`font-semibold mb-2 ${actualTheme === 'dark' ? 'text-purple-200' : 'text-purple-900'}`}>ABHA Features</h4>
                <div className="space-y-2">
                  {abhaFeatures.map((feature, index) => (
                    <div key={index} className={`flex items-center p-2 rounded border ${actualTheme === 'dark' ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-200'}`}>
                      <span className="text-green-500 mr-2">✓</span>
                      <span className="text-sm">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ABHA Patients */}
          <div className={`rounded-lg shadow-md ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className={`text-lg font-semibold ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>ABHA Linked Patients</h3>
                <button
                  onClick={() => {
                    const newId = generateABHAId();
                    alert(`Generated ABHA ID: ${newId}`);
                  }}
                  className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 transition-colors"
                >
                  Generate ABHA ID
                </button>
              </div>
              
              {getPatientsWithABHA().length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-6xl mb-4">🆔</div>
                  <h3 className={`text-lg font-semibold mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>No ABHA Linked Patients</h3>
                  <p className={`${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>No patients have been linked with ABHA ID yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {getPatientsWithABHA().map((patient: Patient) => (
                    <div key={patient.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center mb-3">
                        <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center text-white font-medium mr-3">
                          {patient.first_name?.charAt(0)}{patient.last_name?.charAt(0)}
                        </div>
                        <div>
                          <h4 className={`font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                            {patient.first_name} {patient.last_name}
                          </h4>
                          <p className={`text-sm ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>{patient.phone}</p>
                        </div>
                      </div>
                      <div className={`p-3 rounded ${actualTheme === 'dark' ? 'bg-purple-900/50' : 'bg-purple-50'}`}>
                        <p className={`text-sm font-medium ${actualTheme === 'dark' ? 'text-purple-200' : 'text-purple-900'}`}>ABHA ID</p>
                        <p className={`text-lg font-mono ${actualTheme === 'dark' ? 'text-purple-300' : 'text-purple-700'}`}>{patient.abha_id}</p>
                      </div>
                      <div className="mt-3 flex justify-between text-sm">
                        <button className="text-purple-600 hover:text-purple-800">
                          View Records
                        </button>
                        <button className="text-blue-600 hover:text-blue-800">
                          Update Info
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'state_scheme' && (
        <div className="space-y-6">
          {/* State Schemes Information */}
          <div className={`rounded-lg p-6 border ${actualTheme === 'dark' ? 'bg-orange-900/30 border-orange-700' : 'bg-orange-50 border-orange-200'}`}>
            <h3 className={`text-lg font-semibold mb-4 ${actualTheme === 'dark' ? 'text-orange-200' : 'text-orange-900'}`}>
              🗺️ State Health Insurance Schemes
            </h3>
            <p className={`mb-4 ${actualTheme === 'dark' ? 'text-orange-300' : 'text-orange-800'}`}>
              State-specific health insurance schemes providing additional coverage and benefits to residents.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {stateSchemes.map((scheme, index) => (
                <div key={index} className={`p-4 rounded border ${actualTheme === 'dark' ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-200'}`}>
                  <h4 className={`font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{scheme.name}</h4>
                  <p className={`text-sm ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>State: {scheme.state}</p>
                  <p className="text-sm text-orange-600 font-medium">
                    Coverage: ₹{scheme.coverage.toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* State Scheme Enrollments */}
          <div className={`rounded-lg shadow-md ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="p-6">
              <h3 className={`text-lg font-semibold mb-4 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>State Scheme Enrollments</h3>
              {filteredSchemes.filter(s => s.scheme_type === 'state_scheme').length === 0 ? (
                <div className="text-center py-8">
                  <p className={`${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>No state scheme enrollments found</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredSchemes.filter(s => s.scheme_type === 'state_scheme').map((scheme: GovernmentScheme) => (
                    <div key={scheme.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className={`font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{scheme.scheme_name}</h4>
                          <p className={`text-sm mt-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>{scheme.eligibility_criteria}</p>
                          <p className="text-sm text-orange-600 mt-1">
                            Coverage: ₹{scheme.coverage_amount?.toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getSchemeBadge(scheme.scheme_type)}`}>
                            State Scheme
                          </span>
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(scheme.status)}`}>
                            {scheme.status.toUpperCase()}
                          </span>
                        </div>
                      </div>
                      <div className={`mt-2 text-sm ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                        {getEnrolledPatientsCount(scheme.id)} beneficiaries enrolled
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'all' && (
        <div className={`rounded-lg shadow-md ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
          {filteredSchemes.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🏛️</div>
              <h3 className={`text-lg font-semibold mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>No Schemes Found</h3>
              <p className={`mb-4 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                {schemes.length === 0 
                  ? "No government schemes have been added yet." 
                  : "No schemes match your current filters."
                }
              </p>
              {(profile?.role === 'admin' || profile?.role === 'receptionist') && (
                <button
                  onClick={() => setShowCreateSchemeForm(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                >
                  Add First Scheme
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className={actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}>
                  <tr>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                      Scheme Name
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                      Type
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                      Coverage
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                      Beneficiaries
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                      Status
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className={`divide-y divide-gray-200 ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
                  {filteredSchemes.map((scheme: GovernmentScheme) => (
                    <tr key={scheme.id} className={actualTheme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`text-sm font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                          {scheme.scheme_name}
                        </div>
                        <div className={`text-sm ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                          {scheme.eligibility_criteria?.slice(0, 50)}...
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getSchemeBadge(scheme.scheme_type)}`}>
                          {scheme.scheme_type.replace('_', ' ').toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                          ₹{scheme.coverage_amount?.toLocaleString()}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                          {getEnrolledPatientsCount(scheme.id)} enrolled
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(scheme.status)}`}>
                          {scheme.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => setSelectedScheme(scheme)}
                            className="text-blue-600 hover:text-blue-900"
                          >
                            View
                          </button>
                          <button className="text-green-600 hover:text-green-900">
                            Edit
                          </button>
                          <button className="text-purple-600 hover:text-purple-900">
                            Enroll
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

      {/* Create Scheme Modal */}
      {showCreateSchemeForm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className={`relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md ${actualTheme === 'dark' ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-300'}`}>
            <div className="mt-3">
              <h3 className={`text-lg font-medium mb-4 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                Add New Government Scheme
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className={`block text-sm font-medium mb-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Scheme Name *
                  </label>
                  <input
                    type="text"
                    value={newScheme.scheme_name}
                    onChange={(e) => setNewScheme({...newScheme, scheme_name: e.target.value})}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${actualTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    required
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Scheme Type *
                  </label>
                  <select
                    value={newScheme.scheme_type}
                    onChange={(e) => setNewScheme({...newScheme, scheme_type: e.target.value as any})}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${actualTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    required
                  >
                    <option value="pmjay">PM-JAY</option>
                    <option value="abha">ABHA</option>
                    <option value="state_scheme">State Scheme</option>
                    <option value="central_scheme">Central Scheme</option>
                  </select>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Coverage Amount (₹) *
                  </label>
                  <input
                    type="number"
                    value={newScheme.coverage_amount}
                    onChange={(e) => setNewScheme({...newScheme, coverage_amount: parseInt(e.target.value) || 0})}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${actualTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    min="0"
                    required
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Eligibility Criteria *
                  </label>
                  <textarea
                    value={newScheme.eligibility_criteria}
                    onChange={(e) => setNewScheme({...newScheme, eligibility_criteria: e.target.value})}
                    rows={4}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${actualTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    placeholder="Describe the eligibility criteria for this scheme..."
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowCreateSchemeForm(false)}
                  className={`px-4 py-2 rounded-md transition-colors ${actualTheme === 'dark' ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-300 text-gray-700 hover:bg-gray-400'}`}
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateScheme}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Add Scheme
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Patient Enrollment Modal */}
      {showPatientEnrollment && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className={`relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md ${actualTheme === 'dark' ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-300'}`}>
            <div className="mt-3">
              <h3 className={`text-lg font-medium mb-4 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                Enroll Patient in Government Scheme
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className={`block text-sm font-medium mb-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Patient *
                  </label>
                  <select
                    value={enrollmentData.patient_id}
                    onChange={(e) => setEnrollmentData({...enrollmentData, patient_id: e.target.value})}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${actualTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    required
                  >
                    <option value="">Select Patient</option>
                    {patients.map((patient: Patient) => (
                      <option key={patient.id} value={patient.user_id}>
                        {patient.first_name} {patient.last_name} - {patient.phone}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Government Scheme *
                  </label>
                  <select
                    value={enrollmentData.scheme_id}
                    onChange={(e) => setEnrollmentData({...enrollmentData, scheme_id: e.target.value})}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${actualTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    required
                  >
                    <option value="">Select Scheme</option>
                    {schemes.filter((s: GovernmentScheme) => s.status === 'active').map((scheme: GovernmentScheme) => (
                      <option key={scheme.id} value={scheme.id}>
                        {scheme.scheme_name} - ₹{scheme.coverage_amount?.toLocaleString()}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                      ABHA ID
                    </label>
                    <input
                      type="text"
                      value={enrollmentData.abha_id}
                      onChange={(e) => setEnrollmentData({...enrollmentData, abha_id: e.target.value})}
                      className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${actualTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                      placeholder="91-XXXXXX-XXX"
                    />
                    <button
                      type="button"
                      onClick={() => setEnrollmentData({...enrollmentData, abha_id: generateABHAId()})}
                      className="mt-1 text-xs text-blue-600 hover:text-blue-800"
                    >
                      Generate ABHA ID
                    </button>
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                      Family ID
                    </label>
                    <input
                      type="text"
                      value={enrollmentData.family_id}
                      onChange={(e) => setEnrollmentData({...enrollmentData, family_id: e.target.value})}
                      className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${actualTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                      placeholder="Family identification number"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                      Income Certificate Number
                    </label>
                    <input
                      type="text"
                      value={enrollmentData.income_certificate}
                      onChange={(e) => setEnrollmentData({...enrollmentData, income_certificate: e.target.value})}
                      className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${actualTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                      placeholder="Income certificate number"
                    />
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                      Ration Card Number
                    </label>
                    <input
                      type="text"
                      value={enrollmentData.ration_card_number}
                      onChange={(e) => setEnrollmentData({...enrollmentData, ration_card_number: e.target.value})}
                      className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${actualTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                      placeholder="Ration card number"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowPatientEnrollment(false)}
                  className={`px-4 py-2 rounded-md transition-colors ${actualTheme === 'dark' ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-300 text-gray-700 hover:bg-gray-400'}`}
                >
                  Cancel
                </button>
                <button
                  onClick={handlePatientEnrollment}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                >
                  Enroll Patient
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Scheme Details Modal */}
      {selectedScheme && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className={`relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md ${actualTheme === 'dark' ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-300'}`}>
            <div className="mt-3">
              <div className="flex justify-between items-center mb-6">
                <h3 className={`text-lg font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  Scheme Details - {selectedScheme.scheme_name}
                </h3>
                <button
                  onClick={() => setSelectedScheme(null)}
                  className={`${actualTheme === 'dark' ? 'text-gray-400 hover:text-gray-200' : 'text-gray-400 hover:text-gray-600'}`}
                >
                  ✕
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <h4 className={`font-semibold mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Scheme Information</h4>
                    <div className="space-y-2 text-sm">
                      <p><strong>Name:</strong> {selectedScheme.scheme_name}</p>
                      <p><strong>Type:</strong> 
                        <span className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getSchemeBadge(selectedScheme.scheme_type)}`}>
                          {selectedScheme.scheme_type.replace('_', ' ').toUpperCase()}
                        </span>
                      </p>
                      <p><strong>Coverage Amount:</strong> ₹{selectedScheme.coverage_amount?.toLocaleString()}</p>
                      <p><strong>Status:</strong> 
                        <span className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(selectedScheme.status)}`}>
                          {selectedScheme.status.toUpperCase()}
                        </span>
                      </p>
                      <p><strong>Total Beneficiaries:</strong> {getEnrolledPatientsCount(selectedScheme.id)}</p>
                    </div>
                  </div>

                  <div>
                    <h4 className={`font-semibold mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Eligibility Criteria</h4>
                    <p className={`text-sm p-3 rounded-md ${actualTheme === 'dark' ? 'text-gray-300 bg-gray-700' : 'text-gray-600 bg-gray-50'}`}>
                      {selectedScheme.eligibility_criteria}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h4 className={`font-semibold mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Beneficiaries</h4>
                    <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-md p-3">
                      {selectedScheme.beneficiaries && selectedScheme.beneficiaries.length > 0 ? (
                        <div className="space-y-2">
                          {selectedScheme.beneficiaries.map((beneficiaryId, index) => {
                            const patient = patients.find((p: Patient) => p.user_id === beneficiaryId);
                            return (
                              <div key={index} className="flex items-center justify-between py-2 border-b border-gray-100">
                                <div>
                                  <div className={`font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                                    {patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown Patient'}
                                  </div>
                                  <div className={`text-sm ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                                    {patient?.phone || 'No phone'}
                                  </div>
                                </div>
                                <div className="text-sm text-green-600">Enrolled</div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className={`text-center py-4 ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                          No beneficiaries enrolled yet
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setSelectedScheme(null)}
                  className={`px-4 py-2 rounded-md transition-colors ${actualTheme === 'dark' ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-300 text-gray-700 hover:bg-gray-400'}`}
                >
                  Close
                </button>
                <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">
                  Edit Scheme
                </button>
                <button
                  onClick={() => {
                    setSelectedScheme(null);
                    setShowPatientEnrollment(true);
                  }}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                >
                  Enroll Patient
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GovernmentSchemes;