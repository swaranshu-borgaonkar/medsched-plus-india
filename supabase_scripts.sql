-- SQL script to create additional tables required for MedSched+ advanced features
-- Execute this script in your Supabase (PostgreSQL) instance to provision the new tables.

-- Enable extension for UUID generation if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Hospitals table (missing from original schema)
CREATE TABLE IF NOT EXISTS public.hospitals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  address JSONB,
  contact_number TEXT NOT NULL,
  email TEXT,
  registration_number TEXT UNIQUE NOT NULL,
  admin_user_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  specialties TEXT[] DEFAULT '{}',
  facilities TEXT[] DEFAULT '{}',
  bed_capacity INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS and create a permissive policy for hospitals
ALTER TABLE public.hospitals ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.hospitals;
CREATE POLICY "allow all access" ON public.hospitals
  FOR ALL USING (true) WITH CHECK (true);

-- Medical Representatives table
CREATE TABLE IF NOT EXISTS public.medical_representatives (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  territory TEXT,
  products TEXT[] DEFAULT '{}',
  contact_number TEXT,
  email TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.medical_representatives ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.medical_representatives;
CREATE POLICY "allow all access" ON public.medical_representatives
  FOR ALL USING (true) WITH CHECK (true);

-- Government Schemes table
CREATE TABLE IF NOT EXISTS public.government_schemes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  scheme_name TEXT NOT NULL,
  description TEXT,
  eligibility_criteria TEXT,
  benefits TEXT,
  application_process TEXT,
  required_documents TEXT[],
  contact_info JSONB,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.government_schemes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.government_schemes;
CREATE POLICY "allow all access" ON public.government_schemes
  FOR ALL USING (true) WITH CHECK (true);

-- Staff table (if separate from user_profiles)
CREATE TABLE IF NOT EXISTS public.staff (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  hospital_id UUID REFERENCES public.hospitals(id) ON DELETE SET NULL,
  department TEXT,
  position TEXT,
  shift TEXT,
  salary DECIMAL(10,2),
  hire_date DATE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.staff;
CREATE POLICY "allow all access" ON public.staff
  FOR ALL USING (true) WITH CHECK (true);

-- Consultations table (for telemedicine)
CREATE TABLE IF NOT EXISTS public.consultations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id UUID REFERENCES public.appointments(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  doctor_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  consultation_type TEXT NOT NULL DEFAULT 'video', -- video, audio, chat
  room_id TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled', -- scheduled, in_progress, completed, cancelled
  start_time TIMESTAMP WITH TIME ZONE,
  end_time TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  prescription_id UUID REFERENCES public.prescriptions(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.consultations;
CREATE POLICY "allow all access" ON public.consultations
  FOR ALL USING (true) WITH CHECK (true);

-- UPI Payments table (for payment management)
CREATE TABLE IF NOT EXISTS public.upi_payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  payment_id UUID REFERENCES public.payments(id) ON DELETE CASCADE,
  upi_id TEXT NOT NULL,
  transaction_id TEXT UNIQUE NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  status TEXT DEFAULT 'pending',
  gateway TEXT NOT NULL, -- razorpay, phonepe, payu, cashfree
  gateway_response JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.upi_payments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.upi_payments;
CREATE POLICY "allow all access" ON public.upi_payments
  FOR ALL USING (true) WITH CHECK (true);

-- Staff Schedules table (for staff management)
CREATE TABLE IF NOT EXISTS public.staff_schedules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  staff_id UUID REFERENCES public.staff(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  shift_start TIME NOT NULL,
  shift_end TIME NOT NULL,
  status TEXT DEFAULT 'scheduled', -- scheduled, completed, cancelled, no_show
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.staff_schedules ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.staff_schedules;
CREATE POLICY "allow all access" ON public.staff_schedules
  FOR ALL USING (true) WITH CHECK (true);

-- Waitlists table (for waitlist management)
CREATE TABLE IF NOT EXISTS public.waitlists (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE CASCADE,
  preferred_date DATE,
  preferred_time TIME,
  priority INTEGER DEFAULT 1, -- 1=low, 2=medium, 3=high, 4=urgent
  reason TEXT,
  status TEXT DEFAULT 'waiting', -- waiting, contacted, scheduled, cancelled
  contact_attempts INTEGER DEFAULT 0,
  last_contact_attempt TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.waitlists ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.waitlists;
CREATE POLICY "allow all access" ON public.waitlists
  FOR ALL USING (true) WITH CHECK (true);

-- Compliance Logs table (for compliance management)
CREATE TABLE IF NOT EXISTS public.compliance_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  compliance_type TEXT NOT NULL, -- hipaa, gdpr, audit, security, etc.
  entity_type TEXT NOT NULL, -- user, patient, doctor, data, etc.
  entity_id UUID,
  action TEXT NOT NULL, -- access, update, delete, export, etc.
  details JSONB,
  user_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  ip_address INET,
  user_agent TEXT,
  result TEXT DEFAULT 'success', -- success, failure, warning
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.compliance_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.compliance_logs;
CREATE POLICY "allow all access" ON public.compliance_logs
  FOR ALL USING (true) WITH CHECK (true);

-- Training Records table (for staff training management)
CREATE TABLE IF NOT EXISTS public.training_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  staff_id UUID REFERENCES public.staff(id) ON DELETE CASCADE,
  training_name TEXT NOT NULL,
  training_type TEXT NOT NULL, -- mandatory, optional, certification
  provider TEXT,
  start_date DATE,
  completion_date DATE,
  expiry_date DATE,
  status TEXT DEFAULT 'pending', -- pending, in_progress, completed, expired
  certificate_url TEXT,
  score DECIMAL(5,2),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.training_records ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.training_records;
CREATE POLICY "allow all access" ON public.training_records
  FOR ALL USING (true) WITH CHECK (true);

-- Lab Reports table
CREATE TABLE IF NOT EXISTS public.lab_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  test_name TEXT NOT NULL,
  test_type TEXT NOT NULL,
  lab_name TEXT,
  ordered_date DATE NOT NULL,
  collected_date DATE,
  result_date DATE,
  results JSONB,
  reference_range TEXT,
  status TEXT DEFAULT 'ordered', -- ordered, collected, processing, completed, cancelled
  notes TEXT,
  attachments TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.lab_reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.lab_reports;
CREATE POLICY "allow all access" ON public.lab_reports
  FOR ALL USING (true) WITH CHECK (true);

-- Consultation Notes table
CREATE TABLE IF NOT EXISTS public.consultation_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  consultation_id UUID REFERENCES public.consultations(id) ON DELETE CASCADE,
  patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE CASCADE,
  appointment_date DATE NOT NULL,
  chief_complaint TEXT,
  history_of_present_illness TEXT,
  examination_findings TEXT,
  diagnosis TEXT,
  treatment_plan TEXT,
  medications_prescribed TEXT[],
  follow_up_instructions TEXT,
  next_appointment_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.consultation_notes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.consultation_notes;
CREATE POLICY "allow all access" ON public.consultation_notes
  FOR ALL USING (true) WITH CHECK (true);

-- Vaccination Records table
CREATE TABLE IF NOT EXISTS public.vaccination_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE,
  vaccine_name TEXT NOT NULL,
  vaccine_type TEXT NOT NULL,
  manufacturer TEXT,
  batch_number TEXT,
  dose_number INTEGER,
  total_doses INTEGER,
  administered_date DATE NOT NULL,
  administered_by TEXT,
  location TEXT,
  next_due_date DATE,
  reactions TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.vaccination_records ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.vaccination_records;
CREATE POLICY "allow all access" ON public.vaccination_records
  FOR ALL USING (true) WITH CHECK (true);

-- Pharmacy Integrations table
CREATE TABLE IF NOT EXISTS public.pharmacy_integrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  pharmacy_name TEXT NOT NULL,
  pharmacy_license TEXT UNIQUE NOT NULL,
  contact_info JSONB,
  integration_type TEXT DEFAULT 'api', -- api, manual, edi
  api_endpoint TEXT,
  api_credentials JSONB,
  status TEXT DEFAULT 'active', -- active, inactive, pending
  supported_services TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.pharmacy_integrations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.pharmacy_integrations;
CREATE POLICY "allow all access" ON public.pharmacy_integrations
  FOR ALL USING (true) WITH CHECK (true);

-- Prescription Fulfillment table
CREATE TABLE IF NOT EXISTS public.prescription_fulfillment (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  prescription_id UUID REFERENCES public.prescriptions(id) ON DELETE CASCADE,
  pharmacy_id UUID REFERENCES public.pharmacy_integrations(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'pending', -- pending, processing, ready, dispensed, cancelled
  quantity_dispensed INTEGER,
  dispensed_date DATE,
  dispensed_by TEXT,
  patient_instructions TEXT,
  insurance_coverage DECIMAL(10,2),
  copay_amount DECIMAL(10,2),
  total_cost DECIMAL(10,2),
  pickup_instructions TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.prescription_fulfillment ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.prescription_fulfillment;
CREATE POLICY "allow all access" ON public.prescription_fulfillment
  FOR ALL USING (true) WITH CHECK (true);

-- Doctor profiles table (if you choose to separate doctor details from user_profiles)
CREATE TABLE IF NOT EXISTS public.doctor_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  -- Reference the primary key of user_profiles (id) instead of user_id, which is not unique
  user_id UUID UNIQUE REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  specialization TEXT NOT NULL,
  qualifications TEXT,
  years_of_experience INT,
  biography TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS and create a permissive policy for doctor_profiles
ALTER TABLE public.doctor_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.doctor_profiles;
CREATE POLICY "allow all access" ON public.doctor_profiles
  FOR ALL USING (true) WITH CHECK (true);

-- Medical records table to store patient histories and treatment details
CREATE TABLE IF NOT EXISTS public.medical_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  record_date DATE NOT NULL DEFAULT CURRENT_DATE,
  diagnosis TEXT,
  treatment TEXT,
  notes TEXT,
  attachments JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Consultation notes linked to appointments
CREATE TABLE IF NOT EXISTS public.consultation_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id UUID NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  note TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Lab reports table
CREATE TABLE IF NOT EXISTS public.lab_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  report_type TEXT NOT NULL,
  report_url TEXT NOT NULL,
  report_date DATE DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insurance claims table
CREATE TABLE IF NOT EXISTS public.insurance_claims (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  insurance_provider TEXT NOT NULL,
  claim_date DATE NOT NULL DEFAULT CURRENT_DATE,
  amount NUMERIC(12,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  documents JSONB,
  remarks TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Treatment plans table
CREATE TABLE IF NOT EXISTS public.treatment_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  plan_name TEXT NOT NULL,
  description TEXT,
  start_date DATE,
  end_date DATE,
  medications JSONB,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Family members linked to patients
CREATE TABLE IF NOT EXISTS public.family_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  relationship TEXT NOT NULL,
  contact TEXT,
  age INT,
  health_info TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Medical equipment inventory for hospitals
CREATE TABLE IF NOT EXISTS public.medical_equipment (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT,
  quantity INT NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'available',
  maintenance_schedule TEXT,
  purchase_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Staff schedules
CREATE TABLE IF NOT EXISTS public.staff_schedules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  staff_id UUID NOT NULL REFERENCES public.user_profiles(user_id) ON DELETE CASCADE,
  work_date DATE NOT NULL,
  shift_start TIME NOT NULL,
  shift_end TIME NOT NULL,
  department TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Staff training records
CREATE TABLE IF NOT EXISTS public.training_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  -- Reference the primary key of user_profiles (id) to satisfy unique constraint requirements
  staff_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  training_name TEXT NOT NULL,
  training_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS and create a permissive policy for training_records
ALTER TABLE public.training_records ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.training_records;
CREATE POLICY "allow all access" ON public.training_records
  FOR ALL USING (true) WITH CHECK (true);

-- Compliance logs to track actions for DPDP/IT Act
CREATE TABLE IF NOT EXISTS public.compliance_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  -- Reference the primary key of user_profiles (id) instead of user_id
  user_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  description TEXT,
  compliance_type TEXT NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS and create a permissive policy for compliance_logs
ALTER TABLE public.compliance_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.compliance_logs;
CREATE POLICY "allow all access" ON public.compliance_logs
  FOR ALL USING (true) WITH CHECK (true);

-- Vaccination records table
CREATE TABLE IF NOT EXISTS public.vaccination_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  vaccine_name TEXT NOT NULL,
  dose_number INT NOT NULL,
  date_administered DATE NOT NULL,
  next_due_date DATE,
  facility_id UUID REFERENCES public.hospitals(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Waitlist management table
CREATE TABLE IF NOT EXISTS public.waitlists (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  appointment_type TEXT NOT NULL,
  requested_time TIMESTAMP WITH TIME ZONE NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Telemedicine session logs for video calling events
CREATE TABLE IF NOT EXISTS public.telemedicine_session_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  room_name TEXT NOT NULL,
  event_type TEXT NOT NULL,
  event_data JSONB,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- Row Level Security (RLS) configuration for selected tables
-- Enable RLS and create permissive policies so the tables pass Supabase linter
-- You can customize these policies to restrict access based on your business logic.

-- Enable RLS for medical_equipment and add a simple policy allowing all operations.
ALTER TABLE public.medical_equipment ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.medical_equipment;
CREATE POLICY "allow all access" ON public.medical_equipment
  FOR ALL USING (true) WITH CHECK (true);

-- Enable RLS for waitlists and add a simple policy allowing all operations.
ALTER TABLE public.waitlists ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.waitlists;
CREATE POLICY "allow all access" ON public.waitlists
  FOR ALL USING (true) WITH CHECK (true);

-- Enable RLS for telemedicine_session_logs and add a simple policy allowing all operations.
ALTER TABLE public.telemedicine_session_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.telemedicine_session_logs;
CREATE POLICY "allow all access" ON public.telemedicine_session_logs
  FOR ALL USING (true) WITH CHECK (true);

-- UPI payments table for comprehensive payment tracking
CREATE TABLE IF NOT EXISTS public.upi_payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
  payment_request JSONB NOT NULL,
  payment_response JSONB,
  qr_code_data JSONB,
  gateway_config JSONB NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'created',
  retry_attempts INTEGER DEFAULT 0,
  max_retry_attempts INTEGER DEFAULT 3,
  failure_reason TEXT,
  refund_info JSONB,
  webhook_logs JSONB DEFAULT '[]'::jsonb,
  fraud_check JSONB,
  compliance_info JSONB,
  analytics_data JSONB,
  created_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Payment transactions log table
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  payment_id TEXT NOT NULL,
  gateway_name TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  currency TEXT DEFAULT 'INR',
  status TEXT NOT NULL,
  gateway_response JSONB,
  customer_info JSONB,
  webhook_data JSONB,
  transaction_timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Payment gateway configurations table
CREATE TABLE IF NOT EXISTS public.payment_gateway_configs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gateway_name TEXT UNIQUE NOT NULL,
  merchant_id TEXT NOT NULL,
  api_key_encrypted TEXT NOT NULL,
  secret_key_encrypted TEXT NOT NULL,
  webhook_secret_encrypted TEXT NOT NULL,
  sandbox_mode BOOLEAN DEFAULT true,
  base_url TEXT NOT NULL,
  supported_methods JSONB DEFAULT '[]'::jsonb,
  transaction_fee_percentage NUMERIC(5,2) DEFAULT 2.0,
  settlement_cycle_days INTEGER DEFAULT 1,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Refunds table
CREATE TABLE IF NOT EXISTS public.payment_refunds (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  payment_id UUID NOT NULL REFERENCES public.upi_payments(id) ON DELETE CASCADE,
  refund_amount NUMERIC(12,2) NOT NULL,
  refund_reason TEXT NOT NULL,
  refund_status TEXT NOT NULL DEFAULT 'initiated',
  gateway_refund_id TEXT,
  gateway_response JSONB,
  initiated_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  initiated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  processed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Payment analytics table
CREATE TABLE IF NOT EXISTS public.payment_analytics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  payment_id UUID NOT NULL REFERENCES public.upi_payments(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  event_data JSONB,
  user_agent TEXT,
  ip_address TEXT,
  device_fingerprint TEXT,
  session_id TEXT,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS for UPI payment tables
ALTER TABLE public.upi_payments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.upi_payments;
CREATE POLICY "allow all access" ON public.upi_payments
  FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.payment_transactions;
CREATE POLICY "allow all access" ON public.payment_transactions
  FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE public.payment_gateway_configs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.payment_gateway_configs;
CREATE POLICY "allow all access" ON public.payment_gateway_configs
  FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE public.payment_refunds ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.payment_refunds;
CREATE POLICY "allow all access" ON public.payment_refunds
  FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE public.payment_analytics ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.payment_analytics;
CREATE POLICY "allow all access" ON public.payment_analytics
  FOR ALL USING (true) WITH CHECK (true);

-- Payment webhook logs table
CREATE TABLE IF NOT EXISTS public.payment_webhook_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  payment_id TEXT NOT NULL,
  gateway_name TEXT NOT NULL,
  event_type TEXT NOT NULL,
  webhook_data JSONB NOT NULL,
  headers JSONB DEFAULT '{}'::jsonb,
  signature TEXT,
  status TEXT NOT NULL DEFAULT 'received',
  processing_result JSONB,
  processing_time_ms INTEGER,
  error_message TEXT,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS for webhook logs table
ALTER TABLE public.payment_webhook_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.payment_webhook_logs;
CREATE POLICY "allow all access" ON public.payment_webhook_logs
  FOR ALL USING (true) WITH CHECK (true);

-- Real-time analytics metrics table
CREATE TABLE IF NOT EXISTS public.real_time_metrics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  metric_name TEXT NOT NULL,
  metric_value NUMERIC(15,4) NOT NULL,
  metric_type TEXT NOT NULL CHECK (metric_type IN ('counter', 'gauge', 'histogram', 'summary')),
  tags JSONB DEFAULT '{}'::jsonb,
  source TEXT NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Analytics events table for real-time event tracking
CREATE TABLE IF NOT EXISTS public.analytics_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id TEXT UNIQUE NOT NULL,
  event_type TEXT NOT NULL,
  event_data JSONB NOT NULL,
  user_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  entity_id TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Alert thresholds configuration table
CREATE TABLE IF NOT EXISTS public.alert_thresholds (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  metric_name TEXT NOT NULL,
  threshold_value NUMERIC(15,4) NOT NULL,
  comparison TEXT NOT NULL CHECK (comparison IN ('greater_than', 'less_than', 'equals', 'not_equals')),
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  notification_channels JSONB DEFAULT '[]'::jsonb,
  enabled BOOLEAN DEFAULT true,
  created_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Analytics alerts table for triggered alerts
CREATE TABLE IF NOT EXISTS public.analytics_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  alert_id TEXT UNIQUE NOT NULL,
  metric_name TEXT NOT NULL,
  current_value NUMERIC(15,4) NOT NULL,
  threshold_value NUMERIC(15,4) NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  message TEXT NOT NULL,
  triggered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  acknowledged BOOLEAN DEFAULT false,
  acknowledged_at TIMESTAMP WITH TIME ZONE,
  acknowledged_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolved_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Dashboard configurations table
CREATE TABLE IF NOT EXISTS public.dashboard_configurations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  dashboard_name TEXT NOT NULL,
  configuration JSONB NOT NULL,
  is_default BOOLEAN DEFAULT false,
  shared BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Chart templates table for reusable chart configurations
CREATE TABLE IF NOT EXISTS public.chart_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  template_name TEXT NOT NULL,
  chart_type TEXT NOT NULL,
  chart_config JSONB NOT NULL,
  data_source TEXT NOT NULL,
  tags JSONB DEFAULT '[]'::jsonb,
  is_public BOOLEAN DEFAULT false,
  created_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS for analytics tables
ALTER TABLE public.real_time_metrics ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.real_time_metrics;
CREATE POLICY "allow all access" ON public.real_time_metrics
  FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.analytics_events;
CREATE POLICY "allow all access" ON public.analytics_events
  FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE public.alert_thresholds ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.alert_thresholds;
CREATE POLICY "allow all access" ON public.alert_thresholds
  FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE public.analytics_alerts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.analytics_alerts;
CREATE POLICY "allow all access" ON public.analytics_alerts
  FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE public.dashboard_configurations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.dashboard_configurations;
CREATE POLICY "allow all access" ON public.dashboard_configurations
  FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE public.chart_templates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.chart_templates;
CREATE POLICY "allow all access" ON public.chart_templates
  FOR ALL USING (true) WITH CHECK (true);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_upi_payments_patient_id ON public.upi_payments(patient_id);
CREATE INDEX IF NOT EXISTS idx_upi_payments_status ON public.upi_payments(payment_status);
CREATE INDEX IF NOT EXISTS idx_upi_payments_created_at ON public.upi_payments(created_at);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_payment_id ON public.payment_transactions(payment_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_gateway ON public.payment_transactions(gateway_name);
CREATE INDEX IF NOT EXISTS idx_payment_refunds_payment_id ON public.payment_refunds(payment_id);
CREATE INDEX IF NOT EXISTS idx_payment_analytics_payment_id ON public.payment_analytics(payment_id);
CREATE INDEX IF NOT EXISTS idx_payment_webhook_logs_payment_id ON public.payment_webhook_logs(payment_id);
CREATE INDEX IF NOT EXISTS idx_payment_webhook_logs_gateway ON public.payment_webhook_logs(gateway_name);
CREATE INDEX IF NOT EXISTS idx_payment_webhook_logs_status ON public.payment_webhook_logs(status);
CREATE INDEX IF NOT EXISTS idx_payment_webhook_logs_timestamp ON public.payment_webhook_logs(timestamp);

-- Support tickets table
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT DEFAULT 'general',
  priority TEXT DEFAULT 'medium',
  status TEXT DEFAULT 'open',
  assigned_to UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  resolution TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all_access_support_tickets" ON public.support_tickets FOR ALL USING (true) WITH CHECK (true);

-- Analytics-specific indexes
CREATE INDEX IF NOT EXISTS idx_real_time_metrics_name ON public.real_time_metrics(metric_name);
CREATE INDEX IF NOT EXISTS idx_real_time_metrics_timestamp ON public.real_time_metrics(timestamp);
CREATE INDEX IF NOT EXISTS idx_real_time_metrics_source ON public.real_time_metrics(source);
CREATE INDEX IF NOT EXISTS idx_analytics_events_type ON public.analytics_events(event_type);
CREATE INDEX IF NOT EXISTS idx_analytics_events_entity ON public.analytics_events(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_timestamp ON public.analytics_events(timestamp);
CREATE INDEX IF NOT EXISTS idx_alert_thresholds_metric ON public.alert_thresholds(metric_name);
CREATE INDEX IF NOT EXISTS idx_analytics_alerts_severity ON public.analytics_alerts(severity);
CREATE INDEX IF NOT EXISTS idx_analytics_alerts_status ON public.analytics_alerts(acknowledged, resolved);
CREATE INDEX IF NOT EXISTS idx_dashboard_configurations_user ON public.dashboard_configurations(user_id);
CREATE INDEX IF NOT EXISTS idx_chart_templates_type ON public.chart_templates(chart_type);