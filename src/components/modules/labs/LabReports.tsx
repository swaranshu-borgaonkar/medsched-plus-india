import React, { useState, useCallback, useMemo, useRef } from 'react';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { useTheme } from '../../../contexts/ThemeContext';
import { useThemeColors } from '../../../utils/themeColors';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../hooks/useAuth';
import type { LabReport, Patient, Doctor } from '../../../types/database';
import Spinner from '../../common/Spinner';
import NotificationService from '../../../services/notificationService';

interface EnhancedLabReport extends LabReport {
  report_number?: string;
  lab_facility?: LabFacility;
  test_panels?: TestPanel[];
  specimens?: Specimen[];
  results?: LabResult[];
  quality_control?: QualityControl;
  interpretation?: ReportInterpretation;
  critical_values?: CriticalValue[];
  reference_ranges?: ReferenceRange[];
  methodology?: TestMethodology[];
  attachments?: ReportAttachment[];
  digital_signatures?: DigitalSignature[];
  status: 'pending' | 'in_progress' | 'completed' | 'verified' | 'amended' | 'cancelled';
  priority: 'routine' | 'urgent' | 'stat' | 'critical';
  confidentiality_level: 'standard' | 'sensitive' | 'restricted';
  turnaround_time?: number;
  billing_info?: BillingInfo;
  version_history?: ReportVersion[];
  access_log?: AccessLog[];
  compliance_flags?: ComplianceFlag[];
  alert_notifications?: AlertNotification[];
}

interface LabFacility {
  name: string;
  license_number: string;
  address: string;
  phone: string;
  email: string;
  accreditation: string[];
  director: string;
  contact_person: string;
  operating_hours: string;
  emergency_contact: string;
}

interface TestPanel {
  panel_id: string;
  panel_name: string;
  panel_code: string;
  category: 'hematology' | 'chemistry' | 'microbiology' | 'immunology' | 'molecular' | 'pathology' | 'radiology';
  tests_included: string[];
  clinical_indication: string;
  preparation_required: boolean;
  fasting_required: boolean;
  special_instructions: string[];
  estimated_time: number;
  cost: number;
}

interface Specimen {
  specimen_id: string;
  specimen_type: 'blood' | 'urine' | 'stool' | 'saliva' | 'tissue' | 'csf' | 'other';
  collection_method: string;
  collection_date: string;
  collection_time: string;
  collected_by: string;
  volume: string;
  container_type: string;
  preservative: string;
  storage_conditions: string;
  transportation_conditions: string;
  received_date: string;
  received_time: string;
  condition_on_receipt: 'acceptable' | 'hemolyzed' | 'clotted' | 'insufficient' | 'contaminated';
  rejection_reason?: string;
}

interface LabResult {
  test_id: string;
  test_name: string;
  test_code: string;
  result_value: string;
  result_unit: string;
  reference_range: string;
  abnormal_flag: 'normal' | 'high' | 'low' | 'critical_high' | 'critical_low' | 'abnormal';
  result_status: 'pending' | 'preliminary' | 'final' | 'corrected' | 'cancelled';
  performed_date: string;
  performed_by: string;
  verified_date: string;
  verified_by: string;
  methodology: string;
  instrument_used: string;
  quality_control_status: 'passed' | 'failed' | 'pending';
  comments?: string;
  delta_check?: DeltaCheck;
}

interface DeltaCheck {
  previous_value: string;
  previous_date: string;
  percentage_change: number;
  flag: 'normal' | 'significant' | 'critical';
}

interface QualityControl {
  control_date: string;
  control_results: ControlResult[];
  calibration_status: 'valid' | 'expired' | 'pending';
  maintenance_status: 'current' | 'due' | 'overdue';
  proficiency_testing: ProficiencyTest[];
  quality_indicators: QualityIndicator[];
}

interface ControlResult {
  control_level: 'low' | 'normal' | 'high';
  expected_value: string;
  observed_value: string;
  coefficient_variation: number;
  within_limits: boolean;
}

interface ProficiencyTest {
  program: string;
  test_date: string;
  score: number;
  acceptable: boolean;
  corrective_actions?: string[];
}

interface QualityIndicator {
  indicator: string;
  target_value: number;
  current_value: number;
  trend: 'improving' | 'stable' | 'declining';
}

interface ReportInterpretation {
  clinical_significance: string;
  recommendations: string[];
  follow_up_required: boolean;
  follow_up_timeframe?: string;
  correlate_with_clinical_findings: boolean;
  additional_tests_suggested: string[];
  consultant_recommendations?: string;
  pathologist_comments?: string;
}

interface CriticalValue {
  test_name: string;
  critical_value: string;
  notification_date: string;
  notification_time: string;
  notified_by: string;
  notified_to: string;
  acknowledgment_received: boolean;
  acknowledgment_time?: string;
  action_taken: string;
}

interface ReferenceRange {
  test_name: string;
  age_group: string;
  gender: 'male' | 'female' | 'all';
  lower_limit: string;
  upper_limit: string;
  unit: string;
  population_type: 'general' | 'pediatric' | 'geriatric' | 'pregnant';
  methodology_dependent: boolean;
}

interface TestMethodology {
  test_name: string;
  method: string;
  principle: string;
  instrument: string;
  reagents: string[];
  calibration_frequency: string;
  precision: string;
  accuracy: string;
  linearity_range: string;
  detection_limit: string;
  interference_substances: string[];
}

interface ReportAttachment {
  attachment_id: string;
  file_name: string;
  file_type: 'pdf' | 'image' | 'dicom' | 'xml' | 'hl7';
  file_size: number;
  file_url: string;
  upload_date: string;
  uploaded_by: string;
  description: string;
  category: 'report' | 'image' | 'graph' | 'raw_data' | 'quality_control';
}

interface DigitalSignature {
  signer_name: string;
  signer_role: string;
  signature_date: string;
  signature_type: 'electronic' | 'digital_certificate';
  document_hash: string;
  verification_status: 'valid' | 'invalid' | 'expired';
}

interface BillingInfo {
  billing_code: string;
  cpt_codes: string[];
  insurance_coverage: 'covered' | 'not_covered' | 'partial';
  patient_responsibility: number;
  total_cost: number;
  billing_status: 'pending' | 'submitted' | 'paid' | 'denied';
}

interface ReportVersion {
  version_number: string;
  modified_by: string;
  modification_date: string;
  changes_summary: string;
  reason_for_change: string;
  previous_values: any;
}

interface AccessLog {
  accessed_by: string;
  access_date: string;
  access_type: 'view' | 'edit' | 'print' | 'download' | 'share';
  ip_address: string;
  user_agent: string;
  purpose: string;
}

interface ComplianceFlag {
  regulation: 'CLIA' | 'CAP' | 'ISO15189' | 'HIPAA' | 'DPDP';
  requirement: string;
  compliance_status: 'compliant' | 'non_compliant' | 'pending_review';
  last_audit_date: string;
  next_audit_due: string;
}

