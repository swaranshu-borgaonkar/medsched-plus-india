import React, { useState, useEffect } from 'react';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import type { InsuranceClaim } from '../../../types/database';
import { InlineSpinner } from '../../common/Spinner';
import { Button } from '../../ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import NotificationService from '../../../services/notificationService';
import {
  FileText,
  Upload,
  Download,
  Eye,
  Check,
  X,
  Clock,
  AlertTriangle,
  CreditCard,
  Shield,
  Building2,
  Phone,
  Mail,
  Calendar,
  IndianRupee,
  Search,
  Filter,
  RefreshCw,
  Plus,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  AlertCircle,
  DollarSign,
  Users,
  TrendingUp,
  Activity
} from 'lucide-react';

interface InsuranceProvider {
  id: string;
  name: string;
  contact_number: string;
  email: string;
  coverage_types: string[];
  network_hospitals: string[];
  cashless_limit: number;
  reimbursement_limit: number;
  policy_terms: string;
  active: boolean;
}

interface ClaimDocument {
  id: string;
  file_name: string;
  file_type: string;
  file_url: string;
  uploaded_at: string;
  document_type: 'medical_certificate' | 'prescription' | 'lab_report' | 'discharge_summary' | 'bills' | 'other';
}

interface EnhancedInsuranceClaim {
  id: string;
  patient_id: string;
  patient_name?: string;
  policy_number: string;
  insurance_provider_id: string;
  provider_name?: string;
  claim_number: string;
  amount: number;
  approved_amount?: number;
  claim_type: 'cashless' | 'reimbursement';
  treatment_type: string;
  diagnosis: string;
  admission_date?: string;
  discharge_date?: string;
  claim_date: string;
  status: 'pending' | 'under_review' | 'approved' | 'rejected' | 'settled' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  remarks?: string;
  rejection_reason?: string;
  settlement_date?: string;
  documents: ClaimDocument[];
  pre_authorization_number?: string;
  tpa_name?: string;
  created_at: string;
  updated_at?: string;
  created_by: string;
  assigned_to?: string;
}

interface ClaimStats {
  total_claims: number;
  pending_claims: number;
  approved_claims: number;
  rejected_claims: number;
  total_claim_amount: number;
  approved_amount: number;
  settlement_pending: number;
  average_processing_time: number;
}

/**
 * Complete Insurance Claims Management System
 * Enterprise-grade claims processing with full NABH compliance workflow
 */
