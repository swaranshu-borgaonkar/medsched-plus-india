import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { useTheme } from '../../../contexts/ThemeContext';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../hooks/useAuth';
import type { MedicalRecord, Patient, Doctor, VaccinationRecord, FamilyMember } from '../../../types/database';
import Spinner from '../../common/Spinner';

interface EnhancedMedicalRecord extends MedicalRecord {
  vital_signs?: VitalSigns;
  allergies?: Allergy[];
  medications?: CurrentMedication[];
  procedures?: MedicalProcedure[];
  family_history?: FamilyHistory[];
  social_history?: SocialHistory;
  review_of_systems?: ReviewOfSystems;
  physical_examination?: PhysicalExamination;
  assessment_plan?: AssessmentPlan[];
  follow_up?: FollowUp[];
  imaging_studies?: ImagingStudy[];
  lab_results?: LabResult[];
  chronic_conditions?: ChronicCondition[];
  immunizations?: VaccinationRecord[];
  emergency_contacts?: EmergencyContact[];
  insurance_info?: InsuranceInfo;
  clinical_notes?: ClinicalNote[];
  referrals?: ReferralInfo[];
  discharge_summary?: DischargeSummary;
  care_plan?: CarePlan;
  quality_metrics?: QualityMetric[];
  severity_level: 'low' | 'medium' | 'high' | 'critical';
  record_type: 'routine' | 'emergency' | 'follow_up' | 'consultation' | 'surgery' | 'discharge';
  status: 'active' | 'inactive' | 'archived';
  confidentiality_level: 'standard' | 'sensitive' | 'restricted';
  access_log?: AccessLog[];
  digital_signatures?: DigitalSignature[];
  version_history?: RecordVersion[];
}

interface VitalSigns {
  blood_pressure_systolic: number;
  blood_pressure_diastolic: number;
  heart_rate: number;
  respiratory_rate: number;
  temperature: number;
  oxygen_saturation: number;
  weight: number;
  height: number;
  bmi: number;
  pain_scale: number;
  recorded_at: string;
  recorded_by: string;
}

interface Allergy {
  allergen: string;
  reaction: string;
  severity: 'mild' | 'moderate' | 'severe' | 'life_threatening';
  onset_date?: string;
  verified_by?: string;
  status: 'active' | 'inactive' | 'resolved';
}

interface CurrentMedication {
  name: string;
  dosage: string;
  frequency: string;
  route: string;
  start_date: string;
  end_date?: string;
  prescribing_doctor: string;
  indication: string;
  status: 'active' | 'discontinued' | 'completed';
  adherence_level: 'excellent' | 'good' | 'fair' | 'poor';
}

interface MedicalProcedure {
  procedure_name: string;
  procedure_code: string;
  date_performed: string;
  performing_physician: string;
  location: string;
  indications: string;
  complications?: string;
  outcome: string;
  follow_up_required: boolean;
}

interface FamilyHistory {
  relationship: string;
  condition: string;
  age_of_onset?: number;
  current_age?: number;
  deceased?: boolean;
  cause_of_death?: string;
  genetic_significance: 'high' | 'moderate' | 'low';
}

interface SocialHistory {
  smoking_status: 'never' | 'former' | 'current';
  smoking_details?: string;
  alcohol_use: 'never' | 'occasional' | 'moderate' | 'heavy';
  alcohol_details?: string;
  substance_use?: string;
  occupation: string;
  marital_status: string;
  exercise_frequency: string;
  diet_pattern: string;
  living_situation: string;
  support_system: string;
}

interface ReviewOfSystems {
  constitutional: string[];
  cardiovascular: string[];
  respiratory: string[];
  gastrointestinal: string[];
  genitourinary: string[];
  musculoskeletal: string[];
  neurological: string[];
  psychiatric: string[];
  endocrine: string[];
  hematologic: string[];
  dermatologic: string[];
  updated_at: string;
}

interface PhysicalExamination {
  general_appearance: string;
  vital_signs: VitalSigns;
  head_neck: string;
  cardiovascular: string;
  respiratory: string;
  abdominal: string;
  extremities: string;
  neurological: string;
  skin: string;
  lymphatic: string;
  psychiatric: string;
  examination_date: string;
  examining_physician: string;
}

interface AssessmentPlan {
  diagnosis_code: string;
  diagnosis_description: string;
  diagnosis_type: 'primary' | 'secondary' | 'differential';
  certainty_level: 'confirmed' | 'probable' | 'possible' | 'ruled_out';
  treatment_plan: string;
  goals: string[];
  monitoring_requirements: string[];
  patient_education: string[];
  lifestyle_modifications: string[];
}

interface FollowUp {
  follow_up_date: string;
  follow_up_type: 'routine' | 'urgent' | 'as_needed';
  provider: string;
  purpose: string;
  instructions: string[];
  tests_required: string[];
  completed: boolean;
}

interface ImagingStudy {
  study_type: string;
  study_date: string;
  ordering_physician: string;
  interpreting_physician: string;
  findings: string;
  impression: string;
  recommendations: string[];
  images_available: boolean;
  study_url?: string;
  urgent: boolean;
}

interface LabResult {
  test_name: string;
  test_code: string;
  result_value: string;
  reference_range: string;
  unit: string;
  abnormal_flag: 'normal' | 'high' | 'low' | 'critical';
  test_date: string;
  ordering_physician: string;
  lab_facility: string;
  interpretation: string;
}

interface ChronicCondition {
  condition_name: string;
  icd_code: string;
  diagnosis_date: string;
  current_status: 'stable' | 'improving' | 'worsening' | 'resolved';
  management_plan: string;
  last_review_date: string;
  monitoring_frequency: string;
  complications: string[];
  quality_of_life_impact: 'minimal' | 'moderate' | 'significant' | 'severe';
}

interface EmergencyContact {
  name: string;
  relationship: string;
  phone_primary: string;
  phone_secondary?: string;
  email?: string;
  address: string;
  is_primary: boolean;
  can_make_decisions: boolean;
}