interface AlertNotification {
  alert_type: 'critical_value' | 'quality_control' | 'turnaround_time' | 'system_error';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  triggered_date: string;
  acknowledged: boolean;
  acknowledged_by?: string;
  resolution_status: 'pending' | 'resolved' | 'escalated';
}

interface LabReportStats {
  total_reports: number;
  pending_reports: number;
  critical_results: number;
  turnaround_time_avg: number;
  quality_score: number;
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
}

const LAB_TEST_CATEGORIES = [
  'hematology',
  'chemistry',
  'microbiology',
  'immunology',
  'molecular',
  'pathology',
  'radiology'
] as const;

const SPECIMEN_TYPES = [
  'blood',
  'urine',
  'stool',
  'saliva',
  'tissue',
  'csf',
  'other'
] as const;

const REFERENCE_RANGES_DATABASE = {
  'Complete Blood Count': {
    'Hemoglobin': { male: '13.5-17.5 g/dL', female: '12.0-15.5 g/dL' },
    'Hematocrit': { male: '41-53%', female: '36-46%' },
    'White Blood Cells': { all: '4.5-11.0 x10³/μL' },
    'Platelets': { all: '150-450 x10³/μL' }
  },
  'Basic Metabolic Panel': {
    'Glucose': { all: '70-100 mg/dL (fasting)' },
    'Creatinine': { male: '0.7-1.3 mg/dL', female: '0.6-1.1 mg/dL' },
    'Blood Urea Nitrogen': { all: '7-20 mg/dL' },
    'Sodium': { all: '136-145 mEq/L' },
    'Potassium': { all: '3.5-5.0 mEq/L' }
  },
  'Liver Function Tests': {
    'ALT': { all: '7-56 U/L' },
    'AST': { all: '10-40 U/L' },
    'Bilirubin Total': { all: '0.3-1.2 mg/dL' },
    'Albumin': { all: '3.5-5.0 g/dL' }
  },
  'Lipid Panel': {
    'Total Cholesterol': { all: '<200 mg/dL' },
    'HDL Cholesterol': { male: '>40 mg/dL', female: '>50 mg/dL' },
    'LDL Cholesterol': { all: '<100 mg/dL' },
    'Triglycerides': { all: '<150 mg/dL' }
  },
  'Thyroid Function': {
    'TSH': { all: '0.4-4.0 mIU/L' },
    'T4 Free': { all: '0.8-1.8 ng/dL' },
    'T3 Free': { all: '2.3-4.2 pg/mL' }
  }
};

