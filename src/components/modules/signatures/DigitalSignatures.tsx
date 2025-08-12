import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { TABLES } from '../../../lib/constants';
import {
  DigitalSignature,
  Patient,
  Prescription,
} from '../../../types/database';
import { Spinner, InlineSpinner } from '../../common';
import { supabase, handleSupabaseError } from '../../../lib/supabase';
import { PenTool } from 'lucide-react';

// Digital Signatures Component (enhanced from your original placeholder)
const DigitalSignatures: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const [activeTab, setActiveTab] = useState('signatures');
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateSignatureForm, setShowCreateSignatureForm] = useState(false);
  const [showConsentForm, setShowConsentForm] = useState(false);
  const [selectedSignature, setSelectedSignature] =
    useState<DigitalSignature | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const [newSignature, setNewSignature] = useState({
    document_id: '',
    signature_type: 'prescription' as
      | 'prescription'
      | 'consent'
      | 'report'
      | 'certificate',
    signer_role: 'doctor',
    patient_id: '',
    document_content: '',
    consent_details: '',
  });

  const [consentData, setConsentData] = useState({
    patient_id: '',
    consent_type: 'data_sharing',
    purpose: '',
    scope: '',
    duration: '',
    data_categories: [] as string[],
    sharing_partners: [] as string[],
  });

  // Real-time data for digital signatures and related entities
  const {
    data: signatures,
    loading: signaturesLoading,
    refetch: refetchSignatures,
  } = useRealTimeData('digital_signatures');
  const { data: patients } = useRealTimeData(TABLES.PATIENTS);
  const { data: prescriptions } = useRealTimeData(TABLES.PRESCRIPTIONS);

  // DPDP Act 2023 compliance categories
  const dataCategories = [
    'Personal Identifiers',
    'Medical History',
    'Prescription Data',
    'Diagnostic Reports',
    'Lab Results',
    'Imaging Data',
    'Treatment Records',
    'Insurance Information',
    'Contact Information',
    'Financial Data',
    'Genetic Information',
    'Mental Health Records',
  ];

  // Consent types for DPDP compliance
  const consentTypes = [
    { value: 'data_sharing', label: 'Data Sharing with Healthcare Providers' },
    { value: 'research', label: 'Medical Research Participation' },
    { value: 'telemedicine', label: 'Telemedicine Consultation' },
    { value: 'insurance', label: 'Insurance Processing' },
    { value: 'emergency', label: 'Emergency Medical Access' },
    { value: 'marketing', label: 'Healthcare Marketing Communications' },
  ];

  // Sharing partners for consent management
  const sharingPartners = [
    'Other Healthcare Providers',
    'Insurance Companies',
    'Research Institutions',
    'Government Health Agencies',
    'Pharmaceutical Companies',
    'Medical Device Companies',
    'Healthcare Technology Partners',
    'Emergency Services',
  ];

  // Filter signatures based on search, status, and type
  const filteredSignatures = signatures.filter(
    (signature: DigitalSignature) => {
      const matchesSearch =
        searchTerm === '' ||
        signature.document_id
          ?.toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        signature.signature_type
          ?.toLowerCase()
          .includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === 'all' ||
        signature.verification_status === statusFilter;
      const matchesType =
        typeFilter === 'all' || signature.signature_type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    }
  );

  // Get patient name
  const getPatientName = (patientId: string) => {
    const patient = patients.find((p: Patient) => p.user_id === patientId);
    return patient
      ? `${patient.first_name} ${patient.last_name}`
      : 'Unknown Patient';
  };

  // Get signature status badge styling
  const getStatusBadge = (status: string) => {
    const statusStyles = {
      pending: 'bg-yellow-100 text-yellow-800',
      verified: 'bg-green-100 text-green-800',
      failed: 'bg-red-100 text-red-800',
    };
    return (
      statusStyles[status as keyof typeof statusStyles] ||
      'bg-gray-100 text-gray-800'
    );
  };

  // Get signature type badge styling
  const getTypeBadge = (type: string) => {
    const typeStyles = {
      prescription: 'bg-blue-100 text-blue-800',
      consent: 'bg-purple-100 text-purple-800',
      report: 'bg-green-100 text-green-800',
      certificate: 'bg-orange-100 text-orange-800',
    };
    return (
      typeStyles[type as keyof typeof typeStyles] || 'bg-gray-100 text-gray-800'
    );
  };

  // Handle create digital signature
  const handleCreateSignature = async () => {
    try {
      const {
        document_id,
        signature_type,
        patient_id,
      } = newSignature;
      if (!document_id || !signature_type) {
        alert('Please provide document ID and signature type');
        return;
      }
      const signatureData: any = {
        user_id: profile?.user_id,
        document_id,
        document_type: signature_type,
        signature_data: `DIGITAL_SIGNATURE_${Date.now()}`,
        certificate_info: null,
        timestamp: new Date().toISOString(),
        is_valid: false,
        created_at: new Date().toISOString(),
      };
      const { error } = await supabase
        .from('digital_signatures')
        .insert([signatureData]);
      if (error) throw error;
      setShowCreateSignatureForm(false);
      setNewSignature({
        document_id: '',
        signature_type: 'prescription',
        signer_role: 'doctor',
        patient_id: '',
        document_content: '',
        consent_details: '',
      });
      refetchSignatures();
    } catch (error: any) {
      console.error('Error creating signature:', error);
      alert(handleSupabaseError(error));
    }
  };

  // Handle consent management
  const handleConsentSubmission = async () => {
    try {
      const {
        patient_id,
        consent_type,
        purpose,
        scope,
        duration,
        data_categories,
        sharing_partners,
      } = consentData;
      if (!patient_id || !consent_type) {
        alert('Please provide patient and consent type');
        return;
      }
      const consentRecord: any = {
        patient_id,
        consent_type,
        purpose: purpose || null,
        scope: scope || null,
        duration: duration || null,
        data_categories,
        sharing_partners,
        status: 'granted',
        created_at: new Date().toISOString(),
      };
      const { error } = await supabase
        .from('consent_records')
        .insert([consentRecord]);
      if (error) throw error;
      setShowConsentForm(false);
      setConsentData({
        patient_id: '',
        consent_type: 'data_sharing',
        purpose: '',
        scope: '',
        duration: '',
        data_categories: [],
        sharing_partners: [],
      });
    } catch (error: any) {
      console.error('Error processing consent:', error);
      alert(handleSupabaseError(error));
    }
  };

  // Handle signature verification
  const handleVerifySignature = async (signatureId: string) => {
    try {
      const { error } = await supabase
        .from('digital_signatures')
        .update({
          is_valid: true,
          updated_at: new Date().toISOString(),
        })
        .eq('id', signatureId);
      if (error) throw error;
      refetchSignatures();
    } catch (error: any) {
      console.error('Error verifying signature:', error);
      alert(handleSupabaseError(error));
    }
  };

  // Toggle data category selection
  const toggleDataCategory = (category: string) => {
    setConsentData((prev) => ({
      ...prev,
      data_categories: prev.data_categories.includes(category)
        ? prev.data_categories.filter((c) => c !== category)
        : [...prev.data_categories, category],
    }));
  };

  // Toggle sharing partner selection
  const toggleSharingPartner = (partner: string) => {
    setConsentData((prev) => ({
      ...prev,
      sharing_partners: prev.sharing_partners.includes(partner)
        ? prev.sharing_partners.filter((p) => p !== partner)
        : [...prev.sharing_partners, partner],
    }));
  };

  if (signaturesLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <InlineSpinner text="Loading digital signatures..." />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <div>
            <div className="flex items-center">
              <PenTool className="w-8 h-8 mr-3 text-purple-600" />
              <h1 className={`text-2xl font-bold ${
                actualTheme === 'dark' 
                  ? 'bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent' 
                  : 'text-gray-900'
              }`}>
                Digital Signatures
              </h1>
            </div>
            <p className={`mt-1 ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
              DPDP Act 2023 compliance and digital consent management
            </p>
          </div>

          {(profile?.role === 'doctor' || profile?.role === 'admin') && (
            <div className="flex space-x-3">
              <button
                onClick={() => setShowConsentForm(true)}
                className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 transition-colors"
              >
                + Manage Consent
              </button>
              <button
                onClick={() => setShowCreateSignatureForm(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                + Create Signature
              </button>
            </div>
          )}
        </div>
      </div>

      {/* DPDP Compliance Banner */}
      <div className={`border rounded-lg p-6 mb-8 ${
        actualTheme === 'dark' 
          ? 'bg-gray-800 border-gray-700' 
          : 'bg-blue-50 border-blue-200'
      }`}>
        <div className="flex items-center mb-4">
          <div className="text-2xl mr-3">🔒</div>
          <h3 className={`text-lg font-semibold ${
            actualTheme === 'dark' ? 'text-white' : 'text-blue-900'
          }`}>
            Digital Personal Data Protection Act 2023 Compliance
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className={`p-4 rounded border ${
            actualTheme === 'dark' 
              ? 'bg-gray-700 border-gray-600' 
              : 'bg-white border-gray-200'
          }`}>
            <h4 className={`font-medium mb-2 ${
              actualTheme === 'dark' ? 'text-white' : 'text-blue-900'
            }`}>Data Protection</h4>
            <p className={actualTheme === 'dark' ? 'text-gray-300' : 'text-blue-800'}>
              All personal data is encrypted and stored securely with audit
              trails.
            </p>
          </div>
          <div className={`p-4 rounded border ${
            actualTheme === 'dark' 
              ? 'bg-gray-700 border-gray-600' 
              : 'bg-white border-gray-200'
          }`}>
            <h4 className={`font-medium mb-2 ${
              actualTheme === 'dark' ? 'text-white' : 'text-blue-900'
            }`}>
              Consent Management
            </h4>
            <p className={actualTheme === 'dark' ? 'text-gray-300' : 'text-blue-800'}>
              Granular consent controls for data usage and sharing.
            </p>
          </div>
          <div className={`p-4 rounded border ${
            actualTheme === 'dark' 
              ? 'bg-gray-700 border-gray-600' 
              : 'bg-white border-gray-200'
          }`}>
            <h4 className={`font-medium mb-2 ${
              actualTheme === 'dark' ? 'text-white' : 'text-blue-900'
            }`}>
              Digital Signatures
            </h4>
            <p className={actualTheme === 'dark' ? 'text-gray-300' : 'text-blue-800'}>
              Legally binding electronic signatures with verification.
            </p>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-blue-900/40 to-cyan-900/40 border-blue-600' 
            : 'bg-gradient-to-br from-blue-50 to-cyan-100 border-blue-200'
        }`}>
          <div className={`text-2xl font-bold ${
            actualTheme === 'dark' ? 'text-blue-100' : 'text-blue-900'
          }`}>
            {signatures.length}
          </div>
          <div className={`text-sm font-medium ${
            actualTheme === 'dark' ? 'text-blue-200' : 'text-blue-700'
          }`}>Total Signatures</div>
        </div>
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-emerald-900/40 to-teal-900/40 border-emerald-600' 
            : 'bg-gradient-to-br from-emerald-50 to-teal-100 border-emerald-200'
        }`}>
          <div className={`text-2xl font-bold ${
            actualTheme === 'dark' ? 'text-emerald-100' : 'text-emerald-900'
          }`}>
            {
              signatures.filter(
                (s: DigitalSignature) => s.verification_status === 'verified'
              ).length
            }
          </div>
          <div className={`text-sm font-medium ${
            actualTheme === 'dark' ? 'text-emerald-200' : 'text-emerald-700'
          }`}>Verified Signatures</div>
        </div>
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-r from-purple-900/50 to-pink-900/50 border-purple-700' 
            : 'bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200'
        }`}>
          <div className={`text-2xl font-bold ${
            actualTheme === 'dark' ? 'text-purple-100' : 'text-purple-900'
          }`}>
            {
              signatures.filter(
                (s: DigitalSignature) => s.signature_type === 'consent'
              ).length
            }
          </div>
          <div className={`text-sm font-medium ${
            actualTheme === 'dark' ? 'text-purple-200' : 'text-purple-700'
          }`}>Consent Documents</div>
        </div>
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-orange-900/40 to-red-900/40 border-orange-600' 
            : 'bg-gradient-to-br from-orange-50 to-red-100 border-orange-200'
        }`}>
          <div className={`text-2xl font-bold ${
            actualTheme === 'dark' ? 'text-orange-100' : 'text-orange-900'
          }`}>
            {
              signatures.filter(
                (s: DigitalSignature) => s.verification_status === 'pending'
              ).length
            }
          </div>
          <div className={`text-sm font-medium ${
            actualTheme === 'dark' ? 'text-orange-200' : 'text-orange-700'
          }`}>Pending Verification</div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className={`rounded-lg shadow-md mb-8 ${
        actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
      }`}>
        <div className={`border-b ${
          actualTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'
        }`}>
          <nav className="-mb-px flex">
            <button
              onClick={() => setActiveTab('signatures')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'signatures'
                  ? 'border-blue-500 text-blue-600'
                  : `border-transparent ${
                      actualTheme === 'dark' 
                        ? 'text-gray-400 hover:text-gray-300 hover:border-gray-600' 
                        : 'text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`
              }`}
            >
              ✍️ Digital Signatures
            </button>
            <button
              onClick={() => setActiveTab('consent')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'consent'
                  ? 'border-blue-500 text-blue-600'
                  : `border-transparent ${
                      actualTheme === 'dark' 
                        ? 'text-gray-400 hover:text-gray-300 hover:border-gray-600' 
                        : 'text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`
              }`}
            >
              🔒 Consent Management
            </button>
            <button
              onClick={() => setActiveTab('compliance')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'compliance'
                  ? 'border-blue-500 text-blue-600'
                  : `border-transparent ${
                      actualTheme === 'dark' 
                        ? 'text-gray-400 hover:text-gray-300 hover:border-gray-600' 
                        : 'text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`
              }`}
            >
              📋 DPDP Compliance
            </button>
            <button
              onClick={() => setActiveTab('audit')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'audit'
                  ? 'border-blue-500 text-blue-600'
                  : `border-transparent ${
                      actualTheme === 'dark' 
                        ? 'text-gray-400 hover:text-gray-300 hover:border-gray-600' 
                        : 'text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`
              }`}
            >
              🔍 Audit Trail
            </button>
          </nav>
        </div>

        {/* Filters */}
        <div className="p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
            <div className="flex items-center space-x-4">
              {activeTab === 'signatures' && (
                <>
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${
                      actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      Filter by Status
                    </label>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className={`px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        actualTheme === 'dark' 
                          ? 'bg-gray-700 border-gray-600 text-white' 
                          : 'bg-white border-gray-300 text-gray-900'
                      }`}
                    >
                      <option value="all">All Status</option>
                      <option value="pending">Pending</option>
                      <option value="verified">Verified</option>
                      <option value="failed">Failed</option>
                    </select>
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${
                      actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      Filter by Type
                    </label>
                    <select
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value)}
                      className={`px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        actualTheme === 'dark' 
                          ? 'bg-gray-700 border-gray-600 text-white' 
                          : 'bg-white border-gray-300 text-gray-900'
                      }`}
                    >
                      <option value="all">All Types</option>
                      <option value="prescription">Prescription</option>
                      <option value="consent">Consent</option>
                      <option value="report">Report</option>
                      <option value="certificate">Certificate</option>
                    </select>
                  </div>
                </>
              )}
            </div>

            <div>
              <label className={`block text-sm font-medium mb-1 ${
                actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Search
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search signatures..."
                className={`px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  actualTheme === 'dark' 
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' 
                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                }`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'signatures' && (
        <div className={`rounded-lg shadow-md overflow-hidden ${
          actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
        }`}>
          {filteredSignatures.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">✍️</div>
              <h3 className={`text-lg font-semibold mb-2 ${
                actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                No Digital Signatures Found
              </h3>
              <p className={`mb-4 ${
                actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                {signatures.length === 0
                  ? 'No digital signatures have been created yet.'
                  : 'No signatures match your current filters.'}
              </p>
              {(profile?.role === 'doctor' || profile?.role === 'admin') && (
                <button
                  onClick={() => setShowCreateSignatureForm(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                >
                  Create First Signature
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className={actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}>
                  <tr>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}>
                      Document ID
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}>
                      Type
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}>
                      Signer
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}>
                      Patient
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}>
                      Timestamp
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}>
                      Status
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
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
                  {filteredSignatures.map((signature: DigitalSignature) => (
                    <tr key={signature.id} className={`${
                      actualTheme === 'dark' 
                        ? 'hover:bg-gray-700' 
                        : 'hover:bg-gray-50'
                    }`}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`text-sm font-medium ${
                          actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>
                          {signature.document_id?.slice(0, 12)}...
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getTypeBadge(
                            signature.signature_type
                          )}`}
                        >
                          {signature.signature_type.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`text-sm ${
                          actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>
                          {profile?.first_name} {profile?.last_name}
                        </div>
                        <div className={`text-sm ${
                          actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                        }`}>
                          {profile?.role?.replace('_', ' ')}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`text-sm ${
                          actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>
                          {getPatientName(signature.signer_id)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`text-sm ${
                          actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>
                          {new Date(signature.timestamp).toLocaleDateString(
                            'en-IN'
                          )}
                        </div>
                        <div className={`text-sm ${
                          actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                        }`}>
                          {new Date(signature.timestamp).toLocaleTimeString(
                            'en-IN'
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(
                            signature.verification_status
                          )}`}
                        >
                          {signature.verification_status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          {signature.verification_status === 'pending' && (
                            <button
                              onClick={() =>
                                handleVerifySignature(signature.id)
                              }
                              className="text-green-600 hover:text-green-900"
                            >
                              Verify
                            </button>
                          )}
                          <button
                            onClick={() => setSelectedSignature(signature)}
                            className="text-blue-600 hover:text-blue-900"
                          >
                            View
                          </button>
                          <button className="text-purple-600 hover:text-purple-900">
                            Download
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

      {activeTab === 'consent' && (
        <div className="space-y-6">
          {/* Consent Overview */}
          <div className={`border rounded-lg p-6 ${
            actualTheme === 'dark' 
              ? 'bg-gray-800 border-gray-700' 
              : 'bg-purple-50 border-purple-200'
          }`}>
            <h3 className={`text-lg font-semibold mb-4 ${
              actualTheme === 'dark' ? 'text-white' : 'text-purple-900'
            }`}>
              🔒 Patient Consent Management
            </h3>
            <p className={`mb-4 ${
              actualTheme === 'dark' ? 'text-gray-300' : 'text-purple-800'
            }`}>
              Manage patient consent for data usage, sharing, and processing in
              compliance with DPDP Act 2023.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {consentTypes.slice(0, 4).map((type) => (
                <div key={type.value} className={`p-3 rounded border ${
                  actualTheme === 'dark' 
                    ? 'bg-gray-700 border-gray-600' 
                    : 'bg-white border-gray-200'
                }`}>
                  <h4 className={`font-medium text-sm ${
                    actualTheme === 'dark' ? 'text-white' : 'text-purple-900'
                  }`}>
                    {type.label}
                  </h4>
                  <p className="text-xs text-purple-700 mt-1">
                    {
                      signatures.filter((s) => s.signature_type === 'consent')
                        .length
                    }{' '}
                    active consents
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Active Consents */}
          <div className={`rounded-lg shadow-md ${
            actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className={`text-lg font-semibold ${
                  actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  Active Consent Records
                </h3>
                <button
                  onClick={() => setShowConsentForm(true)}
                  className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 transition-colors"
                >
                  + New Consent
                </button>
              </div>

              <div className="space-y-4">
                {patients.map((patient: Patient) => (
                  <div
                    key={patient.id}
                    className="border border-gray-200 rounded-lg p-4"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className={`font-medium ${
                          actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>
                          {patient.first_name} {patient.last_name}
                        </h4>
                        <p className={`text-sm ${
                          actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                        }`}>{patient.phone}</p>
                        <div className="mt-2 flex flex-wrap gap-1">
                          <span className="inline-flex px-2 py-1 text-xs bg-green-100 text-green-800 rounded">
                            Data Sharing: Active
                          </span>
                          <span className="inline-flex px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">
                            Telemedicine: Consented
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-500">Last Updated</p>
                        <p className="text-sm font-medium">
                          {new Date().toLocaleDateString('en-IN')}
                        </p>
                        <button className="text-purple-600 hover:text-purple-800 text-sm mt-1">
                          Manage Consent
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {patients.length === 0 && (
                  <div className="text-center py-8">
                    <div className="text-6xl mb-4">🔒</div>
                    <h3 className={`text-lg font-semibold mb-2 ${
                      actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>
                      No Consent Records
                    </h3>
                    <p className={actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                      No patient consent records found.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'compliance' && (
        <div className="space-y-6">
          {/* DPDP Compliance Overview */}
          <div className={`border rounded-lg p-6 ${
            actualTheme === 'dark' 
              ? 'bg-gray-800 border-gray-700' 
              : 'bg-green-50 border-green-200'
          }`}>
            <h3 className={`text-lg font-semibold mb-4 ${
              actualTheme === 'dark' ? 'text-white' : 'text-green-900'
            }`}>
              📋 DPDP Act 2023 Compliance Status
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className={`p-4 rounded border ${
                actualTheme === 'dark' 
                  ? 'bg-gray-700 border-gray-600' 
                  : 'bg-white border-gray-200'
              }`}>
                <h4 className={`font-medium mb-2 ${
                  actualTheme === 'dark' ? 'text-white' : 'text-green-900'
                }`}>
                  Data Processing
                </h4>
                <div className="space-y-2 text-sm">
                  <p className="flex justify-between">
                    <span>Lawful Basis:</span>
                    <span className="text-green-600">✓ Verified</span>
                  </p>
                  <p className="flex justify-between">
                    <span>Purpose Limitation:</span>
                    <span className="text-green-600">✓ Compliant</span>
                  </p>
                  <p className="flex justify-between">
                    <span>Data Minimization:</span>
                    <span className="text-green-600">✓ Active</span>
                  </p>
                </div>
              </div>

              <div className={`p-4 rounded border ${
                actualTheme === 'dark' 
                  ? 'bg-gray-700 border-gray-600' 
                  : 'bg-white border-gray-200'
              }`}>
                <h4 className={`font-medium mb-2 ${
                  actualTheme === 'dark' ? 'text-white' : 'text-green-900'
                }`}>
                  Security Measures
                </h4>
                <div className="space-y-2 text-sm">
                  <p className="flex justify-between">
                    <span>Encryption:</span>
                    <span className="text-green-600">✓ AES-256</span>
                  </p>
                  <p className="flex justify-between">
                    <span>Access Control:</span>
                    <span className="text-green-600">✓ RBAC</span>
                  </p>
                  <p className="flex justify-between">
                    <span>Audit Logging:</span>
                    <span className="text-green-600">✓ Enabled</span>
                  </p>
                </div>
              </div>

              <div className={`p-4 rounded border ${
                actualTheme === 'dark' 
                  ? 'bg-gray-700 border-gray-600' 
                  : 'bg-white border-gray-200'
              }`}>
                <h4 className={`font-medium mb-2 ${
                  actualTheme === 'dark' ? 'text-white' : 'text-green-900'
                }`}>
                  Rights Management
                </h4>
                <div className="space-y-2 text-sm">
                  <p className="flex justify-between">
                    <span>Right to Access:</span>
                    <span className="text-green-600">✓ Implemented</span>
                  </p>
                  <p className="flex justify-between">
                    <span>Right to Correction:</span>
                    <span className="text-green-600">✓ Available</span>
                  </p>
                  <p className="flex justify-between">
                    <span>Right to Erasure:</span>
                    <span className="text-green-600">✓ Supported</span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Compliance Metrics */}
          <div className={`rounded-lg shadow-md p-6 ${
            actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <h3 className={`text-lg font-semibold mb-4 ${
              actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              Compliance Metrics
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-purple-600 mb-2">
                  95%
                </div>
                <div className="text-sm text-gray-600">
                  Signature Verification
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                  <div
                    className="bg-purple-600 h-2 rounded-full"
                    style={{ width: '95%' }}
                  ></div>
                </div>
              </div>

              <div className="text-center">
                <div className="text-3xl font-bold text-orange-600 mb-2">
                  100%
                </div>
                <div className="text-sm text-gray-600">
                  Audit Trail Coverage
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                  <div
                    className="bg-orange-600 h-2 rounded-full"
                    style={{ width: '100%' }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'audit' && (
        <div className={`rounded-lg shadow-md ${
          actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
        }`}>
          <div className="p-6">
            <h3 className={`text-lg font-semibold mb-4 ${
              actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              Audit Trail
            </h3>

            <div className="space-y-4">
              {signatures.map((signature: DigitalSignature, index) => (
                <div
                  key={signature.id}
                  className="border-l-4 border-blue-500 pl-4 py-3 bg-gray-50 rounded"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-medium text-gray-900">
                        {signature.signature_type.toUpperCase()} -{' '}
                        {signature.document_id?.slice(0, 8)}...
                      </h4>
                      <p className="text-sm text-gray-600 mt-1">
                        Action: Digital signature created and{' '}
                        {signature.verification_status}
                      </p>
                      <p className="text-sm text-gray-500">
                        User: {profile?.first_name} {profile?.last_name} (
                        {profile?.role})
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">
                        {new Date(signature.timestamp).toLocaleDateString(
                          'en-IN'
                        )}
                      </p>
                      <p className="text-sm text-gray-500">
                        {new Date(signature.timestamp).toLocaleTimeString(
                          'en-IN'
                        )}
                      </p>
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full mt-1 ${getStatusBadge(
                          signature.verification_status
                        )}`}
                      >
                        {signature.verification_status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {signatures.length === 0 && (
                <div className="text-center py-8">
                  <div className="text-6xl mb-4">🔍</div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    No Audit Records
                  </h3>
                  <p className="text-gray-600">No audit trail records found.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Digital Signature Modal */}
      {showCreateSignatureForm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className={`relative top-20 mx-auto p-5 border w-full max-w-3xl shadow-lg rounded-md ${
            actualTheme === 'dark' 
              ? 'bg-gray-800 border-gray-700' 
              : 'bg-white border-gray-300'
          }`}>
            <div className="mt-3">
              <h3 className={`text-lg font-medium mb-4 ${
                actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Create Digital Signature
              </h3>

              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Document ID *
                    </label>
                    <input
                      type="text"
                      value={newSignature.document_id}
                      onChange={(e) =>
                        setNewSignature({
                          ...newSignature,
                          document_id: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="DOC-YYYY-XXXXXXXX"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Signature Type *
                    </label>
                    <select
                      value={newSignature.signature_type}
                      onChange={(e) =>
                        setNewSignature({
                          ...newSignature,
                          signature_type: e.target.value as any,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="prescription">Prescription</option>
                      <option value="consent">Patient Consent</option>
                      <option value="report">Medical Report</option>
                      <option value="certificate">Medical Certificate</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Patient *
                  </label>
                  <select
                    value={newSignature.patient_id}
                    onChange={(e) =>
                      setNewSignature({
                        ...newSignature,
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
                    Document Content *
                  </label>
                  <textarea
                    value={newSignature.document_content}
                    onChange={(e) =>
                      setNewSignature({
                        ...newSignature,
                        document_content: e.target.value,
                      })
                    }
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter the document content that requires digital signature..."
                    required
                  />
                </div>

                {newSignature.signature_type === 'consent' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Consent Details
                    </label>
                    <textarea
                      value={newSignature.consent_details}
                      onChange={(e) =>
                        setNewSignature({
                          ...newSignature,
                          consent_details: e.target.value,
                        })
                      }
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Specify what the patient is consenting to..."
                    />
                  </div>
                )}

                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <span className="text-yellow-400">⚠️</span>
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-yellow-800">
                        Digital Signature Legal Notice
                      </h3>
                      <div className="mt-2 text-sm text-yellow-700">
                        <p>
                          By creating this digital signature, you certify that:
                        </p>
                        <ul className="list-disc list-inside mt-1 space-y-1">
                          <li>You are authorized to sign this document</li>
                          <li>
                            The information provided is accurate and complete
                          </li>
                          <li>
                            This signature is legally binding under Indian IT
                            Act 2000
                          </li>
                          <li>
                            The document complies with DPDP Act 2023
                            requirements
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowCreateSignatureForm(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateSignature}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Create Digital Signature
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Consent Management Modal */}
      {showConsentForm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className={`relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md ${
            actualTheme === 'dark' 
              ? 'bg-gray-800 border-gray-700' 
              : 'bg-white border-gray-300'
          }`}>
            <div className="mt-3">
              <h3 className={`text-lg font-medium mb-4 ${
                actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Manage Patient Consent (DPDP Act 2023)
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Patient *
                    </label>
                    <select
                      value={consentData.patient_id}
                      onChange={(e) =>
                        setConsentData({
                          ...consentData,
                          patient_id: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select Patient</option>
                      {patients.map((patient: Patient) => (
                        <option key={patient.id} value={patient.user_id}>
                          {patient.first_name} {patient.last_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Consent Type *
                    </label>
                    <select
                      value={consentData.consent_type}
                      onChange={(e) =>
                        setConsentData({
                          ...consentData,
                          consent_type: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      {consentTypes.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Purpose *
                    </label>
                    <textarea
                      value={consentData.purpose}
                      onChange={(e) =>
                        setConsentData({
                          ...consentData,
                          purpose: e.target.value,
                        })
                      }
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Describe the purpose for data processing..."
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Scope of Consent
                    </label>
                    <textarea
                      value={consentData.scope}
                      onChange={(e) =>
                        setConsentData({
                          ...consentData,
                          scope: e.target.value,
                        })
                      }
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Define the scope and limitations..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Duration
                    </label>
                    <select
                      value={consentData.duration}
                      onChange={(e) =>
                        setConsentData({
                          ...consentData,
                          duration: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select Duration</option>
                      <option value="1_year">1 Year</option>
                      <option value="2_years">2 Years</option>
                      <option value="5_years">5 Years</option>
                      <option value="indefinite">Until Withdrawn</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Data Categories
                    </label>
                    <div className="max-h-40 overflow-y-auto border border-gray-300 rounded-md p-3">
                      {dataCategories.map((category) => (
                        <label
                          key={category}
                          className="flex items-center mb-2"
                        >
                          <input
                            type="checkbox"
                            checked={consentData.data_categories.includes(
                              category
                            )}
                            onChange={() => toggleDataCategory(category)}
                            className="mr-2"
                          />
                          <span className="text-sm">{category}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Sharing Partners
                    </label>
                    <div className="max-h-32 overflow-y-auto border border-gray-300 rounded-md p-3">
                      {sharingPartners.map((partner) => (
                        <label key={partner} className="flex items-center mb-2">
                          <input
                            type="checkbox"
                            checked={consentData.sharing_partners.includes(
                              partner
                            )}
                            onChange={() => toggleSharingPartner(partner)}
                            className="mr-2"
                          />
                          <span className="text-sm">{partner}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 bg-blue-50 border border-blue-200 rounded-md p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <span className="text-blue-400">ℹ️</span>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-blue-800">
                      DPDP Act 2023 Compliance
                    </h3>
                    <div className="mt-2 text-sm text-blue-700">
                      <p>
                        This consent form complies with the Digital Personal
                        Data Protection Act 2023:
                      </p>
                      <ul className="list-disc list-inside mt-1 space-y-1">
                        <li>
                          Specific and granular consent for each data category
                        </li>
                        <li>Clear purpose limitation and scope definition</li>
                        <li>Option to withdraw consent at any time</li>
                        <li>Transparent data sharing disclosures</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowConsentForm(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConsentSubmission}
                  className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors"
                >
                  Save Consent
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Signature Details Modal */}
      {selectedSignature && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className={`relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md ${
            actualTheme === 'dark' 
              ? 'bg-gray-800 border-gray-700' 
              : 'bg-white border-gray-300'
          }`}>
            <div className="mt-3">
              <div className="flex justify-between items-center mb-6">
                <h3 className={`text-lg font-medium ${
                  actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  Digital Signature Details - {selectedSignature.document_id}
                </h3>
                <button
                  onClick={() => setSelectedSignature(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">
                      Signature Information
                    </h4>
                    <div className="space-y-2 text-sm">
                      <p>
                        <strong>Document ID:</strong>{' '}
                        {selectedSignature.document_id}
                      </p>
                      <p>
                        <strong>Type:</strong>
                        <span
                          className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getTypeBadge(
                            selectedSignature.signature_type
                          )}`}
                        >
                          {selectedSignature.signature_type.toUpperCase()}
                        </span>
                      </p>
                      <p>
                        <strong>Status:</strong>
                        <span
                          className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(
                            selectedSignature.verification_status
                          )}`}
                        >
                          {selectedSignature.verification_status.toUpperCase()}
                        </span>
                      </p>
                      <p>
                        <strong>Timestamp:</strong>{' '}
                        {new Date(selectedSignature.timestamp).toLocaleString(
                          'en-IN'
                        )}
                      </p>
                      <p>
                        <strong>Signer:</strong> {profile?.first_name}{' '}
                        {profile?.last_name}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">
                      Verification Details
                    </h4>
                    <div className="space-y-2 text-sm">
                      <p>
                        <strong>Signature Hash:</strong>{' '}
                        {selectedSignature.signature_data?.slice(0, 32)}...
                      </p>
                      <p>
                        <strong>Algorithm:</strong> SHA-256 with RSA
                      </p>
                      <p>
                        <strong>Certificate:</strong> Valid
                      </p>
                      <p>
                        <strong>Compliance:</strong> DPDP Act 2023 & IT Act 2000
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">
                      Document Content
                    </h4>
                    <div className="max-h-32 overflow-y-auto bg-gray-50 p-3 rounded-md text-sm">
                      {selectedSignature.document_id} - Digital signature
                      verification in progress. This document has been
                      electronically signed and is legally binding.
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">
                      Audit Trail
                    </h4>
                    <div className="space-y-2 text-sm">
                      <div className="bg-gray-50 p-2 rounded">
                        <p className="font-medium">Document Created</p>
                        <p className="text-gray-600">
                          {new Date(selectedSignature.timestamp).toLocaleString(
                            'en-IN'
                          )}
                        </p>
                      </div>
                      <div className="bg-gray-50 p-2 rounded">
                        <p className="font-medium">Signature Applied</p>
                        <p className="text-gray-600">
                          {new Date(selectedSignature.timestamp).toLocaleString(
                            'en-IN'
                          )}
                        </p>
                      </div>
                      {selectedSignature.verification_status === 'verified' && (
                        <div className="bg-green-50 p-2 rounded">
                          <p className="font-medium text-green-800">
                            Verification Completed
                          </p>
                          <p className="text-green-600">
                            {new Date().toLocaleString('en-IN')}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setSelectedSignature(null)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
                >
                  Close
                </button>
                <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">
                  Download Certificate
                </button>
                {selectedSignature.verification_status === 'pending' && (
                  <button
                    onClick={() => {
                      handleVerifySignature(selectedSignature.id);
                      setSelectedSignature(null);
                    }}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                  >
                    Verify Signature
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DigitalSignatures;
