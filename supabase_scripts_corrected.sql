-- Corrected SQL script for MedSched+ missing tables only
-- Based on existing database schema analysis

-- Enable extension for UUID generation if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Only create tables that don't exist in your current schema

-- Hospitals table (if not exists)
CREATE TABLE IF NOT EXISTS public.hospitals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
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

ALTER TABLE public.hospitals ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.hospitals;
CREATE POLICY "allow all access" ON public.hospitals FOR ALL USING (true) WITH CHECK (true);

-- Medical Representatives table (if not exists)
CREATE TABLE IF NOT EXISTS public.medical_representatives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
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
CREATE POLICY "allow all access" ON public.medical_representatives FOR ALL USING (true) WITH CHECK (true);

-- Government Schemes table (if not exists)
CREATE TABLE IF NOT EXISTS public.government_schemes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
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
CREATE POLICY "allow all access" ON public.government_schemes FOR ALL USING (true) WITH CHECK (true);

-- Staff table (if not exists)
CREATE TABLE IF NOT EXISTS public.staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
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
CREATE POLICY "allow all access" ON public.staff FOR ALL USING (true) WITH CHECK (true);

-- Consultations table (for telemedicine) - references existing tables correctly
CREATE TABLE IF NOT EXISTS public.consultations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID REFERENCES public.appointments(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  consultation_type TEXT NOT NULL DEFAULT 'video',
  room_id TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled',
  start_time TIMESTAMP WITH TIME ZONE,
  end_time TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  prescription_id UUID REFERENCES public.prescriptions(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.consultations;
CREATE POLICY "allow all access" ON public.consultations FOR ALL USING (true) WITH CHECK (true);

-- Staff Schedules table (for staff management)
CREATE TABLE IF NOT EXISTS public.staff_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES public.staff(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  shift_start TIME NOT NULL,
  shift_end TIME NOT NULL,
  status TEXT DEFAULT 'scheduled',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.staff_schedules ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.staff_schedules;
CREATE POLICY "allow all access" ON public.staff_schedules FOR ALL USING (true) WITH CHECK (true);

-- Waitlists table (for waitlist management)
CREATE TABLE IF NOT EXISTS public.waitlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE CASCADE,
  preferred_date DATE,
  preferred_time TIME,
  priority INTEGER DEFAULT 1,
  reason TEXT,
  status TEXT DEFAULT 'waiting',
  contact_attempts INTEGER DEFAULT 0,
  last_contact_attempt TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.waitlists ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.waitlists;
CREATE POLICY "allow all access" ON public.waitlists FOR ALL USING (true) WITH CHECK (true);

-- Compliance Logs table (for compliance management)
CREATE TABLE IF NOT EXISTS public.compliance_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  compliance_type TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  action TEXT NOT NULL,
  details JSONB,
  user_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  ip_address INET,
  user_agent TEXT,
  result TEXT DEFAULT 'success',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.compliance_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.compliance_logs;
CREATE POLICY "allow all access" ON public.compliance_logs FOR ALL USING (true) WITH CHECK (true);

-- Training Records table (for staff training management)
CREATE TABLE IF NOT EXISTS public.training_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES public.staff(id) ON DELETE CASCADE,
  training_name TEXT NOT NULL,
  training_type TEXT NOT NULL,
  provider TEXT,
  start_date DATE,
  completion_date DATE,
  expiry_date DATE,
  status TEXT DEFAULT 'pending',
  certificate_url TEXT,
  score DECIMAL(5,2),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.training_records ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.training_records;
CREATE POLICY "allow all access" ON public.training_records FOR ALL USING (true) WITH CHECK (true);

-- Lab Reports table (enhanced version if doesn't exist)
CREATE TABLE IF NOT EXISTS public.lab_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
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
  status TEXT DEFAULT 'ordered',
  notes TEXT,
  attachments TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.lab_reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.lab_reports;
CREATE POLICY "allow all access" ON public.lab_reports FOR ALL USING (true) WITH CHECK (true);

-- Consultation Notes table
CREATE TABLE IF NOT EXISTS public.consultation_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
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
CREATE POLICY "allow all access" ON public.consultation_notes FOR ALL USING (true) WITH CHECK (true);

-- Vaccination Records table
CREATE TABLE IF NOT EXISTS public.vaccination_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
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
CREATE POLICY "allow all access" ON public.vaccination_records FOR ALL USING (true) WITH CHECK (true);

-- Pharmacy Integrations table
CREATE TABLE IF NOT EXISTS public.pharmacy_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pharmacy_name TEXT NOT NULL,
  pharmacy_license TEXT UNIQUE NOT NULL,
  contact_info JSONB,
  integration_type TEXT DEFAULT 'api',
  api_endpoint TEXT,
  api_credentials JSONB,
  status TEXT DEFAULT 'active',
  supported_services TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.pharmacy_integrations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.pharmacy_integrations;
CREATE POLICY "allow all access" ON public.pharmacy_integrations FOR ALL USING (true) WITH CHECK (true);

-- Prescription Fulfillment table
CREATE TABLE IF NOT EXISTS public.prescription_fulfillment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prescription_id UUID REFERENCES public.prescriptions(id) ON DELETE CASCADE,
  pharmacy_id UUID REFERENCES public.pharmacy_integrations(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'pending',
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
CREATE POLICY "allow all access" ON public.prescription_fulfillment FOR ALL USING (true) WITH CHECK (true);

-- Medical records table
CREATE TABLE IF NOT EXISTS public.medical_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  record_date DATE NOT NULL DEFAULT CURRENT_DATE,
  diagnosis TEXT,
  treatment TEXT,
  notes TEXT,
  attachments JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.medical_records ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all access" ON public.medical_records;
CREATE POLICY "allow all access" ON public.medical_records FOR ALL USING (true) WITH CHECK (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_consultation_notes_patient_id ON public.consultation_notes(patient_id);
CREATE INDEX IF NOT EXISTS idx_consultation_notes_doctor_id ON public.consultation_notes(doctor_id);
CREATE INDEX IF NOT EXISTS idx_lab_reports_patient_id ON public.lab_reports(patient_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_patient_id ON public.medical_records(patient_id);
CREATE INDEX IF NOT EXISTS idx_vaccination_records_patient_id ON public.vaccination_records(patient_id);
CREATE INDEX IF NOT EXISTS idx_waitlists_patient_id ON public.waitlists(patient_id);
CREATE INDEX IF NOT EXISTS idx_staff_schedules_staff_id ON public.staff_schedules(staff_id);
CREATE INDEX IF NOT EXISTS idx_training_records_staff_id ON public.training_records(staff_id);