const InsuranceClaims: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedClaim, setSelectedClaim] = useState<EnhancedInsuranceClaim | null>(null);
  const [showCreateClaim, setShowCreateClaim] = useState(false);
  const [showDocumentUpload, setShowDocumentUpload] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [claimTypeFilter, setClaimTypeFilter] = useState('all');
  const [uploading, setUploading] = useState(false);
  const [stats, setStats] = useState<ClaimStats>({
    total_claims: 0,
    pending_claims: 0,
    approved_claims: 0,
    rejected_claims: 0,
    total_claim_amount: 0,
    approved_amount: 0,
    settlement_pending: 0,
    average_processing_time: 0
  });
  
  const [newClaim, setNewClaim] = useState({
    patient_id: '',
    policy_number: '',
    insurance_provider_id: '',
    amount: '',
    claim_type: 'reimbursement' as 'cashless' | 'reimbursement',
    treatment_type: '',
    diagnosis: '',
    admission_date: '',
    discharge_date: '',
    priority: 'medium' as 'low' | 'medium' | 'high' | 'urgent',
    remarks: '',
    pre_authorization_number: '',
    tpa_name: ''
  });
  
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Real-time data fetching
  const { data: claims = [], loading, refetch } = useRealTimeData<EnhancedInsuranceClaim[]>('insurance_claims');
  const { data: patients = [] } = useRealTimeData<any[]>('patients');
  const { data: insuranceProviders = [] } = useRealTimeData<InsuranceProvider[]>('insurance_providers');
  
  // Calculate statistics
  useEffect(() => {
    if (claims.length > 0) {
      const newStats: ClaimStats = {
        total_claims: claims.length,
        pending_claims: claims.filter(c => ['pending', 'under_review'].includes(c.status)).length,
        approved_claims: claims.filter(c => c.status === 'approved').length,
        rejected_claims: claims.filter(c => c.status === 'rejected').length,
        total_claim_amount: claims.reduce((sum, c) => sum + c.amount, 0),
        approved_amount: claims.filter(c => c.status === 'approved').reduce((sum, c) => sum + (c.approved_amount || c.amount), 0),
        settlement_pending: claims.filter(c => c.status === 'approved' && !c.settlement_date).length,
        average_processing_time: calculateAverageProcessingTime(claims)
      };
      setStats(newStats);
    }
  }, [claims]);
  
  const calculateAverageProcessingTime = (claims: EnhancedInsuranceClaim[]): number => {
    const settledClaims = claims.filter(c => c.settlement_date);
    if (settledClaims.length === 0) return 0;
    
    const totalDays = settledClaims.reduce((sum, claim) => {
      const created = new Date(claim.created_at);
      const settled = new Date(claim.settlement_date!);
      const days = Math.ceil((settled.getTime() - created.getTime()) / (1000 * 60 * 60 * 24));
      return sum + days;
    }, 0);
    
    return Math.round(totalDays / settledClaims.length);
  };
  
  const generateClaimNumber = (): string => {
    const prefix = 'MH';
    const year = new Date().getFullYear().toString().slice(-2);
    const month = (new Date().getMonth() + 1).toString().padStart(2, '0');
    const random = Math.random().toString(36).substr(2, 6).toUpperCase();
    return `${prefix}${year}${month}${random}`;
  };
  
  const handleCreateClaim = async () => {
    try {
      setError(null);
      
      // Comprehensive validation
      if (!newClaim.patient_id || !newClaim.insurance_provider_id || !newClaim.amount || 
          !newClaim.policy_number || !newClaim.treatment_type || !newClaim.diagnosis) {
        throw new Error('All required fields must be filled');
      }
      
      const claimAmount = parseFloat(newClaim.amount);
      if (isNaN(claimAmount) || claimAmount <= 0) {
        throw new Error('Claim amount must be a valid positive number');
      }
      
      // Validate policy number format (basic validation)
      if (newClaim.policy_number.length < 5) {
        throw new Error('Policy number must be at least 5 characters');
      }
      
      // Validate dates if provided
      if (newClaim.admission_date && newClaim.discharge_date) {
        const admissionDate = new Date(newClaim.admission_date);
        const dischargeDate = new Date(newClaim.discharge_date);
        if (dischargeDate < admissionDate) {
          throw new Error('Discharge date cannot be before admission date');
        }
      }
      
      const claimData = {
        patient_id: newClaim.patient_id,
        policy_number: newClaim.policy_number,
        insurance_provider_id: newClaim.insurance_provider_id,
        claim_number: generateClaimNumber(),
        amount: claimAmount,
        claim_type: newClaim.claim_type,
        treatment_type: newClaim.treatment_type,
        diagnosis: newClaim.diagnosis,
        admission_date: newClaim.admission_date || null,
        discharge_date: newClaim.discharge_date || null,
        claim_date: new Date().toISOString(),
        status: 'pending',
        priority: newClaim.priority,
        remarks: newClaim.remarks || null,
        pre_authorization_number: newClaim.pre_authorization_number || null,
        tpa_name: newClaim.tpa_name || null,
        documents: [],
        created_at: new Date().toISOString(),
        created_by: profile?.user_id || 'system'
      };
      
      const { data: insertedClaim, error } = await supabase
        .from('insurance_claims')
        .insert([claimData])
        .select('*')
        .single();
      
      if (error) throw error;
      
      // Send notification to patient about claim submission
      if (insertedClaim && newClaim.patient_id) {
        await NotificationService.sendInsuranceNotification(
          'SUBMITTED',
          newClaim.patient_id,
          {
            id: insertedClaim.id,
            claim_amount: claimData.claim_amount
          }
        );
      }
      
      setSuccess('Insurance claim created successfully! Claim Number: ' + claimData.claim_number);
      setShowCreateClaim(false);
      resetNewClaimForm();
      refetch();
      
      // Auto-clear success message after 5 seconds
      setTimeout(() => setSuccess(null), 5000);
      
    } catch (err: any) {
      setError(err.message || 'Failed to create insurance claim');
      console.error('Insurance claim creation error:', err);
    }
  };
  
  const resetNewClaimForm = () => {
    setNewClaim({
      patient_id: '',
      policy_number: '',
      insurance_provider_id: '',
      amount: '',
      claim_type: 'reimbursement',
      treatment_type: '',
      diagnosis: '',
      admission_date: '',
      discharge_date: '',
      priority: 'medium',
      remarks: '',
      pre_authorization_number: '',
      tpa_name: ''
    });
  };

  const handleUpdateClaimStatus = async (claimId: string, newStatus: string, rejectionReason?: string) => {
    try {
      const updateData: any = {
        status: newStatus,
        updated_at: new Date().toISOString()
      };
      
      if (newStatus === 'rejected' && rejectionReason) {
        updateData.rejection_reason = rejectionReason;
      }
      
      if (newStatus === 'settled') {
        updateData.settlement_date = new Date().toISOString();
      }
      
      const { error } = await supabase
        .from('insurance_claims')
        .update(updateData)
        .eq('id', claimId);
      
      if (error) throw error;
      
      // Get claim details for notifications
      const claim = claims.find(c => c.id === claimId);
      if (claim) {
        // Send notifications based on status update
        switch (newStatus) {
          case 'approved':
            await NotificationService.sendInsuranceNotification(
              'APPROVED',
              claim.patient_id,
              {
                id: claim.id,
                claim_amount: claim.claim_amount
              }
            );
            break;
            
          case 'rejected':
            await NotificationService.sendInsuranceNotification(
              'REJECTED',
              claim.patient_id,
              {
                id: claim.id,
                claim_amount: claim.claim_amount,
                rejection_reason: rejectionReason
              }
            );
            break;
            
          case 'settled':
            await NotificationService.sendInsuranceNotification(
              'SETTLEMENT_PROCESSED',
              claim.patient_id,
              {
                id: claim.id,
                claim_amount: claim.approved_amount || claim.claim_amount
              }
            );
            break;
        }
      }
      
      setSuccess(`Claim status updated to ${newStatus}`);
      refetch();
      setTimeout(() => setSuccess(null), 3000);
      
    } catch (err: any) {
      setError('Failed to update claim status: ' + err.message);
    }
  };
  
  const handleDocumentUpload = async (claimId: string, file: File, documentType: string) => {
    try {
      setUploading(true);
      setError(null);
      
      // Validate file
      const maxSize = 10 * 1024 * 1024; // 10MB
      const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
      
      if (file.size > maxSize) {
        throw new Error('File size must be less than 10MB');
      }
      
      if (!allowedTypes.includes(file.type)) {
        throw new Error('Only PDF, JPEG, and PNG files are allowed');
      }
      
      // Upload to Supabase Storage
      const fileName = `${claimId}/${Date.now()}-${file.name}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('insurance-documents')
        .upload(fileName, file);
      
      if (uploadError) throw uploadError;
      
      // Get public URL
      const { data: urlData } = supabase.storage
        .from('insurance-documents')
        .getPublicUrl(fileName);
      
      // Save document record to database
      const documentData = {
        claim_id: claimId,
        file_name: file.name,
        file_type: file.type,
        file_url: urlData.publicUrl,
        document_type: documentType,
        uploaded_at: new Date().toISOString(),
        uploaded_by: profile?.user_id || 'system'
      };
      
      const { error: dbError } = await supabase
        .from('claim_documents')
        .insert([documentData]);
      
      if (dbError) throw dbError;
      
      setSuccess('Document uploaded successfully');
      refetch();
      setTimeout(() => setSuccess(null), 3000);
      
    } catch (err: any) {
      setError('Failed to upload document: ' + err.message);
    } finally {
      setUploading(false);
    }
  };
  
  const getPatientName = (patientId: string): string => {
    const patient = patients.find(p => p.user_id === patientId || p.id === patientId);
    return patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown Patient';
  };
  
  const getProviderName = (providerId: string): string => {
    const provider = insuranceProviders.find(p => p.id === providerId);
    return provider ? provider.name : 'Unknown Provider';
  };
  
  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { variant: 'warning' as const, icon: Clock, label: 'Pending' },
      under_review: { variant: 'info' as const, icon: Eye, label: 'Under Review' },
      approved: { variant: 'success' as const, icon: CheckCircle, label: 'Approved' },
      rejected: { variant: 'error' as const, icon: XCircle, label: 'Rejected' },
      settled: { variant: 'success' as const, icon: Check, label: 'Settled' },
      cancelled: { variant: 'default' as const, icon: X, label: 'Cancelled' }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    return (
      <Badge variant={config.variant} icon={<config.icon className="w-3 h-3" />}>
        {config.label}
      </Badge>
    );
  };
  
  const getPriorityBadge = (priority: string) => {
    const priorityConfig = {
      low: { variant: 'default' as const, label: 'Low' },
      medium: { variant: 'info' as const, label: 'Medium' },
      high: { variant: 'warning' as const, label: 'High' },
      urgent: { variant: 'error' as const, label: 'Urgent' }
    };
    
    const config = priorityConfig[priority as keyof typeof priorityConfig] || priorityConfig.medium;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };
  
  // Filter claims based on search and filters
  const filteredClaims = claims.filter(claim => {
    const matchesSearch = searchTerm === '' || 
      claim.claim_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      claim.policy_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getPatientName(claim.patient_id).toLowerCase().includes(searchTerm.toLowerCase()) ||
      getProviderName(claim.insurance_provider_id).toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || claim.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || claim.priority === priorityFilter;
    const matchesType = claimTypeFilter === 'all' || claim.claim_type === claimTypeFilter;
    
    return matchesSearch && matchesStatus && matchesPriority && matchesType;
  });
  
  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <InlineSpinner text="Loading insurance claims..." />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className={`text-3xl font-bold flex items-center ${
              actualTheme === 'dark' 
                ? 'bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent' 
                : 'text-gray-900'
            }`}>
              <Shield className={`w-8 h-8 mr-3 ${actualTheme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
              Insurance Claims Management
            </h1>
            <p className="text-gray-600 mt-2">
              Complete claims processing workflow with NABH compliance
            </p>
          </div>
          {(profile?.role === 'admin' || profile?.role === 'receptionist' || profile?.role === 'doctor') && (
            <Button 
              onClick={() => setShowCreateClaim(true)}
              className="bg-gradient-to-r from-green-600 to-green-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Claim
            </Button>
          )}
        </div>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl flex items-center">
          <CheckCircle className="w-5 h-5 text-green-600 mr-3" />
          <span className="text-green-800">{success}</span>
        </div>
      )}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center">
          <AlertCircle className="w-5 h-5 text-red-600 mr-3" />
          <span className="text-red-800">{error}</span>
        </div>
      )}

      {/* Statistics Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card className={`bg-gradient-to-br border ${actualTheme === 'dark' ? 'from-blue-900/40 to-blue-800/40 border-blue-700' : 'from-blue-50 to-blue-100 border-blue-200'}`}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-600 text-sm font-medium">Total Claims</p>
                <p className="text-2xl font-bold text-blue-900">{stats.total_claims}</p>
              </div>
              <div className="p-3 bg-blue-200 rounded-full">
                <FileText className="w-6 h-6 text-blue-700" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`bg-gradient-to-br border ${actualTheme === 'dark' ? 'from-yellow-900/40 to-amber-800/40 border-yellow-700' : 'from-yellow-50 to-yellow-100 border-yellow-200'}`}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-yellow-600 text-sm font-medium">Pending Review</p>
                <p className="text-2xl font-bold text-yellow-900">{stats.pending_claims}</p>
              </div>
              <div className="p-3 bg-yellow-200 rounded-full">
                <Clock className="w-6 h-6 text-yellow-700" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`bg-gradient-to-br border ${actualTheme === 'dark' ? 'from-green-900/40 to-emerald-800/40 border-green-700' : 'from-green-50 to-green-100 border-green-200'}`}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-600 text-sm font-medium">Approved Claims</p>
                <p className="text-2xl font-bold text-green-900">{stats.approved_claims}</p>
              </div>
              <div className="p-3 bg-green-200 rounded-full">
                <CheckCircle className="w-6 h-6 text-green-700" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`bg-gradient-to-br border ${actualTheme === 'dark' ? 'from-purple-900/40 to-purple-800/40 border-purple-700' : 'from-purple-50 to-purple-100 border-purple-200'}`}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-600 text-sm font-medium">Total Amount</p>
                <p className="text-2xl font-bold text-purple-900">₹{stats.total_claim_amount.toLocaleString('en-IN')}</p>
              </div>
              <div className="p-3 bg-purple-200 rounded-full">
                <IndianRupee className="w-6 h-6 text-purple-700" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Navigation Tabs */}
      <div className="mb-6">
        <nav className="flex space-x-8">
          {[
            { id: 'overview', label: 'Overview', icon: TrendingUp },
            { id: 'claims', label: 'All Claims', icon: FileText },
            { id: 'pending', label: 'Pending Review', icon: Clock },
            { id: 'providers', label: 'Insurance Providers', icon: Building2 }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center px-3 py-2 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="w-4 h-4 mr-2" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'claims' && (
        <Card>
          <CardHeader>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
              <CardTitle>Insurance Claims</CardTitle>
              <div className="flex flex-col md:flex-row gap-4">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="Search claims..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                
                {/* Filters */}
                <div className="flex gap-2">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2"
                  >
                    <option value="all">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="under_review">Under Review</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="settled">Settled</option>
                  </select>
                  
                  <select
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2"
                  >
                    <option value="all">All Priority</option>
                    <option value="urgent">Urgent</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                  
                  <select
                    value={claimTypeFilter}
                    onChange={(e) => setClaimTypeFilter(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2"
                  >
                    <option value="all">All Types</option>
                    <option value="cashless">Cashless</option>
                    <option value="reimbursement">Reimbursement</option>
                  </select>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {filteredClaims.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className={`text-lg font-semibold mb-2 ${
                  actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>No Claims Found</h3>
                <p className="text-gray-600 mb-4">
                  {claims.length === 0 ? 'No insurance claims have been created yet.' : 'No claims match your current filters.'}
                </p>
                <Button onClick={() => setShowCreateClaim(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create First Claim
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Claim Details</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Patient</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Provider</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Priority</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${
                    actualTheme === 'dark' 
                      ? 'bg-gray-800 divide-gray-700' 
                      : 'bg-white divide-gray-200'
                  }`}>
                    {filteredClaims.map((claim) => (
                      <tr key={claim.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className={`text-sm font-medium ${
                            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>{claim.claim_number}</div>
                          <div className="text-sm text-gray-500">{claim.treatment_type}</div>
                          <div className="text-xs text-gray-400">{new Date(claim.created_at).toLocaleDateString('en-IN')}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className={`text-sm font-medium ${
                            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>{getPatientName(claim.patient_id)}</div>
                          <div className="text-sm text-gray-500">{claim.policy_number}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className={`text-sm ${
                            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>{getProviderName(claim.insurance_provider_id)}</div>
                          {claim.tpa_name && <div className="text-xs text-gray-500">TPA: {claim.tpa_name}</div>}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className={`text-sm font-bold ${
                            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>₹{claim.amount.toLocaleString('en-IN')}</div>
                          {claim.approved_amount && (
                            <div className="text-xs text-green-600">Approved: ₹{claim.approved_amount.toLocaleString('en-IN')}</div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(claim.status)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getPriorityBadge(claim.priority)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex space-x-2">
                            <Button size="sm" variant="outline" onClick={() => setSelectedClaim(claim)}>
                              <Eye className="w-3 h-3 mr-1" />
                              View
                            </Button>
                            {claim.status === 'pending' && (
                              <Button size="sm" variant="success" onClick={() => handleUpdateClaimStatus(claim.id, 'under_review')}>
                                <Check className="w-3 h-3 mr-1" />
                                Review
                              </Button>
                            )}
                            {claim.status === 'under_review' && (
                              <>
                                <Button size="sm" variant="success" onClick={() => handleUpdateClaimStatus(claim.id, 'approved')}>
                                  <CheckCircle className="w-3 h-3 mr-1" />
                                  Approve
                                </Button>
                                <Button size="sm" variant="error" onClick={() => handleUpdateClaimStatus(claim.id, 'rejected', 'Under review - rejected by admin')}>
                                  <XCircle className="w-3 h-3 mr-1" />
                                  Reject
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Recent Claims Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {claims.slice(0, 5).map((claim) => (
                    <div key={claim.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <div className="text-sm font-medium">{claim.claim_number}</div>
                        <div className="text-xs text-gray-500">{getPatientName(claim.patient_id)}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold">₹{claim.amount.toLocaleString('en-IN')}</div>
                        {getStatusBadge(claim.status)}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Processing Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Average Processing Time</span>
                    <span className="text-lg font-bold">{stats.average_processing_time} days</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Settlement Pending</span>
                    <span className="text-lg font-bold text-orange-600">{stats.settlement_pending}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Approval Rate</span>
                    <span className="text-lg font-bold text-green-600">
                      {stats.total_claims > 0 ? Math.round((stats.approved_claims / stats.total_claims) * 100) : 0}%
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Create Claim Modal */}
      {showCreateClaim && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>Create New Insurance Claim</CardTitle>
                <Button variant="outline" size="sm" onClick={() => setShowCreateClaim(false)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Basic Information */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Claim Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Patient *</label>
                      <select
                        value={newClaim.patient_id}
                        onChange={(e) => setNewClaim({ ...newClaim, patient_id: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      >
                        <option value="">Select Patient</option>
                        {patients.map((patient) => (
                          <option key={patient.id} value={patient.user_id}>
                            {patient.first_name} {patient.last_name} - {patient.phone}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Policy Number *</label>
                      <input
                        type="text"
                        value={newClaim.policy_number}
                        onChange={(e) => setNewClaim({ ...newClaim, policy_number: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter policy number"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Insurance Provider *</label>
                      <select
                        value={newClaim.insurance_provider_id}
                        onChange={(e) => setNewClaim({ ...newClaim, insurance_provider_id: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      >
                        <option value="">Select Insurance Provider</option>
                        {insuranceProviders.map((provider) => (
                          <option key={provider.id} value={provider.id}>
                            {provider.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Claim Amount (₹) *</label>
                      <input
                        type="number"
                        value={newClaim.amount}
                        onChange={(e) => setNewClaim({ ...newClaim, amount: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="0.00"
                        min="0"
                        step="0.01"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Claim Type *</label>
                      <select
                        value={newClaim.claim_type}
                        onChange={(e) => setNewClaim({ ...newClaim, claim_type: e.target.value as 'cashless' | 'reimbursement' })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="reimbursement">Reimbursement</option>
                        <option value="cashless">Cashless</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                      <select
                        value={newClaim.priority}
                        onChange={(e) => setNewClaim({ ...newClaim, priority: e.target.value as any })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Medical Information */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Medical Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Treatment Type *</label>
                      <input
                        type="text"
                        value={newClaim.treatment_type}
                        onChange={(e) => setNewClaim({ ...newClaim, treatment_type: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g., Cardiology Consultation, Surgery"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Diagnosis *</label>
                      <input
                        type="text"
                        value={newClaim.diagnosis}
                        onChange={(e) => setNewClaim({ ...newClaim, diagnosis: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Primary diagnosis"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Admission Date</label>
                      <input
                        type="date"
                        value={newClaim.admission_date}
                        onChange={(e) => setNewClaim({ ...newClaim, admission_date: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Discharge Date</label>
                      <input
                        type="date"
                        value={newClaim.discharge_date}
                        onChange={(e) => setNewClaim({ ...newClaim, discharge_date: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Additional Information */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Additional Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Pre-authorization Number</label>
                      <input
                        type="text"
                        value={newClaim.pre_authorization_number}
                        onChange={(e) => setNewClaim({ ...newClaim, pre_authorization_number: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="If applicable"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">TPA Name</label>
                      <input
                        type="text"
                        value={newClaim.tpa_name}
                        onChange={(e) => setNewClaim({ ...newClaim, tpa_name: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Third Party Administrator"
                      />
                    </div>
                  </div>
                  
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
                    <textarea
                      value={newClaim.remarks}
                      onChange={(e) => setNewClaim({ ...newClaim, remarks: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={3}
                      placeholder="Additional notes or comments"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-8">
                <Button variant="outline" onClick={() => setShowCreateClaim(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateClaim} disabled={!newClaim.patient_id || !newClaim.amount}>
                  Create Claim
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Claim Details Modal */}
      {selectedClaim && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Claim Details - {selectedClaim.claim_number}</CardTitle>
                  <p className="text-gray-600">{getPatientName(selectedClaim.patient_id)}</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => setSelectedClaim(null)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Claim Summary */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-blue-600 text-sm font-medium">Claim Amount</p>
                        <p className="text-xl font-bold text-blue-900">₹{selectedClaim.amount.toLocaleString('en-IN')}</p>
                      </div>
                      <IndianRupee className="w-8 h-8 text-blue-600" />
                    </div>
                  </div>
                  
                  <div className="p-4 bg-green-50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-green-600 text-sm font-medium">Status</p>
                        <div className="mt-1">{getStatusBadge(selectedClaim.status)}</div>
                      </div>
                      <CheckCircle className="w-8 h-8 text-green-600" />
                    </div>
                  </div>
                  
                  <div className="p-4 bg-purple-50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-purple-600 text-sm font-medium">Priority</p>
                        <div className="mt-1">{getPriorityBadge(selectedClaim.priority)}</div>
                      </div>
                      <AlertTriangle className="w-8 h-8 text-purple-600" />
                    </div>
                  </div>
                </div>

                {/* Detailed Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Patient Information</h3>
                    <div className="space-y-2 text-sm">
                      <div><span className="font-medium">Name:</span> {getPatientName(selectedClaim.patient_id)}</div>
                      <div><span className="font-medium">Policy Number:</span> {selectedClaim.policy_number}</div>
                      <div><span className="font-medium">Provider:</span> {getProviderName(selectedClaim.insurance_provider_id)}</div>
                      {selectedClaim.tpa_name && <div><span className="font-medium">TPA:</span> {selectedClaim.tpa_name}</div>}
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Medical Information</h3>
                    <div className="space-y-2 text-sm">
                      <div><span className="font-medium">Treatment:</span> {selectedClaim.treatment_type}</div>
                      <div><span className="font-medium">Diagnosis:</span> {selectedClaim.diagnosis}</div>
                      {selectedClaim.admission_date && <div><span className="font-medium">Admission:</span> {new Date(selectedClaim.admission_date).toLocaleDateString('en-IN')}</div>}
                      {selectedClaim.discharge_date && <div><span className="font-medium">Discharge:</span> {new Date(selectedClaim.discharge_date).toLocaleDateString('en-IN')}</div>}
                    </div>
                  </div>
                </div>

                {selectedClaim.remarks && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Remarks</h3>
                    <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg">{selectedClaim.remarks}</p>
                  </div>
                )}

                {/* Document Upload Section */}
                <div>
                  <h3 className="text-lg font-semibold mb-3">Documents</h3>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-600 mb-2">Upload claim documents</p>
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="hidden"
                      id="document-upload"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleDocumentUpload(selectedClaim.id, e.target.files[0], 'other');
                        }
                      }}
                    />
                    <label htmlFor="document-upload" className="cursor-pointer">
                      <Button variant="outline" disabled={uploading}>
                        {uploading ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
                        {uploading ? 'Uploading...' : 'Choose Files'}
                      </Button>
                    </label>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default InsuranceClaims;