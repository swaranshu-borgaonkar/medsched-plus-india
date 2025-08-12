import React, { useState, useEffect, useCallback } from 'react';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import type { Prescription, Medication } from '../../../types/database';
import { InlineSpinner } from '../../common/Spinner';
import { Button } from '../../ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import NotificationService from '../../../services/notificationService';
import PrescriptionReminderService from '../../../services/prescriptionReminderService';
import {
  Pill,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle,
  Clock,
  Search,
  Filter,
  Eye,
  X,
  FileText,
  Download,
  Send,
  Shield,
  Activity,
  Heart,
  Brain,
  Stethoscope,
  UserCheck,
  Calendar,
  Edit,
  Save,
  RefreshCw,
  Info,
  XCircle,
  AlertCircle
} from 'lucide-react';

// Comprehensive medication database with drug interactions
interface MedicationDB {
  id: string;
  name: string;
  generic_name: string;
  brand_names: string[];
  category: string;
  therapeutic_class: string;
  dosage_forms: string[];
  standard_dosages: string[];
  frequencies: string[];
  durations: string[];
  contraindications: string[];
  side_effects: string[];
  drug_interactions: string[];
  pregnancy_category: 'A' | 'B' | 'C' | 'D' | 'X';
  controlled_substance: boolean;
  requires_monitoring: boolean;
  max_daily_dose?: string;
  warnings: string[];
}

interface EnhancedMedication extends Medication {
  medication_db_id?: string;
  route_of_administration: string;
  prescribed_for: string;
  refills_allowed: number;
  refills_used: number;
  pharmacy_notes?: string;
  start_date: string;
  end_date?: string;
  is_prn: boolean; // PRN (Pro Re Nata) - as needed
  max_daily_frequency?: number;
}

interface PrescriptionStats {
  total_prescriptions: number;
  pending_prescriptions: number;
  dispensed_prescriptions: number;
  completed_prescriptions: number;
  drug_interactions_detected: number;
  high_risk_prescriptions: number;
}

interface DrugInteraction {
  severity: 'minor' | 'moderate' | 'severe';
  description: string;
  management: string;
}

/**
 * Complete Prescription Management System
 * Production-ready with drug interactions, safety checks, and healthcare compliance
 */