interface InsuranceInfo {
  primary_insurance: {
    provider: string;
    policy_number: string;
    group_number: string;
    effective_date: string;
    expiration_date: string;
    coverage_type: string;
  };
  secondary_insurance?: {
    provider: string;
    policy_number: string;
    group_number: string;
    effective_date: string;
    expiration_date: string;
    coverage_type: string;
  };
  medicare_number?: string;
  medicaid_number?: string;
  prior_authorizations: string[];
}

interface ClinicalNote {
  note_date: string;
  note_type: 'progress' | 'consultation' | 'procedure' | 'discharge' | 'telephone' | 'patient_education';
  author: string;
  specialty: string;
  content: string;
  addendum?: string[];
  cosigned_by?: string;
  cosign_date?: string;
  template_used?: string;
}

interface ReferralInfo {
  referring_physician: string;
  referred_to: string;
  specialty: string;
  reason: string;
  urgency: 'routine' | 'urgent' | 'stat';
  referral_date: string;
  appointment_scheduled: boolean;
  outcome?: string;
  report_received: boolean;
}

interface DischargeSummary {
  admission_date: string;
  discharge_date: string;
  length_of_stay: number;
  admission_diagnosis: string[];
  discharge_diagnosis: string[];
  procedures_performed: string[];
  hospital_course: string;
  discharge_condition: string;
  discharge_disposition: string;
  medications_on_discharge: CurrentMedication[];
  follow_up_instructions: string[];
  activity_restrictions: string[];
  diet_instructions: string;
  wound_care?: string;
}

interface CarePlan {
  plan_name: string;
  start_date: string;
  end_date?: string;
  goals: Goal[];
  interventions: Intervention[];
  team_members: TeamMember[];
  patient_preferences: string[];
  barriers_to_care: string[];
  resources_needed: string[];
  review_frequency: string;
  last_updated: string;
}

interface Goal {
  description: string;
  target_date: string;
  measurable_outcome: string;
  status: 'not_started' | 'in_progress' | 'achieved' | 'modified' | 'discontinued';
  progress_notes: string[];
}

interface Intervention {
  intervention_type: string;
  description: string;
  frequency: string;
  responsible_provider: string;
  start_date: string;
  effectiveness: 'very_effective' | 'somewhat_effective' | 'not_effective' | 'unknown';
}

interface TeamMember {
  name: string;
  role: string;
  specialty?: string;
  contact_info: string;
  primary_contact: boolean;
}

interface QualityMetric {
  metric_name: string;
  metric_value: string;
  target_value: string;
  measurement_date: string;
  compliance_status: 'compliant' | 'non_compliant' | 'improving';
  improvement_plan?: string;
}

interface AccessLog {
  accessed_by: string;
  access_date: string;
  access_type: 'view' | 'edit' | 'create' | 'delete' | 'print' | 'export';
  ip_address: string;
  user_agent: string;
  purpose: string;
}

interface DigitalSignature {
  signer_name: string;
  signer_role: string;
  signature_date: string;
  signature_type: 'electronic' | 'digital_certificate';
  document_hash: string;
  verification_status: 'valid' | 'invalid' | 'expired';
}

interface RecordVersion {
  version_number: string;
  modified_by: string;
  modification_date: string;
  changes_summary: string;
  previous_values: any;
}

interface MedicalRecordStats {
  total_records: number;
  active_records: number;
  critical_records: number;
  recent_updates: number;
  pending_reviews: number;
  completion_rate: number;
}

interface PatientInfo {
  id: string;
  full_name: string;
  date_of_birth: string;
  age: number;
  gender: string;
  phone: string;
  email?: string;
  abha_id?: string;
  emergency_contact?: string;
}

