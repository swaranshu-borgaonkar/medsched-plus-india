import { APPOINTMENT_STATUS, PAYMENT_STATUS } from '../lib/constants';

// Base database table interface
export interface DatabaseTable {
  id: string;
  created_at: string;
  updated_at?: string;
}

// Appointment interface (from your useRealTimeData usage and Dashboard stats)
export interface Appointment extends DatabaseTable {
  patient_id: string;
  doctor_id: string;
  appointment_date: string;
  status: 'scheduled' | 'completed' | 'cancelled' | 'in_progress';
  notes?: string;
  appointment_type?: 'online' | 'offline';
  consultation_fee?: number;
}

// Patient interface (from your useRealTimeData usage and Dashboard stats)
export interface Patient extends DatabaseTable {
  user_id: string;
  first_name: string;
  last_name: string;
  date_of_birth?: string;
  phone: string;
  email?: string;
  address?: string;
  medical_history?: string;
  emergency_contact?: string;
  abha_id?: string; // ABHA integration from your docs
  insurance_details?: string;
}

// Doctor interface (from your PDF schema mentions)
export interface Doctor extends DatabaseTable {
  user_id: string;
  first_name?: string;
  last_name?: string;
  name?: string; // fallback field
  specialization?: string;
  license_number?: string;
  working_hours?: string;
  consultation_fee?: number;
  hospital_affiliation?: string;
  experience_years?: number;
  qualifications?: string;
  availability_status?: 'available' | 'busy' | 'offline';
}

// Payment interface (from your useRealTimeData usage and Dashboard revenue)
export interface Payment extends DatabaseTable {
  appointment_id: string;
  patient_id: string;
  doctor_id: string;
  amount: number;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  payment_method: string;
  payment_gateway?: 'razorpay' | 'upi' | 'cash';
  transaction_id?: string;
  payment_date?: string;
}

// Prescription interface (from your PDF schema)
export interface Prescription extends DatabaseTable {
  appointment_id: string;
  doctor_id: string;
  patient_id: string;
  medications: Medication[];
  diagnosis: string;
  instructions: string;
  digital_signature?: string;
  pharmacy_id?: string;
  status: 'pending' | 'dispensed' | 'completed';
}

// Medication interface (for prescriptions)
export interface Medication {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
  drug_interactions?: string[];
}

// Notification interface (from your PDF schema mentions)
export interface Notification extends DatabaseTable {
  user_id: string;
  title: string;
  message: string;
  type: 'appointment' | 'payment' | 'prescription' | 'system' | 'emergency';
  read_status: boolean;
  action_url?: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
}

// Hospital interface (from your hospital management module)
export interface Hospital extends DatabaseTable {
  name: string;
  address: any; // JSONB field
  contact_number: string;
  email?: string;
  registration_number: string;
  admin_user_id?: string;
  specialties: string[];
  facilities: string[];
  bed_capacity: number;
  is_active: boolean;
  
  // Computed/display properties for backward compatibility
  phone?: string;
  license_number?: string;
  status?: 'active' | 'inactive';
}

// Medical Representative interface (from your med reps module)
export interface MedicalRepresentative extends DatabaseTable {
  user_id: string;
  company_name: string;
  territory: string;
  products: string[];
  contact_doctors: string[];
  visit_schedule: any[];
  samples_inventory: any[];
}

// Government Scheme interface (for PMJAY, ABHA integration)
export interface GovernmentScheme extends DatabaseTable {
  scheme_name: string;
  scheme_type: 'pmjay' | 'abha' | 'state_scheme' | 'central_scheme';
  eligibility_criteria: string;
  coverage_amount: number;
  beneficiaries: string[];
  status: 'active' | 'inactive';
}

// Telemedicine Session interface
export interface TelemedicineSession extends DatabaseTable {
  appointment_id: string;
  doctor_id: string;
  patient_id: string;
  session_url: string;
  status: 'scheduled' | 'ongoing' | 'completed' | 'cancelled';
  start_time?: string;
  end_time?: string;
  recording_url?: string;
}

// AI Assistant Query interface
export interface AIQuery extends DatabaseTable {
  doctor_id: string;
  patient_id?: string;
  query_text: string;
  response_text: string;
  query_type:
    | 'diagnosis'
    | 'drug_interaction'
    | 'symptom_check'
    | 'treatment_plan';
  confidence_score: number;
  feedback_rating?: number;
}