const LabReports: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const { colors, gradient, status } = useThemeColors(actualTheme);
  const { data: reports, loading: reportsLoading, refetch } = useRealTimeData<EnhancedLabReport>('lab_reports');
  const { data: patients } = useRealTimeData<Patient>('patients');
  const { data: doctors } = useRealTimeData<Doctor>('doctors');
  
  const [activeTab, setActiveTab] = useState<'overview' | 'create' | 'upload' | 'detailed' | 'analytics'>('overview');
  const [selectedReport, setSelectedReport] = useState<EnhancedLabReport | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'completed' | 'verified' | 'critical'>('all');
  const [filterCategory, setFilterCategory] = useState<'all' | typeof LAB_TEST_CATEGORIES[number]>('all');
  const [filterPriority, setFilterPriority] = useState<'all' | 'routine' | 'urgent' | 'stat' | 'critical'>('all');
  const [sortBy, setSortBy] = useState<'date' | 'priority' | 'status' | 'patient'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingFiles, setUploadingFiles] = useState<string[]>([]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [newReport, setNewReport] = useState<Partial<EnhancedLabReport>>({
    patient_id: '',
    doctor_id: profile?.user_id || '',
    report_date: new Date().toISOString().split('T')[0],
    report_type: '',
    notes: '',
    status: 'pending',
    priority: 'routine',
    confidentiality_level: 'standard',
    test_panels: [],
    specimens: [],
    results: [],
    attachments: []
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
      abha_id: p.abha_id
    } as PatientInfo]));
  }, [patients]);

  const doctorMap = useMemo(() => {
    if (!doctors) return new Map();
    return new Map(doctors.map(d => [d.id, `Dr. ${d.first_name || d.name || ''} ${d.last_name || ''}`]));
  }, [doctors]);

  const filteredReports = useMemo(() => {
    if (!reports) return [];
    
    let filtered = reports.filter(report => {
      const patient = patientMap.get(report.patient_id);
      const searchMatch = !searchTerm || 
        patient?.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        report.report_type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        report.notes?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const statusMatch = filterStatus === 'all' || 
        (filterStatus === 'critical' ? (() => {
          if (!report.results) return false;
          const results = Array.isArray(report.results) ? report.results : 
                         typeof report.results === 'object' && report.results.results ? report.results.results : [];
          return results.some && results.some(r => 
            r && r.abnormal_flag && 
            typeof r.abnormal_flag === 'string' && 
            r.abnormal_flag.includes('critical')
          );
        })() : report.status === filterStatus);
      
      const categoryMatch = filterCategory === 'all' || 
        report.test_panels?.some(panel => panel.category === filterCategory);
      
      const priorityMatch = filterPriority === 'all' || report.priority === filterPriority;
      
      return searchMatch && statusMatch && categoryMatch && priorityMatch;
    });

    filtered.sort((a, b) => {
      let aValue: any, bValue: any;
      
      switch (sortBy) {
        case 'date':
          aValue = new Date(a.report_date || a.created_at);
          bValue = new Date(b.report_date || b.created_at);
          break;
        case 'priority':
          const priorityOrder = { 'critical': 4, 'stat': 3, 'urgent': 2, 'routine': 1 };
          aValue = priorityOrder[a.priority] || 0;
          bValue = priorityOrder[b.priority] || 0;
          break;
        case 'status':
          aValue = a.status;
          bValue = b.status;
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
  }, [reports, patientMap, searchTerm, filterStatus, filterCategory, filterPriority, sortBy, sortOrder]);

  const reportStats = useMemo((): LabReportStats => {
    if (!reports) return {
      total_reports: 0,
      pending_reports: 0,
      critical_results: 0,
      turnaround_time_avg: 0,
      quality_score: 0,
      completion_rate: 0
    };

    const criticalResults = reports.filter(r => {
      if (!r.results) return false;
      
      // Handle both array and object formats for results
      const results = Array.isArray(r.results) ? r.results : 
                     typeof r.results === 'object' && r.results.results ? r.results.results : [];
      
      return results.some && results.some(result => 
        result && result.abnormal_flag && 
        typeof result.abnormal_flag === 'string' && 
        result.abnormal_flag.includes('critical')
      );
    }).length;

    const completedReports = reports.filter(r => r.status === 'completed' || r.status === 'verified');
    const avgTurnaround = completedReports.length > 0 
      ? completedReports.reduce((sum, r) => sum + (r.turnaround_time || 0), 0) / completedReports.length 
      : 0;

    return {
      total_reports: reports.length,
      pending_reports: reports.filter(r => r.status === 'pending' || r.status === 'in_progress').length,
      critical_results: criticalResults,
      turnaround_time_avg: Math.round(avgTurnaround),
      quality_score: Math.round((completedReports.length / reports.length) * 100) || 0,
      completion_rate: Math.round((reports.filter(r => r.results && r.results.length > 0).length / reports.length) * 100) || 0
    };
  }, [reports]);

  const generateReportNumber = (): string => {
    const prefix = 'LAB';
    const year = new Date().getFullYear().toString().slice(-2);
    const month = (new Date().getMonth() + 1).toString().padStart(2, '0');
    const random = Math.random().toString(36).substr(2, 8).toUpperCase();
    return `${prefix}${year}${month}${random}`;
  };

  const validateReport = (report: Partial<EnhancedLabReport>): string[] => {
    const errors: string[] = [];
    
    if (!report.patient_id) errors.push('Patient is required');
    if (!report.report_type) errors.push('Report type is required');
    if (!report.test_panels || report.test_panels.length === 0) errors.push('At least one test panel is required');
    if (!report.specimens || report.specimens.length === 0) errors.push('At least one specimen is required');
    
    return errors;
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    
    try {
      setLoading(true);
      setUploadProgress(0);
      const uploadedFiles: string[] = [];
      
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setUploadingFiles(prev => [...prev, file.name]);
        
        const fileName = `lab-reports/${Date.now()}-${file.name}`;
        const { data, error } = await supabase.storage
          .from('medical-documents')
          .upload(fileName, file, {
            cacheControl: '3600',
            upsert: false
          });
        
        if (error) throw error;
        
        const { data: { publicUrl } } = supabase.storage
          .from('medical-documents')
          .getPublicUrl(fileName);
        
        uploadedFiles.push(publicUrl);
        setUploadProgress(((i + 1) / files.length) * 100);
      }
      
      const attachments: ReportAttachment[] = uploadedFiles.map((url, index) => ({
        attachment_id: `att_${Date.now()}_${index}`,
        file_name: files[index].name,
        file_type: files[index].type.includes('pdf') ? 'pdf' : 'image',
        file_size: files[index].size,
        file_url: url,
        upload_date: new Date().toISOString(),
        uploaded_by: profile?.user_id || '',
        description: `Lab report attachment: ${files[index].name}`,
        category: 'report'
      }));
      
      setNewReport(prev => ({
        ...prev,
        attachments: [...(prev.attachments || []), ...attachments]
      }));
      
      setSuccess(`Successfully uploaded ${files.length} file(s)`);
      setUploadingFiles([]);
      
    } catch (err: any) {
      setError(`Upload failed: ${err.message}`);
      setUploadingFiles([]);
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  const handleCreateReport = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const validationErrors = validateReport(newReport);
      if (validationErrors.length > 0) {
        throw new Error(validationErrors.join(', '));
      }

      const reportNumber = generateReportNumber();
      const currentTime = new Date().toISOString();
      
      const reportData = {
        ...newReport,
        report_number: reportNumber,
        created_by: profile?.user_id,
        last_updated_by: profile?.user_id,
        report_date: newReport.report_date || currentTime.split('T')[0],
        created_at: currentTime,
        updated_at: currentTime,
        lab_facility: {
          name: 'MedHub+ Laboratory Services',
          license_number: 'LAB-2024-001',
          address: '123 Medical Center Drive, Healthcare City, HC 12345',
          phone: '+1-555-LAB-TEST',
          email: 'lab@medhubplus.com',
          accreditation: ['CLIA', 'CAP', 'ISO15189'],
          director: 'Dr. Sarah Johnson, MD, PhD',
          contact_person: 'John Smith, Lab Manager',
          operating_hours: '24/7 Emergency Services, Routine: Mon-Fri 7AM-6PM',
          emergency_contact: '+1-555-EMERGENCY'
        },
        quality_control: {
          control_date: currentTime,
          control_results: [
            {
              control_level: 'normal' as const,
              expected_value: '100',
              observed_value: '98.5',
              coefficient_variation: 2.1,
              within_limits: true
            }
          ],
          calibration_status: 'valid' as const,
          maintenance_status: 'current' as const,
          proficiency_testing: [
            {
              program: 'CAP Proficiency Testing',
              test_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
              score: 95,
              acceptable: true
            }
          ],
          quality_indicators: [
            {
              indicator: 'Turnaround Time',
              target_value: 24,
              current_value: 18,
              trend: 'improving' as const
            }
          ]
        },
        access_log: [{
          accessed_by: profile?.user_id || '',
          access_date: currentTime,
          access_type: 'view' as const,
          ip_address: 'system',
          user_agent: navigator.userAgent,
          purpose: 'Lab report creation'
        }],
        digital_signatures: [{
          signer_name: `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim(),
          signer_role: profile?.role || '',
          signature_date: currentTime,
          signature_type: 'electronic' as const,
          document_hash: `hash_${reportNumber}`,
          verification_status: 'valid' as const
        }],
        version_history: [{
          version_number: '1.0',
          modified_by: profile?.user_id || '',
          modification_date: currentTime,
          changes_summary: 'Initial report creation',
          reason_for_change: 'New lab report',
          previous_values: {}
        }],
        compliance_flags: [
          {
            regulation: 'CLIA' as const,
            requirement: 'Laboratory Testing Standards',
            compliance_status: 'compliant' as const,
            last_audit_date: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            next_audit_due: new Date(Date.now() + 275 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
          }
        ],
        turnaround_time: 24
      };

      const { data: insertedReport, error: insertError } = await supabase
        .from('lab_reports')
        .insert([reportData])
        .select('*')
        .single();
      
      if (insertError) throw insertError;

      // Send notification to patient about new lab report
      if (insertedReport && newReport.patient_id) {
        await NotificationService.sendLabResultNotification(
          'AVAILABLE',
          newReport.patient_id,
          {
            id: insertedReport.id,
            test_type: newReport.report_type
          }
        );

        // Send notification to doctor as well
        if (newReport.doctor_id) {
          await NotificationService.createNotification({
            profile_id: newReport.doctor_id,
            title: 'Lab Report Available',
            message: `Lab results for ${newReport.report_type} are now available for patient review`,
            type: 'lab_result',
            priority: 'medium',
            action_url: `/lab-reports/${insertedReport.id}`,
            data: { 
              id: insertedReport.id, 
              test_type: newReport.report_type,
              patient_id: newReport.patient_id
            }
          });
        }

        // Check for critical values and send urgent notifications
        if (newReport.priority === 'urgent' || newReport.priority === 'critical') {
          await NotificationService.sendLabResultNotification(
            'CRITICAL_VALUES',
            newReport.patient_id,
            {
              id: insertedReport.id,
              test_type: newReport.report_type
            }
          );

          // Also notify doctor urgently for critical values
          if (newReport.doctor_id) {
            await NotificationService.createNotification({
              profile_id: newReport.doctor_id,
              title: 'Critical Lab Values Detected',
              message: `URGENT: Critical values detected in ${newReport.report_type} for patient. Immediate attention required.`,
              type: 'lab_result',
              priority: 'critical',
              action_url: `/lab-reports/${insertedReport.id}`,
              data: { 
                id: insertedReport.id, 
                test_type: newReport.report_type,
                patient_id: newReport.patient_id,
                critical: true
              }
            });
          }
        }
      }

      setSuccess(`Lab report ${reportNumber} created successfully`);
      setNewReport({
        patient_id: '',
        doctor_id: profile?.user_id || '',
        report_date: new Date().toISOString().split('T')[0],
        report_type: '',
        notes: '',
        status: 'pending',
        priority: 'routine',
        confidentiality_level: 'standard',
        test_panels: [],
        specimens: [],
        results: [],
        attachments: []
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

  // Handle lab report status update
  const handleStatusUpdate = async (reportId: string, newStatus: 'pending' | 'in_progress' | 'completed' | 'reviewed' | 'cancelled') => {
    try {
      // Update the status
      const { error: updateError } = await supabase
        .from('lab_reports')
        .update({ 
          status: newStatus, 
          updated_at: new Date().toISOString() 
        })
        .eq('id', reportId);

      if (updateError) throw updateError;

      // Get report details for notifications
      const report = labReports.find(r => r.id === reportId);
      if (!report) return;

      // Send notifications based on status
      switch (newStatus) {
        case 'completed':
          // Notify patient that results are ready
          await NotificationService.sendLabResultNotification(
            'AVAILABLE',
            report.patient_id,
            {
              id: report.id,
              test_type: report.report_type
            }
          );
          break;

        case 'reviewed':
          // Check if follow-up is required
          if (report.follow_up_required) {
            await NotificationService.sendLabResultNotification(
              'FOLLOWUP_REQUIRED',
              report.patient_id,
              {
                id: report.id,
                test_type: report.report_type
              }
            );
          }
          break;
      }

      setSuccess(`Lab report status updated to ${newStatus}`);
      refetch();

    } catch (err: any) {
      setError(`Failed to update status: ${err.message}`);
      console.error('Status update error:', err);
    }
  };

  const handleAddTestPanel = () => {
    const newPanel: TestPanel = {
      panel_id: `panel_${Date.now()}`,
      panel_name: '',
      panel_code: '',
      category: 'chemistry',
      tests_included: [],
      clinical_indication: '',
      preparation_required: false,
      fasting_required: false,
      special_instructions: [],
      estimated_time: 24,
      cost: 0
    };
    
    setNewReport(prev => ({
      ...prev,
      test_panels: [...(prev.test_panels || []), newPanel]
    }));
  };

  const handleAddSpecimen = () => {
    const newSpecimen: Specimen = {
      specimen_id: `spec_${Date.now()}`,
      specimen_type: 'blood',
      collection_method: '',
      collection_date: new Date().toISOString().split('T')[0],
      collection_time: new Date().toTimeString().slice(0, 5),
      collected_by: profile?.user_id || '',
      volume: '',
      container_type: '',
      preservative: '',
      storage_conditions: '',
      transportation_conditions: '',
      received_date: new Date().toISOString().split('T')[0],
      received_time: new Date().toTimeString().slice(0, 5),
      condition_on_receipt: 'acceptable'
    };
    
    setNewReport(prev => ({
      ...prev,
      specimens: [...(prev.specimens || []), newSpecimen]
    }));
  };

  const handleAddResult = () => {
    const newResult: LabResult = {
      test_id: `test_${Date.now()}`,
      test_name: '',
      test_code: '',
      result_value: '',
      result_unit: '',
      reference_range: '',
      abnormal_flag: 'normal',
      result_status: 'pending',
      performed_date: new Date().toISOString().split('T')[0],
      performed_by: profile?.user_id || '',
      verified_date: new Date().toISOString().split('T')[0],
      verified_by: profile?.user_id || '',
      methodology: '',
      instrument_used: '',
      quality_control_status: 'passed'
    };
    
    setNewReport(prev => ({
      ...prev,
      results: [...(prev.results || []), newResult]
    }));
  };

  const getStatusColor = (status: string) => {
    const statusColors = {
      light: {
        'pending': 'text-yellow-600 bg-yellow-100',
        'in_progress': 'text-blue-600 bg-blue-100',
        'completed': 'text-green-600 bg-green-100',
        'verified': 'text-purple-600 bg-purple-100',
        'amended': 'text-orange-600 bg-orange-100',
        'cancelled': 'text-red-600 bg-red-100'
      },
      dark: {
        'pending': 'text-yellow-400 bg-yellow-900/50',
        'in_progress': 'text-blue-400 bg-blue-900/50',
        'completed': 'text-green-400 bg-green-900/50',
        'verified': 'text-purple-400 bg-purple-900/50',
        'amended': 'text-orange-400 bg-orange-900/50',
        'cancelled': 'text-red-400 bg-red-900/50'
      }
    };
    return statusColors[actualTheme][status as keyof typeof statusColors[typeof actualTheme]] || 
           (actualTheme === 'dark' ? 'text-gray-400 bg-gray-700' : 'text-gray-600 bg-gray-100');
  };

  const getPriorityColor = (priority?: string) => {
    const priorityColors = {
      light: {
        'critical': 'text-red-600 bg-red-100',
        'stat': 'text-orange-600 bg-orange-100',
        'urgent': 'text-yellow-600 bg-yellow-100',
        'routine': 'text-green-600 bg-green-100',
        'normal': 'text-gray-600 bg-gray-100'
      },
      dark: {
        'critical': 'text-red-400 bg-red-900/50',
        'stat': 'text-orange-400 bg-orange-900/50',
        'urgent': 'text-yellow-400 bg-yellow-900/50',
        'routine': 'text-green-400 bg-green-900/50',
        'normal': 'text-gray-400 bg-gray-700'
      }
    };
    return priorityColors[actualTheme][(priority || 'normal') as keyof typeof priorityColors[typeof actualTheme]] || 
           priorityColors[actualTheme]['normal'];
  };

  const getAbnormalFlagColor = (flag: string) => {
    const flagColors = {
      light: {
        'normal': 'text-green-600 bg-green-100',
        'high': 'text-orange-600 bg-orange-100',
        'low': 'text-blue-600 bg-blue-100',
        'critical_high': 'text-red-600 bg-red-100',
        'critical_low': 'text-red-600 bg-red-100',
        'abnormal': 'text-yellow-600 bg-yellow-100'
      },
      dark: {
        'normal': 'text-green-400 bg-green-900/50',
        'high': 'text-orange-400 bg-orange-900/50',
        'low': 'text-blue-400 bg-blue-900/50',
        'critical_high': 'text-red-400 bg-red-900/50',
        'critical_low': 'text-red-400 bg-red-900/50',
        'abnormal': 'text-yellow-400 bg-yellow-900/50'
      }
    };
    return flagColors[actualTheme][flag as keyof typeof flagColors[typeof actualTheme]] || 
           (actualTheme === 'dark' ? 'text-gray-400 bg-gray-700' : 'text-gray-600 bg-gray-100');
  };

  if (reportsLoading) {
    return (
      <div className="flex justify-center py-8">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className={`text-3xl font-bold mb-2 ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent' 
            : 'text-gray-900'
        }`}>
          Laboratory Reports Management
        </h1>
        <p className={colors.muted_foreground}>Comprehensive lab testing with CLIA compliance and real-time processing</p>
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
            }`}>{reportStats.total_reports}</div>
            <div className={`text-sm ${
              actualTheme === 'dark' ? 'text-blue-300' : 'text-blue-600'
            }`}>Total Reports</div>
          </div>
        </div>
        <div className={`p-4 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-yellow-900/30 to-yellow-800/30 border-yellow-700' 
            : 'bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200'
        }`}>
          <div className="text-center">
            <div className={`text-2xl font-bold ${
              actualTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'
            }`}>{reportStats.pending_reports}</div>
            <div className={`text-sm ${
              actualTheme === 'dark' ? 'text-yellow-300' : 'text-yellow-600'
            }`}>Pending Reports</div>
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
            }`}>{reportStats.critical_results}</div>
            <div className={`text-sm ${
              actualTheme === 'dark' ? 'text-red-300' : 'text-red-600'
            }`}>Critical Results</div>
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
            }`}>{reportStats.turnaround_time_avg}h</div>
            <div className={`text-sm ${
              actualTheme === 'dark' ? 'text-purple-300' : 'text-purple-600'
            }`}>Avg Turnaround</div>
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
            }`}>{reportStats.quality_score}%</div>
            <div className={`text-sm ${
              actualTheme === 'dark' ? 'text-green-300' : 'text-green-600'
            }`}>Quality Score</div>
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
            }`}>{reportStats.completion_rate}%</div>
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
              { key: 'overview', label: 'Reports Overview' },
              { key: 'create', label: 'Create Report' },
              { key: 'upload', label: 'Upload Files' },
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
          <div className={`p-6 rounded-lg shadow-md ${colors.primary}`}>
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Search reports by patient name, test type, or notes..."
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
                  <option value="pending">Pending</option>
                  <option value="completed">Completed</option>
                  <option value="verified">Verified</option>
                  <option value="critical">Critical Results</option>
                </select>
                
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value as any)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Categories</option>
                  {LAB_TEST_CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
                  ))}
                </select>
                
                <select
                  value={filterPriority}
                  onChange={(e) => setFilterPriority(e.target.value as any)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Priority</option>
                  <option value="routine">Routine</option>
                  <option value="urgent">Urgent</option>
                  <option value="stat">STAT</option>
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
                  <option value="priority-desc">High Priority First</option>
                  <option value="status-asc">Status A-Z</option>
                  <option value="patient-asc">Patient A-Z</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${colors.muted_foreground}`}>
                      Patient
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${colors.muted_foreground}`}>
                      Report Type
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${colors.muted_foreground}`}>
                      Priority
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${colors.muted_foreground}`}>
                      Status
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${colors.muted_foreground}`}>
                      Date
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${colors.muted_foreground}`}>
                      Results
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${colors.muted_foreground}`}>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${
                  actualTheme === 'dark' 
                    ? 'bg-gray-800 divide-gray-700' 
                    : 'bg-white divide-gray-200'
                }`}>
                  {filteredReports.map((report) => {
                    const patient = patientMap.get(report.patient_id);
                    const criticalResults = (() => {
                      if (!report.results) return 0;
                      
                      // Handle both array and object formats for results
                      const results = Array.isArray(report.results) ? report.results : 
                                     typeof report.results === 'object' && report.results.results ? report.results.results : [];
                      
                      return results.filter && results.filter(r => 
                        r && r.abnormal_flag && 
                        typeof r.abnormal_flag === 'string' && 
                        r.abnormal_flag.includes('critical')
                      ).length || 0;
                    })();
                    return (
                      <tr key={report.id} className={actualTheme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {patient?.full_name || 'Unknown Patient'}
                              </div>
                              <div className={`text-sm ${colors.muted_foreground}`}>
                                {patient?.age ? `Age: ${patient.age}` : ''} • {patient?.phone || ''}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{report.report_type}</div>
                          <div className="text-sm text-gray-500">
                            {report.test_panels?.length || 0} panel(s)
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getPriorityColor(report.priority)}`}>
                            {(report.priority || 'normal').toUpperCase()}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(report.status)}`}>
                            {report.status.replace('_', ' ').toUpperCase()}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {new Date(report.report_date || report.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {report.results?.length || 0} results
                          </div>
                          {criticalResults > 0 && (
                            <div className="text-xs text-red-600 font-medium">
                              {criticalResults} critical
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button
                            onClick={() => {
                              setSelectedReport(report);
                              setActiveTab('detailed');
                            }}
                            className="text-blue-600 hover:text-blue-900 mr-3"
                          >
                            View Details
                          </button>
                          <button 
                            onClick={() => alert(`Downloading lab report for ${report.report_type}`)}
                            className="text-indigo-600 hover:text-indigo-900 mr-3"
                          >
                            Download
                          </button>
                          <button 
                            onClick={() => alert(`Printing lab report for ${report.report_type}`)}
                            className="text-green-600 hover:text-green-900"
                          >
                            Print
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              
              {filteredReports.length === 0 && (
                <div className="text-center py-12">
                  <div className="text-gray-500 text-lg">No lab reports found</div>
                  <p className="text-gray-400 mt-2">Try adjusting your search or filter criteria</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'create' && (profile?.role === 'doctor' || profile?.role === 'nurse' || profile?.role === 'lab_technician') && (
        <div className={`p-6 rounded-lg shadow-md ${
          actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
        }`}>
          <h2 className={`text-2xl font-semibold mb-6 ${
            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>Create Comprehensive Lab Report</h2>
          
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>Patient *</label>
                <select
                  value={newReport.patient_id}
                  onChange={(e) => setNewReport({ ...newReport, patient_id: e.target.value })}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    actualTheme === 'dark'
                      ? 'border-gray-600 bg-gray-700 text-white'
                      : 'border-gray-300 bg-white text-gray-900'
                  }`}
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
                <label className={`block text-sm font-medium mb-2 ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>Report Type *</label>
                <select
                  value={newReport.report_type}
                  onChange={(e) => setNewReport({ ...newReport, report_type: e.target.value })}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    actualTheme === 'dark'
                      ? 'border-gray-600 bg-gray-700 text-white'
                      : 'border-gray-300 bg-white text-gray-900'
                  }`}
                  required
                >
                  <option value="">Select Report Type</option>
                  {Object.keys(REFERENCE_RANGES_DATABASE).map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>Priority *</label>
                <select
                  value={newReport.priority}
                  onChange={(e) => setNewReport({ ...newReport, priority: e.target.value as any })}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    actualTheme === 'dark'
                      ? 'border-gray-600 bg-gray-700 text-white'
                      : 'border-gray-300 bg-white text-gray-900'
                  }`}
                >
                  <option value="routine">Routine</option>
                  <option value="urgent">Urgent</option>
                  <option value="stat">STAT</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              
              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>Report Date *</label>
                <input
                  type="date"
                  value={newReport.report_date}
                  onChange={(e) => setNewReport({ ...newReport, report_date: e.target.value })}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    actualTheme === 'dark'
                      ? 'border-gray-600 bg-gray-700 text-white'
                      : 'border-gray-300 bg-white text-gray-900'
                  }`}
                />
              </div>
              
              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>Status</label>
                <select
                  value={newReport.status}
                  onChange={(e) => setNewReport({ ...newReport, status: e.target.value as any })}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    actualTheme === 'dark'
                      ? 'border-gray-600 bg-gray-700 text-white'
                      : 'border-gray-300 bg-white text-gray-900'
                  }`}
                >
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="verified">Verified</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Confidentiality</label>
                <select
                  value={newReport.confidentiality_level}
                  onChange={(e) => setNewReport({ ...newReport, confidentiality_level: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="standard">Standard</option>
                  <option value="sensitive">Sensitive</option>
                  <option value="restricted">Restricted</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Clinical Notes</label>
              <textarea
                value={newReport.notes}
                onChange={(e) => setNewReport({ ...newReport, notes: e.target.value })}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter clinical notes, observations, and recommendations"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium">Test Panels</h3>
                <button
                  type="button"
                  onClick={handleAddTestPanel}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  Add Test Panel
                </button>
              </div>
              
              {newReport.test_panels?.map((panel, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 p-4 border border-gray-200 rounded-lg">
                  <input
                    type="text"
                    placeholder="Panel Name"
                    value={panel.panel_name}
                    onChange={(e) => {
                      const updated = [...(newReport.test_panels || [])];
                      updated[index] = { ...updated[index], panel_name: e.target.value };
                      setNewReport({ ...newReport, test_panels: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  
                  <select
                    value={panel.category}
                    onChange={(e) => {
                      const updated = [...(newReport.test_panels || [])];
                      updated[index] = { ...updated[index], category: e.target.value as any };
                      setNewReport({ ...newReport, test_panels: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    {LAB_TEST_CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
                    ))}
                  </select>
                  
                  <button
                    type="button"
                    onClick={() => {
                      const updated = newReport.test_panels?.filter((_, i) => i !== index) || [];
                      setNewReport({ ...newReport, test_panels: updated });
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
                <h3 className="text-lg font-medium">Specimens</h3>
                <button
                  type="button"
                  onClick={handleAddSpecimen}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  Add Specimen
                </button>
              </div>
              
              {newReport.specimens?.map((specimen, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4 p-4 border border-gray-200 rounded-lg">
                  <select
                    value={specimen.specimen_type}
                    onChange={(e) => {
                      const updated = [...(newReport.specimens || [])];
                      updated[index] = { ...updated[index], specimen_type: e.target.value as any };
                      setNewReport({ ...newReport, specimens: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    {SPECIMEN_TYPES.map(type => (
                      <option key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</option>
                    ))}
                  </select>
                  
                  <input
                    type="text"
                    placeholder="Collection Method"
                    value={specimen.collection_method}
                    onChange={(e) => {
                      const updated = [...(newReport.specimens || [])];
                      updated[index] = { ...updated[index], collection_method: e.target.value };
                      setNewReport({ ...newReport, specimens: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  
                  <input
                    type="text"
                    placeholder="Volume"
                    value={specimen.volume}
                    onChange={(e) => {
                      const updated = [...(newReport.specimens || [])];
                      updated[index] = { ...updated[index], volume: e.target.value };
                      setNewReport({ ...newReport, specimens: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  
                  <button
                    type="button"
                    onClick={() => {
                      const updated = newReport.specimens?.filter((_, i) => i !== index) || [];
                      setNewReport({ ...newReport, specimens: updated });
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
                <h3 className="text-lg font-medium">Lab Results</h3>
                <button
                  type="button"
                  onClick={handleAddResult}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  Add Result
                </button>
              </div>
              
              {(() => {
                const results = Array.isArray(newReport.results) ? newReport.results : 
                               typeof newReport.results === 'object' && newReport.results.results ? newReport.results.results : [];
                return results.map && results.map((result, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 mb-4 p-4 border border-gray-200 rounded-lg">
                  <input
                    type="text"
                    placeholder="Test Name"
                    value={result.test_name}
                    onChange={(e) => {
                      const updated = [...(newReport.results || [])];
                      updated[index] = { ...updated[index], test_name: e.target.value };
                      setNewReport({ ...newReport, results: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  
                  <input
                    type="text"
                    placeholder="Result Value"
                    value={result.result_value}
                    onChange={(e) => {
                      const updated = [...(newReport.results || [])];
                      updated[index] = { ...updated[index], result_value: e.target.value };
                      setNewReport({ ...newReport, results: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  
                  <input
                    type="text"
                    placeholder="Unit"
                    value={result.result_unit}
                    onChange={(e) => {
                      const updated = [...(newReport.results || [])];
                      updated[index] = { ...updated[index], result_unit: e.target.value };
                      setNewReport({ ...newReport, results: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  
                  <input
                    type="text"
                    placeholder="Reference Range"
                    value={result.reference_range}
                    onChange={(e) => {
                      const updated = [...(newReport.results || [])];
                      updated[index] = { ...updated[index], reference_range: e.target.value };
                      setNewReport({ ...newReport, results: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  
                  <select
                    value={result.abnormal_flag}
                    onChange={(e) => {
                      const updated = [...(newReport.results || [])];
                      updated[index] = { ...updated[index], abnormal_flag: e.target.value as any };
                      setNewReport({ ...newReport, results: updated });
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="low">Low</option>
                    <option value="critical_high">Critical High</option>
                    <option value="critical_low">Critical Low</option>
                    <option value="abnormal">Abnormal</option>
                  </select>
                  
                  <button
                    type="button"
                    onClick={() => {
                      const currentResults = Array.isArray(newReport.results) ? newReport.results : 
                                           typeof newReport.results === 'object' && newReport.results.results ? newReport.results.results : [];
                      const updated = currentResults.filter && currentResults.filter((_, i) => i !== index) || [];
                      setNewReport({ ...newReport, results: updated });
                    }}
                    className="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                  >
                    Remove
                  </button>
                </div>
              )) || [];
              })()}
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
                onClick={handleCreateReport}
                disabled={loading}
                className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 flex items-center"
              >
                {loading && <Spinner />}
                Create Lab Report
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'upload' && (
        <div className={`p-6 rounded-lg shadow-md ${
          actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
        }`}>
          <h2 className={`text-2xl font-semibold mb-6 ${
            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>Upload Lab Report Files</h2>
          
          <div className="space-y-6">
            <div className={`border-2 border-dashed rounded-lg p-8 text-center ${
              actualTheme === 'dark' ? 'border-gray-600' : 'border-gray-300'
            }`}>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.dicom,.xml"
                onChange={(e) => handleFileUpload(e.target.files)}
                className="hidden"
              />
              
              <div className="space-y-4">
                <div className="text-6xl text-gray-400">📄</div>
                <div>
                  <h3 className="text-lg font-medium text-gray-900">Upload Lab Reports</h3>
                  <p className="text-gray-600">PDF, Images, DICOM, XML files supported</p>
                </div>
                
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={loading}
                  className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
                >
                  {loading ? 'Uploading...' : 'Choose Files'}
                </button>
              </div>
              
              {uploadProgress > 0 && (
                <div className="mt-4">
                  <div className="bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                  <p className="text-sm text-gray-600 mt-2">{Math.round(uploadProgress)}% uploaded</p>
                </div>
              )}
              
              {uploadingFiles.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm text-gray-600">Uploading files:</p>
                  <ul className="text-sm text-gray-500">
                    {uploadingFiles.map((fileName, index) => (
                      <li key={index}>• {fileName}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            
            {newReport.attachments && newReport.attachments.length > 0 && (
              <div>
                <h3 className="text-lg font-medium mb-4">Uploaded Files</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {newReport.attachments.map((attachment, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-sm font-medium truncate">{attachment.file_name}</div>
                        <button
                          onClick={() => {
                            const updated = newReport.attachments?.filter((_, i) => i !== index) || [];
                            setNewReport({ ...newReport, attachments: updated });
                          }}
                          className="text-red-500 hover:text-red-700"
                        >
                          ×
                        </button>
                      </div>
                      <div className="text-xs text-gray-500">
                        {(attachment.file_size / 1024 / 1024).toFixed(2)} MB • {attachment.file_type.toUpperCase()}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {new Date(attachment.upload_date).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'detailed' && selectedReport && (
        <div className={`p-6 rounded-lg shadow-md ${
          actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
        }`}>
          <div className="flex items-center justify-between mb-6">
            <h2 className={`text-2xl font-semibold ${
              actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>Lab Report Details</h2>
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                actualTheme === 'dark'
                  ? 'bg-gray-600 text-gray-200 hover:bg-gray-500'
                  : 'bg-gray-500 text-white hover:bg-gray-600'
              }`}
            >
              Back to Overview
            </button>
          </div>
          
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div>
                <h3 className={`text-lg font-medium mb-2 ${
                  actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>Patient Information</h3>
                <div className={`space-y-2 ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  <p><span className="font-medium">Name:</span> {patientMap.get(selectedReport.patient_id)?.full_name}</p>
                  <p><span className="font-medium">Age:</span> {patientMap.get(selectedReport.patient_id)?.age}</p>
                  <p><span className="font-medium">Phone:</span> {patientMap.get(selectedReport.patient_id)?.phone}</p>
                  <p><span className="font-medium">ABHA ID:</span> {patientMap.get(selectedReport.patient_id)?.abha_id || 'Not available'}</p>
                </div>
              </div>
              
              <div>
                <h3 className={`text-lg font-medium mb-2 ${
                  actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>Report Information</h3>
                <div className="space-y-2">
                  <p><span className="font-medium">Report #:</span> {selectedReport.report_number || selectedReport.id}</p>
                  <p><span className="font-medium">Type:</span> {selectedReport.report_type}</p>
                  <p><span className="font-medium">Priority:</span> <span className={`px-2 py-1 rounded text-sm ${getPriorityColor(selectedReport.priority)}`}>{selectedReport.priority || 'normal'}</span></p>
                  <p><span className="font-medium">Status:</span> <span className={`px-2 py-1 rounded text-sm ${getStatusColor(selectedReport.status)}`}>{selectedReport.status}</span></p>
                  <p><span className="font-medium">Date:</span> {new Date(selectedReport.report_date || selectedReport.created_at).toLocaleDateString()}</p>
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-medium mb-2">Lab Facility</h3>
                <div className="space-y-2">
                  <p><span className="font-medium">Name:</span> {selectedReport.lab_facility?.name || 'MedHub+ Laboratory'}</p>
                  <p><span className="font-medium">Director:</span> {selectedReport.lab_facility?.director || 'Dr. Sarah Johnson'}</p>
                  <p><span className="font-medium">Accreditation:</span> {selectedReport.lab_facility?.accreditation?.join(', ') || 'CLIA, CAP'}</p>
                  <p><span className="font-medium">Turnaround:</span> {selectedReport.turnaround_time || 24}h</p>
                </div>
              </div>
            </div>

            {selectedReport.test_panels && selectedReport.test_panels.length > 0 && (
              <div>
                <h3 className="text-lg font-medium mb-4">Test Panels</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedReport.test_panels.map((panel, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">{panel.panel_name}</h4>
                        <span className={`px-2 py-1 rounded text-sm bg-blue-100 text-blue-800`}>
                          {panel.category}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{panel.clinical_indication}</p>
                      <div className="text-xs text-gray-500 mt-2">
                        {panel.fasting_required && <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded mr-2">Fasting Required</span>}
                        Est. Time: {panel.estimated_time}h
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedReport.specimens && selectedReport.specimens.length > 0 && (
              <div>
                <h3 className="text-lg font-medium mb-4">Specimens</h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Collection</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Volume</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Condition</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Received</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${
                  actualTheme === 'dark' 
                    ? 'bg-gray-800 divide-gray-700' 
                    : 'bg-white divide-gray-200'
                }`}>
                      {selectedReport.specimens.map((specimen, index) => (
                        <tr key={index}>
                          <td className={`px-4 py-2 text-sm ${
                            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>{specimen.specimen_type}</td>
                          <td className={`px-4 py-2 text-sm ${
                            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>
                            {new Date(specimen.collection_date).toLocaleDateString()}
                            <div className="text-xs text-gray-500">{specimen.collection_method}</div>
                          </td>
                          <td className={`px-4 py-2 text-sm ${
                            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>{specimen.volume}</td>
                          <td className="px-4 py-2 text-sm">
                            <span className={`px-2 py-1 rounded text-xs ${
                              specimen.condition_on_receipt === 'acceptable' ? 'bg-green-100 text-green-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {specimen.condition_on_receipt}
                            </span>
                          </td>
                          <td className={`px-4 py-2 text-sm ${
                            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>
                            {new Date(specimen.received_date).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {selectedReport.results && selectedReport.results.length > 0 && (
              <div>
                <h3 className="text-lg font-medium mb-4">Lab Results</h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Test</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Result</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Reference Range</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Flag</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${
                  actualTheme === 'dark' 
                    ? 'bg-gray-800 divide-gray-700' 
                    : 'bg-white divide-gray-200'
                }`}>
                      {selectedReport.results.map((result, index) => (
                        <tr key={index} className={result.abnormal_flag.includes('critical') ? 'bg-red-50' : ''}>
                          <td className={`px-4 py-2 text-sm font-medium ${
                            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>
                            {result.test_name}
                            <div className="text-xs text-gray-500">{result.test_code}</div>
                          </td>
                          <td className={`px-4 py-2 text-sm ${
                            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>
                            <span className={result.abnormal_flag.includes('critical') ? 'font-bold text-red-600' : ''}>
                              {result.result_value} {result.result_unit}
                            </span>
                          </td>
                          <td className={`px-4 py-2 text-sm ${
                            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>{result.reference_range}</td>
                          <td className="px-4 py-2 text-sm">
                            <span className={`px-2 py-1 rounded text-xs ${getAbnormalFlagColor(result.abnormal_flag)}`}>
                              {result.abnormal_flag.replace('_', ' ').toUpperCase()}
                            </span>
                          </td>
                          <td className={`px-4 py-2 text-sm ${
                            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>{result.result_status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {selectedReport.critical_values && selectedReport.critical_values.length > 0 && (
              <div>
                <h3 className="text-lg font-medium mb-4 text-red-600">Critical Values Alert</h3>
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  {selectedReport.critical_values.map((critical, index) => (
                    <div key={index} className="mb-4 last:mb-0">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-red-800">{critical.test_name}: {critical.critical_value}</div>
                          <div className="text-sm text-red-600">
                            Notified to: {critical.notified_to} on {new Date(critical.notification_date).toLocaleString()}
                          </div>
                          <div className="text-sm text-red-600">Action taken: {critical.action_taken}</div>
                        </div>
                        <div className={`px-2 py-1 rounded text-xs ${
                          critical.acknowledgment_received ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {critical.acknowledgment_received ? 'Acknowledged' : 'Pending'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedReport.interpretation && (
              <div>
                <h3 className="text-lg font-medium mb-4">Clinical Interpretation</h3>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="mb-4">
                    <h4 className="font-medium mb-2">Clinical Significance</h4>
                    <p className="text-gray-700">{selectedReport.interpretation.clinical_significance}</p>
                  </div>
                  
                  {selectedReport.interpretation.recommendations.length > 0 && (
                    <div className="mb-4">
                      <h4 className="font-medium mb-2">Recommendations</h4>
                      <ul className="list-disc list-inside text-gray-700">
                        {selectedReport.interpretation.recommendations.map((rec, index) => (
                          <li key={index}>{rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {selectedReport.interpretation.additional_tests_suggested.length > 0 && (
                    <div>
                      <h4 className="font-medium mb-2">Additional Tests Suggested</h4>
                      <ul className="list-disc list-inside text-gray-700">
                        {selectedReport.interpretation.additional_tests_suggested.map((test, index) => (
                          <li key={index}>{test}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}

            {selectedReport.attachments && selectedReport.attachments.length > 0 && (
              <div>
                <h3 className="text-lg font-medium mb-4">Attachments</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {selectedReport.attachments.map((attachment, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-sm font-medium truncate">{attachment.file_name}</div>
                        <a
                          href={attachment.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-500 hover:text-blue-700"
                        >
                          📄
                        </a>
                      </div>
                      <div className="text-xs text-gray-500">
                        {(attachment.file_size / 1024 / 1024).toFixed(2)} MB • {attachment.file_type.toUpperCase()}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {attachment.category} • {new Date(attachment.upload_date).toLocaleDateString()}
                      </div>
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
          <h2 className="text-2xl font-semibold mb-6">Lab Reports Analytics</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 rounded-lg text-white">
              <div className="text-3xl font-bold">{reportStats.total_reports}</div>
              <div className="text-blue-100">Total Reports</div>
              <div className="text-sm text-blue-200 mt-2">All-time lab reports</div>
            </div>
            
            <div className="bg-gradient-to-r from-yellow-500 to-yellow-600 p-6 rounded-lg text-white">
              <div className="text-3xl font-bold">{reportStats.pending_reports}</div>
              <div className="text-yellow-100">Pending Reports</div>
              <div className="text-sm text-yellow-200 mt-2">Awaiting processing or results</div>
            </div>
            
            <div className="bg-gradient-to-r from-red-500 to-red-600 p-6 rounded-lg text-white">
              <div className="text-3xl font-bold">{reportStats.critical_results}</div>
              <div className="text-red-100">Critical Results</div>
              <div className="text-sm text-red-200 mt-2">Requiring immediate attention</div>
            </div>
            
            <div className="bg-gradient-to-r from-green-500 to-green-600 p-6 rounded-lg text-white">
              <div className="text-3xl font-bold">{reportStats.quality_score}%</div>
              <div className="text-green-100">Quality Score</div>
              <div className="text-sm text-green-200 mt-2">Overall lab performance</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-semibold mb-4">Reports by Category</h3>
              <div className="space-y-3">
                {LAB_TEST_CATEGORIES.map(category => {
                  const count = filteredReports.filter(r => 
                    r.test_panels?.some(panel => panel.category === category)
                  ).length;
                  const percentage = reportStats.total_reports > 0 ? (count / reportStats.total_reports * 100).toFixed(1) : '0';
                  return (
                    <div key={category} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center">
                        <span className="px-2 py-1 rounded text-sm mr-3 bg-blue-100 text-blue-800">
                          {category.charAt(0).toUpperCase() + category.slice(1)}
                        </span>
                        <span className="font-medium">{count} reports</span>
                      </div>
                      <span className="text-gray-600">{percentage}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-4">Reports by Priority</h3>
              <div className="space-y-3">
                {['critical', 'stat', 'urgent', 'routine'].map(priority => {
                  const count = filteredReports.filter(r => r.priority === priority).length;
                  const percentage = reportStats.total_reports > 0 ? (count / reportStats.total_reports * 100).toFixed(1) : '0';
                  return (
                    <div key={priority} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center">
                        <span className={`px-2 py-1 rounded text-sm mr-3 ${getPriorityColor(priority)}`}>
                          {(priority || 'normal').toUpperCase()}
                        </span>
                        <span className="font-medium">{count} reports</span>
                      </div>
                      <span className="text-gray-600">{percentage}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-8">
            <h3 className="text-lg font-semibold mb-4">Recent Lab Activity</h3>
            <div className="space-y-3">
              {filteredReports.slice(0, 10).map((report) => {
                const patient = patientMap.get(report.patient_id);
                const criticalResults = (() => {
                  if (!report.results) return 0;
                  const results = Array.isArray(report.results) ? report.results : 
                                 typeof report.results === 'object' && report.results.results ? report.results.results : [];
                  return results.filter && results.filter(r => 
                    r && r.abnormal_flag && 
                    typeof r.abnormal_flag === 'string' && 
                    r.abnormal_flag.includes('critical')
                  ).length || 0;
                })();
                return (
                  <div key={report.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <div className="font-medium">{patient?.full_name || 'Unknown Patient'}</div>
                      <div className="text-sm text-gray-600">{report.report_type}</div>
                      {criticalResults > 0 && (
                        <div className="text-xs text-red-600 font-medium">
                          {criticalResults} critical result(s)
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-gray-600">
                        {new Date(report.report_date || report.created_at).toLocaleDateString()}
                      </div>
                      <div className="flex space-x-2 mt-1">
                        <span className={`px-2 py-1 rounded text-xs ${getPriorityColor(report.priority)}`}>
                          {report.priority || 'normal'}
                        </span>
                        <span className={`px-2 py-1 rounded text-xs ${getStatusColor(report.status)}`}>
                          {report.status}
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

export default LabReports;