const MedicalRecords: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const { data: records, loading: recordsLoading, refetch } = useRealTimeData<EnhancedMedicalRecord>('medical_records');
  const { data: patients } = useRealTimeData<Patient>('patients');
  const { data: doctors } = useRealTimeData<Doctor>('doctors');
  
  const [activeTab, setActiveTab] = useState<'overview' | 'create' | 'detailed' | 'analytics'>('overview');
  const [selectedRecord, setSelectedRecord] = useState<EnhancedMedicalRecord | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive' | 'archived'>('all');
  const [filterType, setFilterType] = useState<'all' | 'routine' | 'emergency' | 'follow_up' | 'consultation' | 'surgery' | 'discharge'>('all');
  const [filterSeverity, setFilterSeverity] = useState<'all' | 'low' | 'medium' | 'high' | 'critical'>('all');
  const [sortBy, setSortBy] = useState<'date' | 'severity' | 'type' | 'patient'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [newRecord, setNewRecord] = useState<Partial<EnhancedMedicalRecord>>({
    patient_id: '',
    doctor_id: profile?.user_id || '',
    record_date: new Date().toISOString().split('T')[0],
    diagnosis: '',
    treatment: '',
    notes: '',
    record_type: 'routine',
    severity_level: 'low',
    status: 'active',
    confidentiality_level: 'standard',
    vital_signs: {
      blood_pressure_systolic: 120,
      blood_pressure_diastolic: 80,
      heart_rate: 72,
      respiratory_rate: 16,
      temperature: 98.6,
      oxygen_saturation: 98,
      weight: 70,
      height: 170,
      bmi: 24.2,
      pain_scale: 0,
      recorded_at: new Date().toISOString(),
      recorded_by: profile?.user_id || ''
    },
    allergies: [],
    medications: [],
    chronic_conditions: [],
    emergency_contacts: []
  });

  const patientMap = useMemo(() => {
    if (!patients) return new Map();
    return new Map(patients.map(p => [p.id, {
      id: p.id,
      full_name: `${p.first_name} ${p.last_name}`,
      date_of_birth: p.date_of_birth || '',
      age: p.date_of_birth ? new Date().getFullYear() - new Date(p.date_of_birth).getFullYear() : 0,
      gender: '',
      phone: p.phone,
      email: p.email,
      abha_id: p.abha_id,
      emergency_contact: p.emergency_contact
    } as PatientInfo]));
  }, [patients]);

  const doctorMap = useMemo(() => {
    if (!doctors) return new Map();
    return new Map(doctors.map(d => [d.id, `Dr. ${d.first_name || d.name || ''} ${d.last_name || ''}`]));
  }, [doctors]);

  const filteredRecords = useMemo(() => {
    if (!records) return [];
    
    let filtered = records.filter(record => {
      const patient = patientMap.get(record.patient_id);
      const searchMatch = !searchTerm || 
        patient?.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        record.diagnosis?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        record.notes?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const statusMatch = filterStatus === 'all' || record.status === filterStatus;
      const typeMatch = filterType === 'all' || record.record_type === filterType;
      const severityMatch = filterSeverity === 'all' || record.severity_level === filterSeverity;
      
      return searchMatch && statusMatch && typeMatch && severityMatch;
    });

    filtered.sort((a, b) => {
      let aValue: any, bValue: any;
      
      switch (sortBy) {
        case 'date':
          aValue = new Date(a.record_date || a.created_at);
          bValue = new Date(b.record_date || b.created_at);
          break;
        case 'severity':
          const severityOrder = { 'critical': 4, 'high': 3, 'medium': 2, 'low': 1 };
          aValue = severityOrder[a.severity_level] || 0;
          bValue = severityOrder[b.severity_level] || 0;
          break;
        case 'type':
          aValue = a.record_type;
          bValue = b.record_type;
          break;
        case 'patient':
          aValue = patientMap.get(a.patient_id)?.full_name || '';
          bValue = patientMap.get(b.patient_id)?.full_name || '';
          break;
        default:
          aValue = a.created_at;
          bValue = b.created_at;
      }
      
      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    return filtered;
  }, [records, patientMap, searchTerm, filterStatus, filterType, filterSeverity, sortBy, sortOrder]);

  const recordStats = useMemo((): MedicalRecordStats => {
    if (!records) return {
      total_records: 0,
      active_records: 0,
      critical_records: 0,
      recent_updates: 0,
      pending_reviews: 0,
      completion_rate: 0
    };

    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    return {
      total_records: records.length,
      active_records: records.filter(r => r.status === 'active').length,
      critical_records: records.filter(r => r.severity_level === 'critical').length,
      recent_updates: records.filter(r => new Date(r.updated_at || r.created_at) > weekAgo).length,
      pending_reviews: records.filter(r => r.status === 'active' && r.record_type === 'emergency').length,
      completion_rate: Math.round((records.filter(r => r.diagnosis && r.treatment && r.notes).length / records.length) * 100) || 0
    };
  }, [records]);

  const generateRecordNumber = (): string => {
    const prefix = 'MR';
    const year = new Date().getFullYear().toString().slice(-2);
    const month = (new Date().getMonth() + 1).toString().padStart(2, '0');
    const random = Math.random().toString(36).substr(2, 8).toUpperCase();
    return `${prefix}${year}${month}${random}`;
  };

  const validateRecord = (record: Partial<EnhancedMedicalRecord>): string[] => {
    const errors: string[] = [];
    
    if (!record.patient_id) errors.push('Patient is required');
    if (!record.diagnosis) errors.push('Diagnosis is required');
    if (!record.treatment) errors.push('Treatment plan is required');
    if (!record.notes) errors.push('Clinical notes are required');
    
    if (record.vital_signs) {
      const vs = record.vital_signs;
      if (vs.blood_pressure_systolic < 60 || vs.blood_pressure_systolic > 250) {
        errors.push('Systolic BP must be between 60-250 mmHg');
      }
      if (vs.blood_pressure_diastolic < 30 || vs.blood_pressure_diastolic > 150) {
        errors.push('Diastolic BP must be between 30-150 mmHg');
      }
      if (vs.heart_rate < 30 || vs.heart_rate > 200) {
        errors.push('Heart rate must be between 30-200 bpm');
      }
      if (vs.temperature < 95 || vs.temperature > 110) {
        errors.push('Temperature must be between 95-110°F');
      }
      if (vs.oxygen_saturation < 70 || vs.oxygen_saturation > 100) {
        errors.push('Oxygen saturation must be between 70-100%');
      }
    }
    
    return errors;
  };

  const handleCreateRecord = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const validationErrors = validateRecord(newRecord);
      if (validationErrors.length > 0) {
        throw new Error(validationErrors.join(', '));
      }

      const recordNumber = generateRecordNumber();
      const currentTime = new Date().toISOString();
      
      const recordData = {
        ...newRecord,
        record_number: recordNumber,
        created_by: profile?.user_id,
        last_updated_by: profile?.user_id,
        record_date: newRecord.record_date || currentTime.split('T')[0],
        created_at: currentTime,
        updated_at: currentTime,
        access_log: [{
          accessed_by: profile?.user_id || '',
          access_date: currentTime,
          access_type: 'create' as const,
          ip_address: 'system',
          user_agent: navigator.userAgent,
          purpose: 'Medical record creation'
        }],
        digital_signatures: [{
          signer_name: `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim(),
          signer_role: profile?.role || '',
          signature_date: currentTime,
          signature_type: 'electronic' as const,
          document_hash: `hash_${recordNumber}`,
          verification_status: 'valid' as const
        }],
        version_history: [{
          version_number: '1.0',
          modified_by: profile?.user_id || '',
          modification_date: currentTime,
          changes_summary: 'Initial record creation',
          previous_values: {}
        }]
      };

      const { error: insertError } = await supabase
        .from('medical_records')
        .insert([recordData]);
      
      if (insertError) throw insertError;

      setSuccess(`Medical record ${recordNumber} created successfully`);
      setNewRecord({
        patient_id: '',
        doctor_id: profile?.user_id || '',
        record_date: new Date().toISOString().split('T')[0],
        diagnosis: '',
        treatment: '',
        notes: '',
        record_type: 'routine',
        severity_level: 'low',
        status: 'active',
        confidentiality_level: 'standard',
        vital_signs: {
          blood_pressure_systolic: 120,
          blood_pressure_diastolic: 80,
          heart_rate: 72,
          respiratory_rate: 16,
          temperature: 98.6,
          oxygen_saturation: 98,
          weight: 70,
          height: 170,
          bmi: 24.2,
          pain_scale: 0,
          recorded_at: new Date().toISOString(),
          recorded_by: profile?.user_id || ''
        },
        allergies: [],
        medications: [],
        chronic_conditions: [],
        emergency_contacts: []
      });
      
      refetch();
      setActiveTab('overview');
      
    } catch (err: any) {
      setError(err.message);
      setSuccess(null);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAllergy = () => {
    if (!newRecord.allergies) newRecord.allergies = [];
    
    setNewRecord({
      ...newRecord,
      allergies: [...newRecord.allergies, {
        allergen: '',
        reaction: '',
        severity: 'mild',
        status: 'active'
      }]
    });
  };

  const handleAddMedication = () => {
    if (!newRecord.medications) newRecord.medications = [];
    
    setNewRecord({
      ...newRecord,
      medications: [...newRecord.medications, {
        name: '',
        dosage: '',
        frequency: '',
        route: 'oral',
        start_date: new Date().toISOString().split('T')[0],
        prescribing_doctor: profile?.user_id || '',
        indication: '',
        status: 'active',
        adherence_level: 'good'
      }]
    });
  };

  const handleAddChronicCondition = () => {
    if (!newRecord.chronic_conditions) newRecord.chronic_conditions = [];
    
    setNewRecord({
      ...newRecord,
      chronic_conditions: [...newRecord.chronic_conditions, {
        condition_name: '',
        icd_code: '',
        diagnosis_date: new Date().toISOString().split('T')[0],
        current_status: 'stable',
        management_plan: '',
        last_review_date: new Date().toISOString().split('T')[0],
        monitoring_frequency: '',
        complications: [],
        quality_of_life_impact: 'minimal'
      }]
    });
  };

  const getSeverityColor = (severity: string) => {
    const colors = {
      'critical': 'text-red-600 bg-red-100',
      'high': 'text-orange-600 bg-orange-100',
      'medium': 'text-yellow-600 bg-yellow-100',
      'low': 'text-green-600 bg-green-100'
    };
    return colors[severity as keyof typeof colors] || 'text-gray-600 bg-gray-100';
  };

  const getTypeColor = (type: string) => {
    const colors = {
      'emergency': 'text-red-600 bg-red-100',
      'surgery': 'text-purple-600 bg-purple-100',
      'consultation': 'text-blue-600 bg-blue-100',
      'follow_up': 'text-indigo-600 bg-indigo-100',
      'routine': 'text-green-600 bg-green-100',
      'discharge': 'text-gray-600 bg-gray-100'
    };
    return colors[type as keyof typeof colors] || 'text-gray-600 bg-gray-100';
  };

  if (recordsLoading) {
    return (
      <div className="flex justify-center py-8">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className={`text-3xl font-bold mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
          Medical Records Management
        </h1>
        <p className={actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>Comprehensive patient medical records with NABH compliance</p>
      </div>

      {success && (
        <div className="mb-6 p-4 bg-green-100 border border-green-300 text-green-700 rounded-lg">
          {success}
        </div>
      )}
      
      {error && (
        <div className="mb-6 p-4 bg-red-100 border border-red-300 text-red-700 rounded-lg">
          {error}
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className={`p-4 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-blue-900/30 to-blue-800/30 border-blue-700' 
            : 'bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200'
        }`}>
          <div className="text-center">
            <div className={`text-2xl font-bold ${
              actualTheme === 'dark' ? 'text-blue-400' : 'text-blue-600'
            }`}>{recordStats.total_records}</div>
            <div className={`text-sm ${
              actualTheme === 'dark' ? 'text-blue-300' : 'text-blue-600'
            }`}>Total Records</div>
          </div>
        </div>
        <div className={`p-4 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-green-900/30 to-green-800/30 border-green-700' 
            : 'bg-gradient-to-br from-green-50 to-green-100 border-green-200'
        }`}>
          <div className="text-center">
            <div className={`text-2xl font-bold ${
              actualTheme === 'dark' ? 'text-green-400' : 'text-green-600'
            }`}>{recordStats.active_records}</div>
            <div className={`text-sm ${
              actualTheme === 'dark' ? 'text-green-300' : 'text-green-600'
            }`}>Active Records</div>
          </div>
        </div>
        <div className={`p-4 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-red-900/30 to-red-800/30 border-red-700' 
            : 'bg-gradient-to-br from-red-50 to-red-100 border-red-200'
        }`}>
          <div className="text-center">
            <div className={`text-2xl font-bold ${
              actualTheme === 'dark' ? 'text-red-400' : 'text-red-600'
            }`}>{recordStats.critical_records}</div>
            <div className={`text-sm ${
              actualTheme === 'dark' ? 'text-red-300' : 'text-red-600'
            }`}>Critical Cases</div>
          </div>
        </div>
        <div className={`p-4 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-purple-900/30 to-purple-800/30 border-purple-700' 
            : 'bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200'
        }`}>
          <div className="text-center">
            <div className={`text-2xl font-bold ${
              actualTheme === 'dark' ? 'text-purple-400' : 'text-purple-600'
            }`}>{recordStats.recent_updates}</div>
            <div className={`text-sm ${
              actualTheme === 'dark' ? 'text-purple-300' : 'text-purple-600'
            }`}>Recent Updates</div>
          </div>
        </div>
        <div className={`p-4 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-orange-900/30 to-orange-800/30 border-orange-700' 
            : 'bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200'
        }`}>
          <div className="text-center">
            <div className={`text-2xl font-bold ${
              actualTheme === 'dark' ? 'text-orange-400' : 'text-orange-600'
            }`}>{recordStats.pending_reviews}</div>
            <div className={`text-sm ${
              actualTheme === 'dark' ? 'text-orange-300' : 'text-orange-600'
            }`}>Pending Reviews</div>
          </div>
        </div>
        <div className={`p-4 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-indigo-900/30 to-indigo-800/30 border-indigo-700' 
            : 'bg-gradient-to-br from-indigo-50 to-indigo-100 border-indigo-200'
        }`}>
          <div className="text-center">
            <div className={`text-2xl font-bold ${
              actualTheme === 'dark' ? 'text-indigo-400' : 'text-indigo-600'
            }`}>{recordStats.completion_rate}%</div>
            <div className={`text-sm ${
              actualTheme === 'dark' ? 'text-indigo-300' : 'text-indigo-600'
            }`}>Completion Rate</div>
          </div>
        </div>
      </div>

      <div className="mb-6">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {[
              { key: 'overview', label: 'Records Overview' },
              { key: 'create', label: 'Create Record' },
              { key: 'detailed', label: 'Detailed View' },
              { key: 'analytics', label: 'Analytics' }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.key
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className={`p-6 rounded-lg shadow-md ${
            actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Search records by patient name, diagnosis, or notes..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <div className="flex flex-wrap gap-2">
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as any)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="archived">Archived</option>
                </select>
                
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as any)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Types</option>
                  <option value="routine">Routine</option>
                  <option value="emergency">Emergency</option>
                  <option value="follow_up">Follow-up</option>
                  <option value="consultation">Consultation</option>
                  <option value="surgery">Surgery</option>
                  <option value="discharge">Discharge</option>
                </select>
                
                <select
                  value={filterSeverity}
                  onChange={(e) => setFilterSeverity(e.target.value as any)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Severity</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
                
                <select
                  value={`${sortBy}-${sortOrder}`}
                  onChange={(e) => {
                    const [newSortBy, newSortOrder] = e.target.value.split('-');
                    setSortBy(newSortBy as any);
                    setSortOrder(newSortOrder as any);
                  }}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="date-desc">Latest First</option>
                  <option value="date-asc">Oldest First</option>
                  <option value="severity-desc">High Severity First</option>
                  <option value="severity-asc">Low Severity First</option>
                  <option value="type-asc">Type A-Z</option>
                  <option value="patient-asc">Patient A-Z</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Patient
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Severity
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Diagnosis
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${
                  actualTheme === 'dark' 
                    ? 'bg-gray-800 divide-gray-700' 
                    : 'bg-white divide-gray-200'
                }`}>
                  {filteredRecords.map((record) => {
                    const patient = patientMap.get(record.patient_id);
                    return (
                      <tr key={record.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div>
                              <div className={`text-sm font-medium ${
                                actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                              }`}>
                                {patient?.full_name || 'Unknown Patient'}
                              </div>
                              <div className="text-sm text-gray-500">
                                {patient?.age ? `Age: ${patient.age}` : ''} • {patient?.phone || ''}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getTypeColor(record.record_type)}`}>
                            {record.record_type.replace('_', ' ').toUpperCase()}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getSeverityColor(record.severity_level)}`}>
                            {record.severity_level.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className={`text-sm max-w-xs truncate ${
                            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>
                            {record.diagnosis}
                          </div>
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${
                          actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>
                          {new Date(record.record_date || record.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            record.status === 'active' ? 'bg-green-100 text-green-800' :
                            record.status === 'inactive' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {record.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button
                            onClick={() => {
                              setSelectedRecord(record);
                              setActiveTab('detailed');
                            }}
                            className="text-blue-600 hover:text-blue-900 mr-3"
                          >
                            View Details
                          </button>
                          <button className="text-indigo-600 hover:text-indigo-900">
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              
              {filteredRecords.length === 0 && (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">📋</div>
                  <h3 className={`text-lg font-semibold mb-2 ${
                    actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>No Medical Records Found</h3>
                  <p className="text-gray-600 mb-4">
                    {(!records || records.length === 0) 
                      ? "No medical records have been created yet. Start by creating your first medical record."
                      : "No records match your current search or filter criteria. Try adjusting your filters."}
                  </p>
                  {(profile?.role === 'doctor' || profile?.role === 'nurse') && (!records || records.length === 0) && (
                    <button
                      onClick={() => setActiveTab('create')}
                      className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                    >
                      Create First Medical Record
                    </button>
                  )}
                  <div className="mt-6 bg-blue-50 p-4 rounded-lg border border-blue-200 max-w-md mx-auto">
                    <p className="text-sm text-blue-800">
                      <strong>Note:</strong> Medical records require database tables to be set up. 
                      Please ensure the SQL script has been executed in your Supabase dashboard.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'create' && (profile?.role === 'doctor' || profile?.role === 'nurse') && (
        <div className={`p-6 rounded-lg shadow-md ${
          actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
        }`}>
          <h2 className="text-2xl font-semibold mb-6">Create Comprehensive Medical Record</h2>
          
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Patient *</label>
                <select
                  value={newRecord.patient_id}
                  onChange={(e) => setNewRecord({ ...newRecord, patient_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">Select Patient</option>
                  {Array.from(patientMap.values()).map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {patient.full_name} - {patient.phone}
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Record Type *</label>
                <select
                  value={newRecord.record_type}
                  onChange={(e) => setNewRecord({ ...newRecord, record_type: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="routine">Routine Visit</option>
                  <option value="emergency">Emergency</option>
                  <option value="follow_up">Follow-up</option>
                  <option value="consultation">Consultation</option>
                  <option value="surgery">Surgery</option>
                  <option value="discharge">Discharge</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Severity Level *</label>
                <select
                  value={newRecord.severity_level}
                  onChange={(e) => setNewRecord({ ...newRecord, severity_level: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Record Date *</label>
                <input
                  type="date"
                  value={newRecord.record_date}
                  onChange={(e) => setNewRecord({ ...newRecord, record_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                <select
                  value={newRecord.status}
                  onChange={(e) => setNewRecord({ ...newRecord, status: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Confidentiality</label>
                <select
                  value={newRecord.confidentiality_level}
                  onChange={(e) => setNewRecord({ ...newRecord, confidentiality_level: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="standard">Standard</option>
                  <option value="sensitive">Sensitive</option>
                  <option value="restricted">Restricted</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Primary Diagnosis *</label>
                <textarea
                  value={newRecord.diagnosis}
                  onChange={(e) => setNewRecord({ ...newRecord, diagnosis: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter primary diagnosis with ICD codes if available"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Treatment Plan *</label>
                <textarea
                  value={newRecord.treatment}
                  onChange={(e) => setNewRecord({ ...newRecord, treatment: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Detailed treatment plan and interventions"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Clinical Notes *</label>
              <textarea
                value={newRecord.notes}
                onChange={(e) => setNewRecord({ ...newRecord, notes: e.target.value })}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Comprehensive clinical notes, observations, and recommendations"
                required
              />
            </div>

            {newRecord.vital_signs && (
              <div>
                <h3 className="text-lg font-medium mb-4">Vital Signs</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Systolic BP</label>
                    <input
                      type="number"
                      value={newRecord.vital_signs.blood_pressure_systolic}
                      onChange={(e) => setNewRecord({
                        ...newRecord,
                        vital_signs: {
                          ...newRecord.vital_signs!,
                          blood_pressure_systolic: parseInt(e.target.value) || 0
                        }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="120"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Diastolic BP</label>
                    <input
                      type="number"
                      value={newRecord.vital_signs.blood_pressure_diastolic}
                      onChange={(e) => setNewRecord({
                        ...newRecord,
                        vital_signs: {
                          ...newRecord.vital_signs!,
                          blood_pressure_diastolic: parseInt(e.target.value) || 0
                        }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="80"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Heart Rate</label>
                    <input
                      type="number"
                      value={newRecord.vital_signs.heart_rate}
                      onChange={(e) => setNewRecord({
                        ...newRecord,
                        vital_signs: {
                          ...newRecord.vital_signs!,
                          heart_rate: parseInt(e.target.value) || 0
                        }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="72"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Temp (°F)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={newRecord.vital_signs.temperature}
                      onChange={(e) => setNewRecord({
                        ...newRecord,
                        vital_signs: {
                          ...newRecord.vital_signs!,
                          temperature: parseFloat(e.target.value) || 0
                        }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="98.6"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">O2 Sat (%)</label>
                    <input
                      type="number"
                      value={newRecord.vital_signs.oxygen_saturation}
                      onChange={(e) => setNewRecord({
                        ...newRecord,
                        vital_signs: {
                          ...newRecord.vital_signs!,
                          oxygen_saturation: parseInt(e.target.value) || 0
                        }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="98"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Pain Scale</label>
                    <input
                      type="number"
                      min="0"
                      max="10"
                      value={newRecord.vital_signs.pain_scale}
                      onChange={(e) => setNewRecord({
                        ...newRecord,
                        vital_signs: {
                          ...newRecord.vital_signs!,
                          pain_scale: parseInt(e.target.value) || 0
                        }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="0-10"
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium">Allergies</h3>
                <button
                  type="button"
                  onClick={handleAddAllergy}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  Add Allergy
                </button>
              </div>
              
              {newRecord.allergies?.map((allergy, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4 p-4 border border-gray-200 rounded-lg">
                  <input
                    type="text"
                    placeholder="Allergen"
                    value={allergy.allergen}
                    onChange={(e) => {
                      const updated = [...(newRecord.allergies || [])];
                      updated[index] = { ...updated[index], allergen: e.target.value };
                      setNewRecord({ ...newRecord, allergies: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  
                  <input
                    type="text"
                    placeholder="Reaction"
                    value={allergy.reaction}
                    onChange={(e) => {
                      const updated = [...(newRecord.allergies || [])];
                      updated[index] = { ...updated[index], reaction: e.target.value };
                      setNewRecord({ ...newRecord, allergies: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  
                  <select
                    value={allergy.severity}
                    onChange={(e) => {
                      const updated = [...(newRecord.allergies || [])];
                      updated[index] = { ...updated[index], severity: e.target.value as any };
                      setNewRecord({ ...newRecord, allergies: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="mild">Mild</option>
                    <option value="moderate">Moderate</option>
                    <option value="severe">Severe</option>
                    <option value="life_threatening">Life Threatening</option>
                  </select>
                  
                  <button
                    type="button"
                    onClick={() => {
                      const updated = newRecord.allergies?.filter((_, i) => i !== index) || [];
                      setNewRecord({ ...newRecord, allergies: updated });
                    }}
                    className="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium">Current Medications</h3>
                <button
                  type="button"
                  onClick={handleAddMedication}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  Add Medication
                </button>
              </div>
              
              {newRecord.medications?.map((medication, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-4 p-4 border border-gray-200 rounded-lg">
                  <input
                    type="text"
                    placeholder="Medication Name"
                    value={medication.name}
                    onChange={(e) => {
                      const updated = [...(newRecord.medications || [])];
                      updated[index] = { ...updated[index], name: e.target.value };
                      setNewRecord({ ...newRecord, medications: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  
                  <input
                    type="text"
                    placeholder="Dosage"
                    value={medication.dosage}
                    onChange={(e) => {
                      const updated = [...(newRecord.medications || [])];
                      updated[index] = { ...updated[index], dosage: e.target.value };
                      setNewRecord({ ...newRecord, medications: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  
                  <input
                    type="text"
                    placeholder="Frequency"
                    value={medication.frequency}
                    onChange={(e) => {
                      const updated = [...(newRecord.medications || [])];
                      updated[index] = { ...updated[index], frequency: e.target.value };
                      setNewRecord({ ...newRecord, medications: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  
                  <select
                    value={medication.route}
                    onChange={(e) => {
                      const updated = [...(newRecord.medications || [])];
                      updated[index] = { ...updated[index], route: e.target.value };
                      setNewRecord({ ...newRecord, medications: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="oral">Oral</option>
                    <option value="topical">Topical</option>
                    <option value="injection">Injection</option>
                    <option value="inhalation">Inhalation</option>
                    <option value="sublingual">Sublingual</option>
                  </select>
                  
                  <input
                    type="text"
                    placeholder="Indication"
                    value={medication.indication}
                    onChange={(e) => {
                      const updated = [...(newRecord.medications || [])];
                      updated[index] = { ...updated[index], indication: e.target.value };
                      setNewRecord({ ...newRecord, medications: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  
                  <button
                    type="button"
                    onClick={() => {
                      const updated = newRecord.medications?.filter((_, i) => i !== index) || [];
                      setNewRecord({ ...newRecord, medications: updated });
                    }}
                    className="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium">Chronic Conditions</h3>
                <button
                  type="button"
                  onClick={handleAddChronicCondition}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  Add Condition
                </button>
              </div>
              
              {newRecord.chronic_conditions?.map((condition, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4 p-4 border border-gray-200 rounded-lg">
                  <input
                    type="text"
                    placeholder="Condition Name"
                    value={condition.condition_name}
                    onChange={(e) => {
                      const updated = [...(newRecord.chronic_conditions || [])];
                      updated[index] = { ...updated[index], condition_name: e.target.value };
                      setNewRecord({ ...newRecord, chronic_conditions: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  
                  <input
                    type="text"
                    placeholder="ICD Code"
                    value={condition.icd_code}
                    onChange={(e) => {
                      const updated = [...(newRecord.chronic_conditions || [])];
                      updated[index] = { ...updated[index], icd_code: e.target.value };
                      setNewRecord({ ...newRecord, chronic_conditions: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  
                  <select
                    value={condition.current_status}
                    onChange={(e) => {
                      const updated = [...(newRecord.chronic_conditions || [])];
                      updated[index] = { ...updated[index], current_status: e.target.value as any };
                      setNewRecord({ ...newRecord, chronic_conditions: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="stable">Stable</option>
                    <option value="improving">Improving</option>
                    <option value="worsening">Worsening</option>
                    <option value="resolved">Resolved</option>
                  </select>
                  
                  <button
                    type="button"
                    onClick={() => {
                      const updated = newRecord.chronic_conditions?.filter((_, i) => i !== index) || [];
                      setNewRecord({ ...newRecord, chronic_conditions: updated });
                    }}
                    className="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end space-x-4">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className="px-6 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateRecord}
                disabled={loading}
                className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 flex items-center"
              >
                {loading && <Spinner />}
                Create Medical Record
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'detailed' && selectedRecord && (
        <div className={`p-6 rounded-lg shadow-md ${
          actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
        }`}>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-semibold">Medical Record Details</h2>
            <button
              onClick={() => setActiveTab('overview')}
              className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
            >
              Back to Overview
            </button>
          </div>
          
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div>
                <h3 className="text-lg font-medium mb-2">Patient Information</h3>
                <div className="space-y-2">
                  <p><span className="font-medium">Name:</span> {patientMap.get(selectedRecord.patient_id)?.full_name}</p>
                  <p><span className="font-medium">Age:</span> {patientMap.get(selectedRecord.patient_id)?.age}</p>
                  <p><span className="font-medium">Phone:</span> {patientMap.get(selectedRecord.patient_id)?.phone}</p>
                  <p><span className="font-medium">ABHA ID:</span> {patientMap.get(selectedRecord.patient_id)?.abha_id || 'Not available'}</p>
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-medium mb-2">Record Information</h3>
                <div className="space-y-2">
                  <p><span className="font-medium">Type:</span> <span className={`px-2 py-1 rounded text-sm ${getTypeColor(selectedRecord.record_type)}`}>{selectedRecord.record_type}</span></p>
                  <p><span className="font-medium">Severity:</span> <span className={`px-2 py-1 rounded text-sm ${getSeverityColor(selectedRecord.severity_level)}`}>{selectedRecord.severity_level}</span></p>
                  <p><span className="font-medium">Date:</span> {new Date(selectedRecord.record_date || selectedRecord.created_at).toLocaleDateString()}</p>
                  <p><span className="font-medium">Status:</span> {selectedRecord.status}</p>
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-medium mb-2">Provider Information</h3>
                <div className="space-y-2">
                  <p><span className="font-medium">Doctor:</span> {doctorMap.get(selectedRecord.doctor_id || '') || 'Not assigned'}</p>
                  <p><span className="font-medium">Confidentiality:</span> {selectedRecord.confidentiality_level}</p>
                  <p><span className="font-medium">Last Updated:</span> {new Date(selectedRecord.updated_at || selectedRecord.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-medium mb-4">Clinical Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium mb-2">Diagnosis</h4>
                  <p className="text-gray-700 bg-gray-50 p-3 rounded-lg">{selectedRecord.diagnosis}</p>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Treatment Plan</h4>
                  <p className="text-gray-700 bg-gray-50 p-3 rounded-lg">{selectedRecord.treatment}</p>
                </div>
              </div>
              
              <div className="mt-4">
                <h4 className="font-medium mb-2">Clinical Notes</h4>
                <p className="text-gray-700 bg-gray-50 p-3 rounded-lg">{selectedRecord.notes}</p>
              </div>
            </div>

            {selectedRecord.vital_signs && (
              <div>
                <h3 className="text-lg font-medium mb-4">Vital Signs</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  <div className="bg-gray-50 p-3 rounded-lg text-center">
                    <div className="text-2xl font-bold text-red-600">{selectedRecord.vital_signs.blood_pressure_systolic}/{selectedRecord.vital_signs.blood_pressure_diastolic}</div>
                    <div className="text-sm text-gray-600">Blood Pressure</div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-lg text-center">
                    <div className="text-2xl font-bold text-blue-600">{selectedRecord.vital_signs.heart_rate}</div>
                    <div className="text-sm text-gray-600">Heart Rate (bpm)</div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-lg text-center">
                    <div className="text-2xl font-bold text-green-600">{selectedRecord.vital_signs.temperature}°F</div>
                    <div className="text-sm text-gray-600">Temperature</div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-lg text-center">
                    <div className="text-2xl font-bold text-purple-600">{selectedRecord.vital_signs.oxygen_saturation}%</div>
                    <div className="text-sm text-gray-600">O2 Saturation</div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-lg text-center">
                    <div className="text-2xl font-bold text-indigo-600">{selectedRecord.vital_signs.respiratory_rate}</div>
                    <div className="text-sm text-gray-600">Respiratory Rate</div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-lg text-center">
                    <div className="text-2xl font-bold text-orange-600">{selectedRecord.vital_signs.pain_scale}/10</div>
                    <div className="text-sm text-gray-600">Pain Scale</div>
                  </div>
                </div>
              </div>
            )}

            {selectedRecord.allergies && selectedRecord.allergies.length > 0 && (
              <div>
                <h3 className="text-lg font-medium mb-4">Allergies</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedRecord.allergies.map((allergy, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">{allergy.allergen}</h4>
                        <span className={`px-2 py-1 rounded text-sm ${
                          allergy.severity === 'life_threatening' ? 'bg-red-100 text-red-800' :
                          allergy.severity === 'severe' ? 'bg-orange-100 text-orange-800' :
                          allergy.severity === 'moderate' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {allergy.severity}
                        </span>
                      </div>
                      <p className="text-gray-600 text-sm">{allergy.reaction}</p>
                      <p className="text-xs text-gray-500 mt-2">Status: {allergy.status}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedRecord.medications && selectedRecord.medications.length > 0 && (
              <div>
                <h3 className="text-lg font-medium mb-4">Current Medications</h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Medication</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Dosage</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Frequency</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Route</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Indication</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${
                  actualTheme === 'dark' 
                    ? 'bg-gray-800 divide-gray-700' 
                    : 'bg-white divide-gray-200'
                }`}>
                      {selectedRecord.medications.map((medication, index) => (
                        <tr key={index}>
                          <td className={`px-4 py-2 text-sm font-medium ${
                            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>{medication.name}</td>
                          <td className={`px-4 py-2 text-sm ${
                            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>{medication.dosage}</td>
                          <td className={`px-4 py-2 text-sm ${
                            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>{medication.frequency}</td>
                          <td className={`px-4 py-2 text-sm ${
                            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>{medication.route}</td>
                          <td className={`px-4 py-2 text-sm ${
                            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>{medication.indication}</td>
                          <td className="px-4 py-2 text-sm">
                            <span className={`px-2 py-1 rounded text-xs ${
                              medication.status === 'active' ? 'bg-green-100 text-green-800' :
                              medication.status === 'discontinued' ? 'bg-red-100 text-red-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {medication.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {selectedRecord.chronic_conditions && selectedRecord.chronic_conditions.length > 0 && (
              <div>
                <h3 className="text-lg font-medium mb-4">Chronic Conditions</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedRecord.chronic_conditions.map((condition, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">{condition.condition_name}</h4>
                        <span className={`px-2 py-1 rounded text-sm ${
                          condition.current_status === 'stable' ? 'bg-green-100 text-green-800' :
                          condition.current_status === 'improving' ? 'bg-blue-100 text-blue-800' :
                          condition.current_status === 'worsening' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {condition.current_status}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">ICD: {condition.icd_code}</p>
                      <p className="text-sm text-gray-600">Diagnosed: {new Date(condition.diagnosis_date).toLocaleDateString()}</p>
                      <p className="text-sm text-gray-600">QoL Impact: {condition.quality_of_life_impact}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className={`p-6 rounded-lg shadow-md ${
          actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
        }`}>
          <h2 className="text-2xl font-semibold mb-6">Medical Records Analytics</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 rounded-lg text-white">
              <div className="text-3xl font-bold">{recordStats.total_records}</div>
              <div className="text-blue-100">Total Records</div>
              <div className="text-sm text-blue-200 mt-2">All-time medical records</div>
            </div>
            
            <div className="bg-gradient-to-r from-green-500 to-green-600 p-6 rounded-lg text-white">
              <div className="text-3xl font-bold">{recordStats.active_records}</div>
              <div className="text-green-100">Active Records</div>
              <div className="text-sm text-green-200 mt-2">Currently active cases</div>
            </div>
            
            <div className="bg-gradient-to-r from-red-500 to-red-600 p-6 rounded-lg text-white">
              <div className="text-3xl font-bold">{recordStats.critical_records}</div>
              <div className="text-red-100">Critical Cases</div>
              <div className="text-sm text-red-200 mt-2">Requiring immediate attention</div>
            </div>
            
            <div className="bg-gradient-to-r from-purple-500 to-purple-600 p-6 rounded-lg text-white">
              <div className="text-3xl font-bold">{recordStats.completion_rate}%</div>
              <div className="text-purple-100">Completion Rate</div>
              <div className="text-sm text-purple-200 mt-2">Records with complete data</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-semibold mb-4">Records by Type</h3>
              <div className="space-y-3">
                {['routine', 'emergency', 'follow_up', 'consultation', 'surgery', 'discharge'].map(type => {
                  const count = filteredRecords.filter(r => r.record_type === type).length;
                  const percentage = recordStats.total_records > 0 ? (count / recordStats.total_records * 100).toFixed(1) : '0';
                  return (
                    <div key={type} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center">
                        <span className={`px-2 py-1 rounded text-sm mr-3 ${getTypeColor(type)}`}>
                          {type.replace('_', ' ').toUpperCase()}
                        </span>
                        <span className="font-medium">{count} records</span>
                      </div>
                      <span className="text-gray-600">{percentage}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-4">Records by Severity</h3>
              <div className="space-y-3">
                {['critical', 'high', 'medium', 'low'].map(severity => {
                  const count = filteredRecords.filter(r => r.severity_level === severity).length;
                  const percentage = recordStats.total_records > 0 ? (count / recordStats.total_records * 100).toFixed(1) : '0';
                  return (
                    <div key={severity} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center">
                        <span className={`px-2 py-1 rounded text-sm mr-3 ${getSeverityColor(severity)}`}>
                          {severity.toUpperCase()}
                        </span>
                        <span className="font-medium">{count} records</span>
                      </div>
                      <span className="text-gray-600">{percentage}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-8">
            <h3 className="text-lg font-semibold mb-4">Recent Activity</h3>
            <div className="space-y-3">
              {filteredRecords.slice(0, 10).map((record) => {
                const patient = patientMap.get(record.patient_id);
                return (
                  <div key={record.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <div className="font-medium">{patient?.full_name || 'Unknown Patient'}</div>
                      <div className="text-sm text-gray-600">{record.diagnosis}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-gray-600">
                        {new Date(record.record_date || record.created_at).toLocaleDateString()}
                      </div>
                      <div className="flex space-x-2 mt-1">
                        <span className={`px-2 py-1 rounded text-xs ${getTypeColor(record.record_type)}`}>
                          {record.record_type}
                        </span>
                        <span className={`px-2 py-1 rounded text-xs ${getSeverityColor(record.severity_level)}`}>
                          {record.severity_level}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MedicalRecords;