// Analytics Data interface
export interface AnalyticsData {
  total_appointments: number;
  total_patients: number;
  total_revenue: number;
  appointment_trends: any[];
  patient_demographics: any[];
  revenue_trends: any[];
  performance_metrics: any[];
}

// Digital Signature interface
export interface DigitalSignature extends DatabaseTable {
  document_id: string;
  signer_id: string;
  signature_data: string;
  signature_type: 'prescription' | 'consent' | 'report' | 'certificate';
  verification_status: 'pending' | 'verified' | 'failed';
  timestamp: string;
}

// Referral interface
export interface Referral extends DatabaseTable {
  patient_id: string;
  referring_doctor_id: string;
  referred_to_doctor_id: string;
  reason: string;
  notes: string;
  status: 'pending' | 'accepted' | 'completed' | 'declined';
  urgency: 'low' | 'medium' | 'high' | 'urgent';
}

// Pharmacy interface
export interface Pharmacy extends DatabaseTable {
  name: string;
  license_number: string;
  address: string;
  phone: string;
  email: string;
  admin_user_id: string;
  inventory: PharmacyInventory[];
  status: 'active' | 'inactive';
}

// Medical Record interface for patient histories
export interface MedicalRecord extends DatabaseTable {
  patient_id: string;
  doctor_id?: string;
  record_date: string;
  diagnosis?: string;
  treatment?: string;
  notes?: string;
  attachments?: any;
}

// Consultation Note interface linked to an appointment
export interface ConsultationNote extends DatabaseTable {
  appointment_id: string;
  doctor_id?: string;
  note: string;
}

// Lab Report interface
export interface LabReport extends DatabaseTable {
  patient_id: string;
  doctor_id?: string;
  report_type: string;
  report_url: string;
  report_date?: string;
  notes?: string;
}

// Insurance Claim interface
export interface InsuranceClaim extends DatabaseTable {
  patient_id: string;
  insurance_provider: string;
  claim_date: string;
  amount: number;
  status: string;
  documents?: any;
  remarks?: string;
}

// Treatment Plan interface
export interface TreatmentPlan extends DatabaseTable {
  patient_id: string;
  doctor_id?: string;
  plan_name: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  medications?: any;
  status: string;
}

// Family Member interface
export interface FamilyMember extends DatabaseTable {
  patient_id: string;
  name: string;
  relationship: string;
  contact?: string;
  age?: number;
  health_info?: string;
}

// Medical Equipment interface
export interface MedicalEquipment extends DatabaseTable {
  hospital_id: string;
  name: string;
  category?: string;
  quantity: number;
  status: string;
  maintenance_schedule?: string;
  purchase_date?: string;
}

// Staff Schedule interface
export interface StaffSchedule extends DatabaseTable {
  staff_id: string;
  work_date: string;
  shift_start: string;
  shift_end: string;
  department?: string;
}

// Training Record interface
export interface TrainingRecord extends DatabaseTable {
  staff_id: string;
  training_name: string;
  training_date: string;
  status: string;
}

// Compliance Log interface
export interface ComplianceLog extends DatabaseTable {
  user_id?: string;
  action: string;
  description?: string;
  compliance_type: string;
  timestamp: string;
}

// Vaccination Record interface
export interface VaccinationRecord extends DatabaseTable {
  patient_id: string;
  vaccine_name: string;
  dose_number: number;
  date_administered: string;
  next_due_date?: string;
  facility_id?: string;
}

// Waitlist Entry interface
export interface Waitlist extends DatabaseTable {
  patient_id: string;
  appointment_type: string;
  requested_time: string;
  status: string;
  notes?: string;
}

// Pharmacy Inventory interface
export interface PharmacyInventory {
  medication_name: string;
  batch_number: string;
  expiry_date: string;
  quantity: number;
  price: number;
  manufacturer: string;
}

// Type definitions for status enums
export type AppointmentStatus =
  (typeof APPOINTMENT_STATUS)[keyof typeof APPOINTMENT_STATUS];
export type PaymentStatus =
  (typeof PAYMENT_STATUS)[keyof typeof PAYMENT_STATUS];

// Database query filters (for useRealTimeData hook)
export interface DatabaseFilters {
  [key: string]: any;
}

// Real-time subscription options
export interface RealtimeOptions {
  table: string;
  filters?: DatabaseFilters;
  select?: string;
  orderBy?: string;
  limit?: number;
}