const PrescriptionManagement: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const [activeTab, setActiveTab] = useState('overview');
  const [showCreatePrescription, setShowCreatePrescription] = useState(false);
  const [selectedPrescription, setSelectedPrescription] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [medicationSearch, setMedicationSearch] = useState('');
  const [drugInteractions, setDrugInteractions] = useState<DrugInteraction[]>([]);
  const [showInteractionWarning, setShowInteractionWarning] = useState(false);
  
  const [stats, setStats] = useState<PrescriptionStats>({
    total_prescriptions: 0,
    pending_prescriptions: 0,
    dispensed_prescriptions: 0,
    completed_prescriptions: 0,
    drug_interactions_detected: 0,
    high_risk_prescriptions: 0
  });

  const [newPrescription, setNewPrescription] = useState({
    patient_id: '',
    appointment_id: '',
    diagnosis: '',
    clinical_notes: '',
    pharmacy_id: '',
    prescriber_notes: '',
    follow_up_required: false,
    follow_up_date: '',
    medications: [] as EnhancedMedication[]
  });

  const [currentMedication, setCurrentMedication] = useState<EnhancedMedication>({
    name: '',
    generic_name: '',
    dosage: '',
    frequency: '',
    duration: '',
    instructions: '',
    route_of_administration: 'oral',
    prescribed_for: '',
    refills_allowed: 0,
    refills_used: 0,
    start_date: new Date().toISOString().split('T')[0],
    is_prn: false,
    drug_interactions: []
  });

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Sample comprehensive medication database
  const medicationDatabase: MedicationDB[] = [
    {
      id: 'med_001',
      name: 'Amoxicillin',
      generic_name: 'Amoxicillin',
      brand_names: ['Amoxil', 'Polymox', 'Trimox'],
      category: 'Antibiotic',
      therapeutic_class: 'Penicillin',
      dosage_forms: ['Capsule', 'Tablet', 'Suspension'],
      standard_dosages: ['250mg', '500mg', '875mg'],
      frequencies: ['Every 8 hours', 'Every 12 hours', 'Three times daily'],
      durations: ['7 days', '10 days', '14 days'],
      contraindications: ['Penicillin allergy', 'Severe kidney disease'],
      side_effects: ['Nausea', 'Diarrhea', 'Rash', 'Vomiting'],
      drug_interactions: ['Warfarin', 'Methotrexate', 'Oral contraceptives'],
      pregnancy_category: 'B',
      controlled_substance: false,
      requires_monitoring: false,
      warnings: ['May cause allergic reactions', 'Complete full course']
    },
    {
      id: 'med_002',
      name: 'Metformin',
      generic_name: 'Metformin Hydrochloride',
      brand_names: ['Glucophage', 'Fortamet', 'Glumetza'],
      category: 'Antidiabetic',
      therapeutic_class: 'Biguanide',
      dosage_forms: ['Tablet', 'Extended Release'],
      standard_dosages: ['500mg', '850mg', '1000mg'],
      frequencies: ['Once daily', 'Twice daily', 'With meals'],
      durations: ['Long-term', 'Chronic therapy'],
      contraindications: ['Severe kidney disease', 'Metabolic acidosis', 'Heart failure'],
      side_effects: ['Nausea', 'Diarrhea', 'Metallic taste', 'Lactic acidosis (rare)'],
      drug_interactions: ['Contrast dye', 'Alcohol', 'Carbonic anhydrase inhibitors'],
      pregnancy_category: 'B',
      controlled_substance: false,
      requires_monitoring: true,
      max_daily_dose: '2000mg',
      warnings: ['Monitor kidney function', 'Risk of lactic acidosis', 'Hold before surgery']
    },
    {
      id: 'med_003',
      name: 'Lisinopril',
      generic_name: 'Lisinopril',
      brand_names: ['Prinivil', 'Zestril'],
      category: 'Antihypertensive',
      therapeutic_class: 'ACE Inhibitor',
      dosage_forms: ['Tablet'],
      standard_dosages: ['2.5mg', '5mg', '10mg', '20mg', '40mg'],
      frequencies: ['Once daily', 'Twice daily'],
      durations: ['Long-term', 'Chronic therapy'],
      contraindications: ['Pregnancy', 'Angioedema history', 'Bilateral renal artery stenosis'],
      side_effects: ['Dry cough', 'Hyperkalemia', 'Angioedema', 'Hypotension'],
      drug_interactions: ['Potassium supplements', 'NSAIDs', 'Lithium'],
      pregnancy_category: 'D',
      controlled_substance: false,
      requires_monitoring: true,
      warnings: ['Monitor blood pressure', 'Check kidney function', 'Avoid in pregnancy']
    },
    {
      id: 'med_004',
      name: 'Atorvastatin',
      generic_name: 'Atorvastatin Calcium',
      brand_names: ['Lipitor'],
      category: 'Lipid-lowering',
      therapeutic_class: 'HMG-CoA Reductase Inhibitor',
      dosage_forms: ['Tablet'],
      standard_dosages: ['10mg', '20mg', '40mg', '80mg'],
      frequencies: ['Once daily in evening'],
      durations: ['Long-term', 'Chronic therapy'],
      contraindications: ['Active liver disease', 'Pregnancy', 'Breastfeeding'],
      side_effects: ['Muscle pain', 'Liver enzyme elevation', 'Headache'],
      drug_interactions: ['Warfarin', 'Digoxin', 'Cyclosporine', 'Grapefruit juice'],
      pregnancy_category: 'X',
      controlled_substance: false,
      requires_monitoring: true,
      warnings: ['Monitor liver function', 'Watch for muscle symptoms', 'Avoid grapefruit']
    },
    {
      id: 'med_005',
      name: 'Omeprazole',
      generic_name: 'Omeprazole',
      brand_names: ['Prilosec', 'Losec'],
      category: 'Gastrointestinal',
      therapeutic_class: 'Proton Pump Inhibitor',
      dosage_forms: ['Capsule', 'Tablet'],
      standard_dosages: ['10mg', '20mg', '40mg'],
      frequencies: ['Once daily before breakfast', 'Twice daily'],
      durations: ['2-4 weeks', '8 weeks', 'Long-term'],
      contraindications: ['Hypersensitivity to PPIs'],
      side_effects: ['Headache', 'Nausea', 'Diarrhea', 'Abdominal pain'],
      drug_interactions: ['Clopidogrel', 'Warfarin', 'Digoxin', 'Iron supplements'],
      pregnancy_category: 'C',
      controlled_substance: false,
      requires_monitoring: false,
      warnings: ['Long-term use may increase fracture risk', 'May mask gastric cancer symptoms']
    }
  ];

  // Real-time data fetching
  const { data: prescriptions = [], loading, refetch } = useRealTimeData<any[]>('prescriptions');
  const { data: patients = [] } = useRealTimeData<any[]>('patients');
  const { data: appointments = [] } = useRealTimeData<any[]>('appointments');

  // Calculate statistics
  useEffect(() => {
    if (prescriptions.length > 0) {
      const newStats: PrescriptionStats = {
        total_prescriptions: prescriptions.length,
        pending_prescriptions: prescriptions.filter(p => p.status === 'pending').length,
        dispensed_prescriptions: prescriptions.filter(p => p.status === 'dispensed').length,
        completed_prescriptions: prescriptions.filter(p => p.status === 'completed').length,
        drug_interactions_detected: prescriptions.filter(p => p.has_interactions).length,
        high_risk_prescriptions: prescriptions.filter(p => p.risk_level === 'high').length
      };
      setStats(newStats);
    }
  }, [prescriptions]);

  // Drug interaction checker
  const checkDrugInteractions = useCallback((medications: EnhancedMedication[]) => {
    const interactions: DrugInteraction[] = [];
    
    for (let i = 0; i < medications.length; i++) {
      for (let j = i + 1; j < medications.length; j++) {
        const med1 = medications[i];
        const med2 = medications[j];
        
        // Find medications in database
        const med1DB = medicationDatabase.find(m => 
          m.name.toLowerCase() === med1.name.toLowerCase() ||
          m.generic_name.toLowerCase() === med1.name.toLowerCase()
        );
        
        const med2DB = medicationDatabase.find(m => 
          m.name.toLowerCase() === med2.name.toLowerCase() ||
          m.generic_name.toLowerCase() === med2.name.toLowerCase()
        );
        
        if (med1DB && med2DB) {
          // Check for interactions
          const hasInteraction = med1DB.drug_interactions.some(interaction => 
            interaction.toLowerCase().includes(med2.name.toLowerCase()) ||
            interaction.toLowerCase().includes(med2.generic_name?.toLowerCase() || '')
          );
          
          if (hasInteraction) {
            interactions.push({
              severity: 'moderate',
              description: `Potential interaction between ${med1.name} and ${med2.name}`,
              management: 'Monitor patient closely. Consider alternative medications if necessary.'
            });
          }
        }
      }
    }
    
    setDrugInteractions(interactions);
    setShowInteractionWarning(interactions.length > 0);
    return interactions;
  }, [medicationDatabase]);

  // Add medication to prescription
  const addMedication = () => {
    if (!currentMedication.name || !currentMedication.dosage || !currentMedication.frequency) {
      setError('Please fill in all required medication fields');
      return;
    }

    // Find medication in database for validation
    const medicationInfo = medicationDatabase.find(m => 
      m.name.toLowerCase() === currentMedication.name.toLowerCase() ||
      m.generic_name.toLowerCase() === currentMedication.name.toLowerCase()
    );

    if (medicationInfo) {
      // Validate dosage
      if (!medicationInfo.standard_dosages.includes(currentMedication.dosage)) {
        setError(`Warning: ${currentMedication.dosage} is not a standard dosage for ${currentMedication.name}. Standard dosages: ${medicationInfo.standard_dosages.join(', ')}`);
      }

      // Add database information
      currentMedication.generic_name = medicationInfo.generic_name;
      currentMedication.drug_interactions = medicationInfo.drug_interactions;
    }

    const updatedMedications = [...newPrescription.medications, { ...currentMedication }];
    setNewPrescription({ ...newPrescription, medications: updatedMedications });
    
    // Check for drug interactions
    checkDrugInteractions(updatedMedications);
    
    // Reset current medication form
    setCurrentMedication({
      name: '',
      generic_name: '',
      dosage: '',
      frequency: '',
      duration: '',
      instructions: '',
      route_of_administration: 'oral',
      prescribed_for: '',
      refills_allowed: 0,
      refills_used: 0,
      start_date: new Date().toISOString().split('T')[0],
      is_prn: false,
      drug_interactions: []
    });
    
    setError(null);
  };

  // Remove medication from prescription
  const removeMedication = (index: number) => {
    const updatedMedications = newPrescription.medications.filter((_, i) => i !== index);
    setNewPrescription({ ...newPrescription, medications: updatedMedications });
    checkDrugInteractions(updatedMedications);
  };

  // Create prescription with comprehensive validation
  const handleCreatePrescription = async () => {
    try {
      setError(null);
      
      // Comprehensive validation
      if (!newPrescription.patient_id || !newPrescription.diagnosis || newPrescription.medications.length === 0) {
        throw new Error('Patient, diagnosis, and at least one medication are required');
      }

      // Validate patient exists
      const patient = patients.find(p => p.user_id === newPrescription.patient_id);
      if (!patient) {
        throw new Error('Selected patient not found');
      }

      // Check for high-risk combinations
      const hasHighRiskMeds = newPrescription.medications.some(med => {
        const medInfo = medicationDatabase.find(m => 
          m.name.toLowerCase() === med.name.toLowerCase()
        );
        return medInfo?.controlled_substance || medInfo?.pregnancy_category === 'X';
      });

      const prescriptionData = {
        patient_id: newPrescription.patient_id,
        doctor_id: profile?.user_id || 'system',
        appointment_id: newPrescription.appointment_id || null,
        diagnosis: newPrescription.diagnosis,
        clinical_notes: newPrescription.clinical_notes,
        prescriber_notes: newPrescription.prescriber_notes,
        pharmacy_id: newPrescription.pharmacy_id || null,
        medications: newPrescription.medications,
        status: 'pending',
        created_at: new Date().toISOString(),
        has_interactions: drugInteractions.length > 0,
        interaction_details: drugInteractions,
        risk_level: hasHighRiskMeds ? 'high' : drugInteractions.length > 0 ? 'moderate' : 'low',
        follow_up_required: newPrescription.follow_up_required,
        follow_up_date: newPrescription.follow_up_date || null,
        digital_signature: `${profile?.first_name} ${profile?.last_name}`,
        signature_timestamp: new Date().toISOString()
      };

      const { data: insertedPrescription, error } = await supabase
        .from('prescriptions')
        .insert([prescriptionData])
        .select('*')
        .single();

      if (error) throw error;

      // Send notification to patient about new prescription
      if (insertedPrescription && newPrescription.patient_id) {
        const medicationNames = selectedMedications.map(med => med.medication_name).join(', ');
        
        await NotificationService.sendPrescriptionNotification(
          'ISSUED',
          newPrescription.patient_id,
          {
            id: insertedPrescription.id,
            medication_name: medicationNames,
            doctor_name: `${profile?.first_name} ${profile?.last_name}`
          }
        );

        // Send drug interaction warning if there are high-risk interactions
        if (drugInteractions.length > 0) {
          const highRiskInteractions = drugInteractions.filter(interaction => 
            interaction.severity === 'major' || interaction.severity === 'contraindicated'
          );
          
          if (highRiskInteractions.length > 0) {
            await NotificationService.sendPrescriptionNotification(
              'DRUG_INTERACTION',
              newPrescription.patient_id,
              {
                id: insertedPrescription.id,
                medication1: highRiskInteractions[0].medication1,
                medication2: highRiskInteractions[0].medication2
              }
            );
          }
        }

        // Schedule refill reminders
        await PrescriptionReminderService.scheduleRefillReminder(insertedPrescription.id);
      }

      setSuccess('Prescription created successfully and sent for processing');
      setShowCreatePrescription(false);
      resetPrescriptionForm();
      refetch();
      
      setTimeout(() => setSuccess(null), 5000);
      
    } catch (err: any) {
      setError(err.message || 'Failed to create prescription');
      console.error('Prescription creation error:', err);
    }
  };

  const resetPrescriptionForm = () => {
    setNewPrescription({
      patient_id: '',
      appointment_id: '',
      diagnosis: '',
      clinical_notes: '',
      pharmacy_id: '',
      prescriber_notes: '',
      follow_up_required: false,
      follow_up_date: '',
      medications: []
    });
    setCurrentMedication({
      name: '',
      generic_name: '',
      dosage: '',
      frequency: '',
      duration: '',
      instructions: '',
      route_of_administration: 'oral',
      prescribed_for: '',
      refills_allowed: 0,
      refills_used: 0,
      start_date: new Date().toISOString().split('T')[0],
      is_prn: false,
      drug_interactions: []
    });
    setDrugInteractions([]);
    setShowInteractionWarning(false);
  };

  // Handle prescription status update
  const handleStatusUpdate = async (prescriptionId: string, newStatus: 'pending' | 'filled' | 'ready' | 'dispensed' | 'cancelled') => {
    try {
      await PrescriptionReminderService.updatePrescriptionStatus(prescriptionId, newStatus);
      setSuccess(`Prescription status updated to ${newStatus}`);
      refetch();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(`Failed to update prescription status: ${err.message}`);
      console.error('Status update error:', err);
      setTimeout(() => setError(null), 5000);
    }
  };

  // Get patient name
  const getPatientName = (patientId: string): string => {
    const patient = patients.find(p => p.user_id === patientId || p.id === patientId);
    return patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown Patient';
  };

  // Get status badge
  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { variant: 'warning' as const, icon: Clock, label: 'Pending' },
      dispensed: { variant: 'info' as const, icon: Pill, label: 'Dispensed' },
      completed: { variant: 'success' as const, icon: CheckCircle, label: 'Completed' },
      cancelled: { variant: 'error' as const, icon: XCircle, label: 'Cancelled' }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    return (
      <Badge variant={config.variant} icon={<config.icon className="w-3 h-3" />}>
        {config.label}
      </Badge>
    );
  };

  // Filter prescriptions
  const filteredPrescriptions = prescriptions.filter(prescription => {
    const matchesSearch = searchTerm === '' || 
      prescription.diagnosis.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getPatientName(prescription.patient_id).toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || prescription.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <InlineSpinner text="Loading prescriptions..." />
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
              <Pill className="w-8 h-8 mr-3 text-green-600" />
              <h1 className={`text-3xl font-bold ${
                actualTheme === 'dark' 
                  ? 'bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent' 
                  : 'text-gray-900'
              }`}>
                Prescription Management
              </h1>
            </div>
            <p className={`mt-2 ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
              Advanced prescription system with drug interaction checking and safety protocols
            </p>
          </div>
          {(profile?.role === 'doctor' || profile?.role === 'ayush_practitioner') && (
            <Button 
              onClick={() => setShowCreatePrescription(true)}
              className={actualTheme === 'dark' ? 'bg-green-600 hover:bg-green-700' : 'bg-green-600 hover:bg-green-700'}
            >
              <Plus className="w-4 h-4 mr-2" />
              New Prescription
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

      {/* Drug Interaction Warning */}
      {showInteractionWarning && (
        <div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded-xl">
          <div className="flex items-start">
            <AlertTriangle className="w-5 h-5 text-orange-600 mr-3 mt-0.5" />
            <div>
              <h3 className="text-orange-800 font-semibold">Drug Interactions Detected</h3>
              <div className="mt-2 space-y-2">
                {drugInteractions.map((interaction, index) => (
                  <div key={index} className="text-sm text-orange-700">
                    <span className="font-medium">{interaction.severity.toUpperCase()}:</span> {interaction.description}
                    <br />
                    <span className="italic">Management: {interaction.management}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Statistics Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-emerald-900/40 to-teal-900/40 border-emerald-600' 
            : 'bg-gradient-to-br from-emerald-50 to-teal-100 border-emerald-200'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${
                actualTheme === 'dark' ? 'text-emerald-200' : 'text-emerald-700'
              }`}>Total Prescriptions</p>
              <p className={`text-2xl font-bold ${
                actualTheme === 'dark' ? 'text-emerald-100' : 'text-emerald-900'
              }`}>
                {stats.total_prescriptions}
              </p>
            </div>
            <div className={`p-3 rounded-full ${
              actualTheme === 'dark' ? 'bg-emerald-900/50' : 'bg-emerald-100'
            }`}>
              <FileText className={`w-6 h-6 ${
                actualTheme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'
              }`} />
            </div>
          </div>
        </div>

        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-blue-900/40 to-cyan-900/40 border-blue-600' 
            : 'bg-gradient-to-br from-blue-50 to-cyan-100 border-blue-200'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${
                actualTheme === 'dark' ? 'text-blue-200' : 'text-blue-700'
              }`}>Pending</p>
              <p className={`text-2xl font-bold ${
                actualTheme === 'dark' ? 'text-blue-100' : 'text-blue-900'
              }`}>
                {stats.pending_prescriptions}
              </p>
            </div>
            <div className={`p-3 rounded-full ${
              actualTheme === 'dark' ? 'bg-blue-900/50' : 'bg-blue-100'
            }`}>
              <Clock className={`w-6 h-6 ${
                actualTheme === 'dark' ? 'text-blue-400' : 'text-blue-600'
              }`} />
            </div>
          </div>
        </div>

        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-orange-900/40 to-red-900/40 border-orange-600' 
            : 'bg-gradient-to-br from-orange-50 to-red-100 border-orange-200'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${
                actualTheme === 'dark' ? 'text-orange-200' : 'text-orange-700'
              }`}>High Risk</p>
              <p className={`text-2xl font-bold ${
                actualTheme === 'dark' ? 'text-orange-100' : 'text-orange-900'
              }`}>
                {stats.high_risk_prescriptions}
              </p>
            </div>
            <div className={`p-3 rounded-full ${
              actualTheme === 'dark' ? 'bg-orange-900/50' : 'bg-orange-100'
            }`}>
              <AlertTriangle className={`w-6 h-6 ${
                actualTheme === 'dark' ? 'text-orange-400' : 'text-orange-600'
              }`} />
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mb-6">
        <nav className="flex space-x-8">
          {[
            { id: 'overview', label: 'Overview', icon: Activity },
            { id: 'prescriptions', label: 'All Prescriptions', icon: FileText },
            { id: 'pending', label: 'Pending Review', icon: Clock },
            { id: 'medications', label: 'Medication Database', icon: Pill }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center px-3 py-2 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? 'border-green-500 text-green-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="w-4 h-4 mr-2" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content - Prescriptions List */}
      {activeTab === 'prescriptions' && (
        <Card>
          <CardHeader>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
              <CardTitle>All Prescriptions</CardTitle>
              <div className="flex flex-col md:flex-row gap-4">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="Search prescriptions..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
                
                {/* Status Filter */}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-2"
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="dispensed">Dispensed</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {filteredPrescriptions.length === 0 ? (
              <div className="text-center py-12">
                <Pill className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Prescriptions Found</h3>
                <p className="text-gray-600 mb-4">
                  {prescriptions.length === 0 ? 'No prescriptions have been created yet.' : 'No prescriptions match your current filters.'}
                </p>
                {(profile?.role === 'doctor' || profile?.role === 'ayush_practitioner') && (
                  <Button onClick={() => setShowCreatePrescription(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create First Prescription
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Patient</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Diagnosis</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Medications</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Risk Level</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredPrescriptions.map((prescription) => (
                      <tr key={prescription.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">{getPatientName(prescription.patient_id)}</div>
                          <div className="text-sm text-gray-500">{new Date(prescription.created_at).toLocaleDateString('en-IN')}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{prescription.diagnosis}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-900">
                            {prescription.medications?.slice(0, 2).map((med: any, index: number) => (
                              <div key={index} className="mb-1">
                                {med.name} - {med.dosage}
                              </div>
                            ))}
                            {prescription.medications?.length > 2 && (
                              <div className="text-xs text-gray-500">+{prescription.medications.length - 2} more</div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(prescription.status)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge variant={prescription.risk_level === 'high' ? 'error' : prescription.risk_level === 'moderate' ? 'warning' : 'default'}>
                            {prescription.risk_level || 'low'}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex space-x-2">
                            <Button size="sm" variant="outline" onClick={() => setSelectedPrescription(prescription)}>
                              <Eye className="w-3 h-3 mr-1" />
                              View
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => alert(`Printing prescription for ${getPatientName(prescription.patient_id)}`)}>
                              <Download className="w-3 h-3 mr-1" />
                              Print
                            </Button>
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
                <CardTitle>Recent Prescriptions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {prescriptions.slice(0, 5).map((prescription) => (
                    <div 
                      key={prescription.id} 
                      className={`flex items-center justify-between p-3 rounded-lg cursor-pointer hover:shadow-md transition-all ${
                        actualTheme === 'dark' 
                          ? 'bg-gray-700 hover:bg-gray-600' 
                          : 'bg-gray-50 hover:bg-gray-100'
                      }`}
                      onClick={() => setSelectedPrescription(prescription)}
                    >
                      <div>
                        <div className={`text-sm font-medium ${
                          actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>{getPatientName(prescription.patient_id)}</div>
                        <div className={`text-xs ${
                          actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                        }`}>{prescription.diagnosis}</div>
                      </div>
                      <div className="text-right">
                        <div className={`text-sm ${
                          actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                        }`}>{prescription.medications?.length || 0} medication(s)</div>
                        {getStatusBadge(prescription.status)}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Safety Metrics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className={`text-sm ${
                      actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>Drug Interactions Detected</span>
                    <span className="text-lg font-bold text-orange-600">{stats.drug_interactions_detected}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`text-sm ${
                      actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>High Risk Prescriptions</span>
                    <span className="text-lg font-bold text-red-600">{stats.high_risk_prescriptions}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`text-sm ${
                      actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>Completion Rate</span>
                    <span className="text-lg font-bold text-green-600">
                      {stats.total_prescriptions > 0 ? Math.round((stats.completed_prescriptions / stats.total_prescriptions) * 100) : 0}%
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Medication Database Tab */}
      {activeTab === 'medications' && (
        <Card>
          <CardHeader>
            <CardTitle>Medication Database</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search medications..."
                  value={medicationSearch}
                  onChange={(e) => setMedicationSearch(e.target.value)}
                  className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {medicationDatabase
                .filter(med => 
                  medicationSearch === '' || 
                  med.name.toLowerCase().includes(medicationSearch.toLowerCase()) ||
                  med.generic_name.toLowerCase().includes(medicationSearch.toLowerCase()) ||
                  med.category.toLowerCase().includes(medicationSearch.toLowerCase())
                )
                .map((medication) => (
                  <div key={medication.id} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-semibold text-gray-900">{medication.name}</h3>
                        <p className="text-sm text-gray-600">{medication.generic_name}</p>
                      </div>
                      <Badge variant="info">{medication.category}</Badge>
                    </div>
                    
                    <div className="space-y-2 text-xs text-gray-600">
                      <div><span className="font-medium">Class:</span> {medication.therapeutic_class}</div>
                      <div><span className="font-medium">Dosages:</span> {medication.standard_dosages.join(', ')}</div>
                      <div><span className="font-medium">Pregnancy:</span> Category {medication.pregnancy_category}</div>
                      {medication.drug_interactions.length > 0 && (
                        <div><span className="font-medium">Interactions:</span> {medication.drug_interactions.slice(0, 3).join(', ')}</div>
                      )}
                    </div>
                    
                    {medication.controlled_substance && (
                      <div className="mt-2">
                        <Badge variant="warning">Controlled Substance</Badge>
                      </div>
                    )}
                    
                    {medication.requires_monitoring && (
                      <div className="mt-2">
                        <Badge variant="info">Requires Monitoring</Badge>
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Create Prescription Modal */}
      {showCreatePrescription && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-6xl mx-4 max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>Create New Prescription</CardTitle>
                <Button variant="outline" size="sm" onClick={() => setShowCreatePrescription(false)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Patient and Basic Information */}
                <div>
                  <h3 className={`text-lg font-semibold mb-4 ${
                    actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>Patient Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={`block text-sm font-medium mb-1 ${
                        actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>Patient *</label>
                      <select
                        value={newPrescription.patient_id}
                        onChange={(e) => setNewPrescription({ ...newPrescription, patient_id: e.target.value })}
                        className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 ${
                          actualTheme === 'dark'
                            ? 'border-gray-600 bg-gray-700 text-white'
                            : 'border-gray-300 bg-white text-gray-900'
                        }`}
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
                      <label className={`block text-sm font-medium mb-1 ${
                        actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>Appointment (Optional)</label>
                      <select
                        value={newPrescription.appointment_id}
                        onChange={(e) => setNewPrescription({ ...newPrescription, appointment_id: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                      >
                        <option value="">No associated appointment</option>
                        {appointments.map((appointment) => (
                          <option key={appointment.id} value={appointment.id}>
                            {getPatientName(appointment.patient_id)} - {new Date(appointment.appointment_date).toLocaleDateString()}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-2">
                      <label className={`block text-sm font-medium mb-1 ${
                        actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>Primary Diagnosis *</label>
                      <input
                        type="text"
                        value={newPrescription.diagnosis}
                        onChange={(e) => setNewPrescription({ ...newPrescription, diagnosis: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                        placeholder="Enter primary diagnosis"
                        required
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className={`block text-sm font-medium mb-1 ${
                        actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>Clinical Notes</label>
                      <textarea
                        value={newPrescription.clinical_notes}
                        onChange={(e) => setNewPrescription({ ...newPrescription, clinical_notes: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                        rows={3}
                        placeholder="Clinical observations and notes"
                      />
                    </div>
                  </div>
                </div>

                {/* Add Medication Section */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Add Medication</h3>
                  <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-lg ${
                    actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                  }`}>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Medication Name *</label>
                      <input
                        type="text"
                        value={currentMedication.name}
                        onChange={(e) => setCurrentMedication({ ...currentMedication, name: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                        placeholder="Search medication..."
                        list="medications-list"
                      />
                      <datalist id="medications-list">
                        {medicationDatabase.map((med) => (
                          <option key={med.id} value={med.name}>
                            {med.generic_name} - {med.category}
                          </option>
                        ))}
                      </datalist>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Dosage *</label>
                      <input
                        type="text"
                        value={currentMedication.dosage}
                        onChange={(e) => setCurrentMedication({ ...currentMedication, dosage: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                        placeholder="e.g., 500mg"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Frequency *</label>
                      <select
                        value={currentMedication.frequency}
                        onChange={(e) => setCurrentMedication({ ...currentMedication, frequency: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                      >
                        <option value="">Select frequency</option>
                        <option value="Once daily">Once daily</option>
                        <option value="Twice daily">Twice daily</option>
                        <option value="Three times daily">Three times daily</option>
                        <option value="Four times daily">Four times daily</option>
                        <option value="Every 4 hours">Every 4 hours</option>
                        <option value="Every 6 hours">Every 6 hours</option>
                        <option value="Every 8 hours">Every 8 hours</option>
                        <option value="Every 12 hours">Every 12 hours</option>
                        <option value="As needed">As needed (PRN)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Duration</label>
                      <select
                        value={currentMedication.duration}
                        onChange={(e) => setCurrentMedication({ ...currentMedication, duration: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                      >
                        <option value="">Select duration</option>
                        <option value="3 days">3 days</option>
                        <option value="5 days">5 days</option>
                        <option value="7 days">7 days</option>
                        <option value="10 days">10 days</option>
                        <option value="14 days">14 days</option>
                        <option value="21 days">21 days</option>
                        <option value="30 days">30 days</option>
                        <option value="90 days">90 days</option>
                        <option value="Long-term">Long-term</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Route</label>
                      <select
                        value={currentMedication.route_of_administration}
                        onChange={(e) => setCurrentMedication({ ...currentMedication, route_of_administration: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                      >
                        <option value="oral">Oral</option>
                        <option value="topical">Topical</option>
                        <option value="injection">Injection</option>
                        <option value="inhalation">Inhalation</option>
                        <option value="sublingual">Sublingual</option>
                        <option value="rectal">Rectal</option>
                        <option value="ophthalmic">Ophthalmic</option>
                        <option value="otic">Otic</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Refills</label>
                      <input
                        type="number"
                        value={currentMedication.refills_allowed}
                        onChange={(e) => setCurrentMedication({ ...currentMedication, refills_allowed: parseInt(e.target.value) || 0 })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                        min="0"
                        max="6"
                      />
                    </div>

                    <div className="md:col-span-3">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Special Instructions</label>
                      <textarea
                        value={currentMedication.instructions}
                        onChange={(e) => setCurrentMedication({ ...currentMedication, instructions: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                        rows={2}
                        placeholder="Take with food, avoid alcohol, etc."
                      />
                    </div>

                    <div className="md:col-span-3 flex items-center space-x-4">
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={currentMedication.is_prn}
                          onChange={(e) => setCurrentMedication({ ...currentMedication, is_prn: e.target.checked })}
                          className="mr-2"
                        />
                        <span className="text-sm text-gray-700">PRN (As needed)</span>
                      </label>
                      
                      <Button onClick={addMedication} variant="outline">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Medication
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Added Medications List */}
                {newPrescription.medications.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Prescribed Medications ({newPrescription.medications.length})</h3>
                    <div className="space-y-3">
                      {newPrescription.medications.map((medication, index) => (
                        <div key={index} className="p-4 border border-gray-200 rounded-lg">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <div className="flex items-center space-x-2 mb-2">
                                <h4 className="font-semibold text-gray-900">{medication.name}</h4>
                                {medication.is_prn && <Badge variant="info">PRN</Badge>}
                              </div>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm text-gray-600">
                                <div><span className="font-medium">Dosage:</span> {medication.dosage}</div>
                                <div><span className="font-medium">Frequency:</span> {medication.frequency}</div>
                                <div><span className="font-medium">Duration:</span> {medication.duration}</div>
                                <div><span className="font-medium">Refills:</span> {medication.refills_allowed}</div>
                              </div>
                              {medication.instructions && (
                                <div className="mt-2 text-sm text-gray-600">
                                  <span className="font-medium">Instructions:</span> {medication.instructions}
                                </div>
                              )}
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => removeMedication(index)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Additional Information */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Additional Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Prescriber Notes</label>
                      <textarea
                        value={newPrescription.prescriber_notes}
                        onChange={(e) => setNewPrescription({ ...newPrescription, prescriber_notes: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                        rows={3}
                        placeholder="Internal notes for pharmacy or follow-up"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Follow-up Required</label>
                      <div className="space-y-2">
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={newPrescription.follow_up_required}
                            onChange={(e) => setNewPrescription({ ...newPrescription, follow_up_required: e.target.checked })}
                            className="mr-2"
                          />
                          <span className="text-sm text-gray-700">Schedule follow-up appointment</span>
                        </label>
                        {newPrescription.follow_up_required && (
                          <input
                            type="date"
                            value={newPrescription.follow_up_date}
                            onChange={(e) => setNewPrescription({ ...newPrescription, follow_up_date: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            min={new Date().toISOString().split('T')[0]}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-8">
                <Button variant="outline" onClick={() => setShowCreatePrescription(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleCreatePrescription} 
                  disabled={!newPrescription.patient_id || !newPrescription.diagnosis || newPrescription.medications.length === 0}
                  className="bg-green-600 hover:bg-green-700"
                >
                  Create Prescription
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Prescription Details Modal */}
      {selectedPrescription && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Prescription Details</CardTitle>
                  <p className={actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>{getPatientName(selectedPrescription.patient_id)}</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => setSelectedPrescription(null)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Prescription Summary */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-green-50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-green-600 text-sm font-medium">Status</p>
                        <div className="mt-1">{getStatusBadge(selectedPrescription.status)}</div>
                      </div>
                      <CheckCircle className="w-8 h-8 text-green-600" />
                    </div>
                  </div>
                  
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-blue-600 text-sm font-medium">Medications</p>
                        <p className="text-xl font-bold text-blue-900">{selectedPrescription.medications?.length || 0}</p>
                      </div>
                      <Pill className="w-8 h-8 text-blue-600" />
                    </div>
                  </div>
                  
                  <div className="p-4 bg-orange-50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-orange-600 text-sm font-medium">Risk Level</p>
                        <Badge variant={selectedPrescription.risk_level === 'high' ? 'error' : selectedPrescription.risk_level === 'moderate' ? 'warning' : 'default'}>
                          {selectedPrescription.risk_level || 'low'}
                        </Badge>
                      </div>
                      <AlertTriangle className="w-8 h-8 text-orange-600" />
                    </div>
                  </div>
                </div>

                {/* Detailed Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className={`text-lg font-semibold mb-3 ${
                      actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>Patient Information</h3>
                    <div className={`space-y-2 text-sm ${
                      actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      <div><span className="font-medium">Name:</span> {getPatientName(selectedPrescription.patient_id)}</div>
                      <div><span className="font-medium">Diagnosis:</span> {selectedPrescription.diagnosis}</div>
                      <div><span className="font-medium">Prescribed:</span> {new Date(selectedPrescription.created_at).toLocaleDateString('en-IN')}</div>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className={`text-lg font-semibold mb-3 ${
                      actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>Prescription Details</h3>
                    <div className={`space-y-2 text-sm ${
                      actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      <div><span className="font-medium">Doctor:</span> {selectedPrescription.digital_signature}</div>
                      <div><span className="font-medium">Follow-up Required:</span> {selectedPrescription.follow_up_required ? 'Yes' : 'No'}</div>
                      {selectedPrescription.follow_up_date && (
                        <div><span className="font-medium">Follow-up Date:</span> {new Date(selectedPrescription.follow_up_date).toLocaleDateString('en-IN')}</div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Medications List */}
                <div>
                  <h3 className={`text-lg font-semibold mb-3 ${
                    actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>Prescribed Medications</h3>
                  <div className="space-y-3">
                    {selectedPrescription.medications?.map((medication: any, index: number) => (
                      <div key={index} className={`p-4 border rounded-lg ${
                        actualTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'
                      }`}>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-2">
                              <h4 className={`font-semibold ${
                                actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                              }`}>{medication.name}</h4>
                              {medication.is_prn && <Badge variant="info">PRN</Badge>}
                            </div>
                            <div className={`grid grid-cols-2 md:grid-cols-4 gap-2 text-sm ${
                              actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                            }`}>
                              <div><span className="font-medium">Dosage:</span> {medication.dosage}</div>
                              <div><span className="font-medium">Frequency:</span> {medication.frequency}</div>
                              <div><span className="font-medium">Duration:</span> {medication.duration}</div>
                              <div><span className="font-medium">Route:</span> {medication.route_of_administration}</div>
                            </div>
                            {medication.instructions && (
                              <div className={`mt-2 text-sm ${
                                actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                              }`}>
                                <span className="font-medium">Instructions:</span> {medication.instructions}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Clinical Notes */}
                {selectedPrescription.clinical_notes && (
                  <div>
                    <h3 className={`text-lg font-semibold mb-3 ${
                      actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>Clinical Notes</h3>
                    <p className={`text-sm p-3 rounded-lg ${
                      actualTheme === 'dark' 
                        ? 'text-gray-300 bg-gray-700' 
                        : 'text-gray-700 bg-gray-50'
                    }`}>{selectedPrescription.clinical_notes}</p>
                  </div>
                )}

                {/* Drug Interactions */}
                {selectedPrescription.interaction_details && selectedPrescription.interaction_details.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3 text-orange-600">Drug Interactions</h3>
                    <div className="space-y-2">
                      {selectedPrescription.interaction_details.map((interaction: any, index: number) => (
                        <div key={index} className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                          <div className="text-sm">
                            <span className="font-medium text-orange-800">{interaction.severity.toUpperCase()}:</span>
                            <span className="text-orange-700 ml-2">{interaction.description}</span>
                          </div>
                          <div className="text-xs text-orange-600 mt-1">
                            <span className="font-medium">Management:</span> {interaction.management}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default PrescriptionManagement;