export const TABLES = {
  USER_PROFILES: 'user_profiles',
  DOCTORS: 'doctors',
  PATIENTS: 'patients',
  APPOINTMENTS: 'appointments',
  MEDICAL_RECORDS: 'medical_records',
  NOTIFICATIONS: 'notifications',
  PRESCRIPTIONS: 'prescriptions',
  PAYMENTS: 'payments',
  SUPPORT_TICKETS: 'support_tickets',
  HOSPITALS: 'hospitals',
  MEDICAL_REPRESENTATIVES: 'medical_representatives',
  GOVERNMENT_SCHEMES: 'government_schemes',
  STAFF: 'staff',
  EQUIPMENT: 'medical_equipment',
  CONSULTATIONS: 'consultations',
  UPI_PAYMENTS: 'upi_payments',
  STAFF_SCHEDULES: 'staff_schedules',
  WAITLISTS: 'waitlists',
  COMPLIANCE_LOGS: 'compliance_logs',
  TRAINING_RECORDS: 'training_records',
  LAB_REPORTS: 'lab_reports',
  CONSULTATION_NOTES: 'consultation_notes',
  VACCINATION_RECORDS: 'vaccination_records',
  PHARMACY_INTEGRATIONS: 'pharmacy_integrations',
  PRESCRIPTION_FULFILLMENT: 'prescription_fulfillment',
} as const;

export const ROLES = {
  DOCTOR: 'doctor',
  NURSE: 'nurse',
  ADMIN: 'admin',
} as const;


export const APP_CONFIG = {
  name: 'MedSched Plus',
  version: '1.0.0',
  description: 'Comprehensive Healthcare Management Platform',
} as const;

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    REGISTER: '/auth/register',
  },
  USERS: '/api/users',
  APPOINTMENTS: '/api/appointments',
  PATIENTS: '/api/patients',
} as const;

export const STATUS_COLORS = {
  active: 'bg-green-100 text-green-800',
  inactive: 'bg-gray-100 text-gray-800',
  pending: 'bg-yellow-100 text-yellow-800',
  cancelled: 'bg-red-100 text-red-800',
} as const;

export const APPOINTMENT_STATUSES = {
  SCHEDULED: 'scheduled',
  CONFIRMED: 'confirmed',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  NO_SHOW: 'no_show',
} as const;

// Add missing constants for database types
export const APPOINTMENT_STATUS = APPOINTMENT_STATUSES;

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  COMPLETED: 'completed',
  FAILED: 'failed',
  REFUNDED: 'refunded',
  CANCELLED: 'cancelled',
} as const;
export const APP_INFO = {
  name: 'MedSched Plus',
  version: '1.0.0',
  description: 'Comprehensive Healthcare Management Platform',
  tagline: 'Advanced Healthcare Management Solution',
  logo: '/logo.png',
} as const;

export const AUTH_CONFIG = {
  minPasswordLength: 8,
  maxLoginAttempts: 5,
  sessionTimeout: 3600000, // 1 hour in milliseconds
} as const;

export const FORM_VALIDATION = {
  email: {
    required: 'Email is required',
    invalid: 'Please enter a valid email address',
  },
  password: {
    required: 'Password is required',
    minLength: 'Password must be at least 8 characters long',
  },
  firstName: {
    required: 'First name is required',
    minLength: 'First name must be at least 2 characters long',
  },
  lastName: {
    required: 'Last name is required',
    minLength: 'Last name must be at least 2 characters long',
  },
} as const;

export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error. Please check your connection.',
  UNAUTHORIZED: 'Invalid credentials. Please try again.',
  SERVER_ERROR: 'Something went wrong. Please try again later.',
  VALIDATION_ERROR: 'Please check your input and try again.',
} as const;

export const SUCCESS_MESSAGES = {
  LOGIN_SUCCESS: 'Welcome back!',
  LOGOUT_SUCCESS: 'Successfully logged out',
  SIGNUP_SUCCESS: 'Account created successfully!',
  PASSWORD_RESET: 'Password reset email sent',
} as const;

export const PRACTICE_TYPES = [
  { value: 'private', label: 'Private Practice' },
  { value: 'hospital', label: 'Hospital' },
  { value: 'clinic', label: 'Clinic' },
  { value: 'group', label: 'Group Practice' },
  { value: 'telehealth', label: 'Telehealth' },
  { value: 'nursing_home', label: 'Nursing Home' },
  { value: 'urgent_care', label: 'Urgent Care' },
  { value: 'specialty', label: 'Specialty Practice' },
  { value: 'research', label: 'Research Institution' },
  { value: 'academic', label: 'Academic Medical Center' },
  { value: 'government', label: 'Government Healthcare' },
  { value: 'other', label: 'Other' },
] as const;

export const STORAGE_KEYS = {
  USER_PREFERENCES: 'user_preferences',
  THEME: 'theme',
  LANGUAGE: 'language',
  REMEMBER_ME: 'remember_me',
  REMEMBER_EMAIL: 'remember_email',
  AUTH_TOKEN: 'auth_token',
  USER_DATA: 'user_data',
} as const;

export const SPECIALTIES = [
  'General Practice',
  'Internal Medicine', 
  'Pediatrics',
  'Cardiology',
  'Dermatology',
  'Orthopedics',
  'Gynecology',
  'Neurology',
  'Psychiatry',
  'Surgery',
  'Radiology',
  'Pathology',
  'Anesthesiology',
  'Emergency Medicine',
  'Family Medicine',
  'Oncology',
  'Ophthalmology',
  'ENT',
  'Urology',
  'Gastroenterology',
] as const;

export const USER_ROLES = [
  { value: 'doctor', label: 'Doctor' },
  { value: 'nurse', label: 'Nurse' },
  { value: 'admin', label: 'Administrator' },
  { value: 'patient', label: 'Patient' },
  { value: 'ayush_practitioner', label: 'AYUSH Practitioner' },
  { value: 'medical_representative', label: 'Medical Representative' },
  { value: 'receptionist', label: 'Receptionist' },
] as const;

// Role-based feature permissions
export const ROLE_PERMISSIONS = {
  doctor: {
    canViewPatients: true,
    canEditPatients: true,
    canCreatePrescriptions: true,
    canViewMedicalRecords: true,
    canEditMedicalRecords: true,
    canViewAnalytics: true,
    canUseTelemedicine: true,
    canCreateTreatmentPlans: true,
    canSignDocuments: true,
    canMakeReferrals: true,
    maxPatients: null, // unlimited
    features: ['full_medical_access', 'prescription_management', 'telemedicine', 'analytics']
  },
  nurse: {
    canViewPatients: true,
    canEditPatients: true,
    canCreatePrescriptions: false,
    canViewMedicalRecords: true,
    canEditMedicalRecords: true,
    canViewAnalytics: false,
    canUseTelemedicine: false,
    canCreateTreatmentPlans: false,
    canSignDocuments: false,
    canMakeReferrals: false,
    maxPatients: null,
    features: ['patient_care', 'medical_records', 'waitlist_management']
  },
  admin: {
    canViewPatients: true,
    canEditPatients: true,
    canCreatePrescriptions: false,
    canViewMedicalRecords: false,
    canEditMedicalRecords: false,
    canViewAnalytics: true,
    canUseTelemedicine: false,
    canCreateTreatmentPlans: false,
    canSignDocuments: false,
    canMakeReferrals: false,
    maxPatients: null,
    features: ['system_administration', 'user_management', 'analytics', 'compliance']
  },
  patient: {
    canViewPatients: false,
    canEditPatients: false,
    canCreatePrescriptions: false,
    canViewMedicalRecords: true, // own records only
    canEditMedicalRecords: false,
    canViewAnalytics: false,
    canUseTelemedicine: true,
    canCreateTreatmentPlans: false,
    canSignDocuments: false,
    canMakeReferrals: false,
    maxPatients: 0,
    features: ['personal_health', 'telemedicine', 'appointments', 'family_management']
  },
  ayush_practitioner: {
    canViewPatients: true,
    canEditPatients: true,
    canCreatePrescriptions: true,
    canViewMedicalRecords: true,
    canEditMedicalRecords: true,
    canViewAnalytics: false,
    canUseTelemedicine: true,
    canCreateTreatmentPlans: true,
    canSignDocuments: true,
    canMakeReferrals: true,
    maxPatients: null,
    features: ['ayush_medicine', 'prescription_management', 'telemedicine']
  },
  medical_representative: {
    canViewPatients: false,
    canEditPatients: false,
    canCreatePrescriptions: false,
    canViewMedicalRecords: false,
    canEditMedicalRecords: false,
    canViewAnalytics: false,
    canUseTelemedicine: false,
    canCreateTreatmentPlans: false,
    canSignDocuments: false,
    canMakeReferrals: false,
    maxPatients: 0,
    features: ['product_information', 'doctor_engagement', 'sample_management']
  },
  receptionist: {
    canViewPatients: true,
    canEditPatients: false,
    canCreatePrescriptions: false,
    canViewMedicalRecords: false,
    canEditMedicalRecords: false,
    canViewAnalytics: false,
    canUseTelemedicine: false,
    canCreateTreatmentPlans: false,
    canSignDocuments: false,
    canMakeReferrals: false,
    maxPatients: null,
    features: ['appointment_management', 'patient_registration', 'payment_processing']
  }
} as const;

export const PLATFORM_FEATURES = [
  {
    id: 'appointments',
    name: 'Appointment Management',
    description: 'Schedule and manage patient appointments efficiently',
    icon: 'CalendarIcon',
    color: 'blue',
    enabled: true,
  },
  {
    id: 'patients',
    name: 'Patient Records',
    description: 'Comprehensive patient management system',
    icon: 'UserGroupIcon',
    color: 'green',
    enabled: true,
  },
  {
    id: 'prescriptions',
    name: 'Digital Prescriptions',
    description: 'Create and manage digital prescriptions',
    icon: 'ClipboardDocumentListIcon',
    color: 'purple',
    enabled: true,
  },
  {
    id: 'analytics',
    name: 'Advanced Analytics',
    description: 'Insights and reports for better decision making',
    icon: 'ChartBarIcon',
    color: 'indigo',
    enabled: true,
  },
  {
    id: 'telemedicine',
    name: 'Telemedicine',
    description: 'Virtual consultations and remote care',
    icon: 'VideoCameraIcon',
    color: 'teal',
    enabled: true,
  },
  {
    id: 'ai-assistant',
    name: 'AI Assistant',
    description: 'Intelligent healthcare assistance',
    icon: 'CpuChipIcon',
    color: 'orange',
    enabled: true,
  },
  {
    id: 'compliance',
    name: 'Compliance Management',
    description: 'Ensure regulatory compliance',
    icon: 'DocumentCheckIcon',
    color: 'red',
    enabled: true,
  },
  {
    id: 'integration',
    name: 'System Integration',
    description: 'Connect with external healthcare systems',
    icon: 'LinkIcon',
    color: 'gray',
    enabled: true,
  },
] as const;

export const DASHBOARD_STATS = [
  {
    id: 'total_patients',
    name: 'Total Patients',
    icon: 'UserGroupIcon',
    color: 'blue',
  },
  {
    id: 'appointments_today',
    name: 'Today\'s Appointments',
    icon: 'CalendarIcon',
    color: 'green',
  },
  {
    id: 'pending_tasks',
    name: 'Pending Tasks',
    icon: 'ClipboardDocumentListIcon',
    color: 'yellow',
  },
  {
    id: 'revenue_month',
    name: 'Monthly Revenue',
    icon: 'CurrencyDollarIcon',
    color: 'purple',
  },
] as const;

export const QUICK_ACTIONS = [
  {
    id: 'new_appointment',
    name: 'New Appointment',
    description: 'Schedule a new patient appointment',
    icon: 'PlusIcon',
    color: 'blue',
    href: '/appointments/new',
  },
  {
    id: 'add_patient',
    name: 'Add Patient',
    description: 'Register a new patient',
    icon: 'UserPlusIcon',
    color: 'green',
    href: '/patients/new',
  },
  {
    id: 'create_prescription',
    name: 'Create Prescription',
    description: 'Generate a new prescription',
    icon: 'DocumentPlusIcon',
    color: 'purple',
    href: '/prescriptions/new',
  },
  {
    id: 'view_reports',
    name: 'View Reports',
    description: 'Access analytics and reports',
    icon: 'ChartBarIcon',
    color: 'indigo',
    href: '/analytics',
  },
] as const;

export const NAVIGATION_ITEMS = [
  // Core Features - Available to all roles
  { 
    id: 'dashboard', 
    name: 'Dashboard', 
    label: 'Dashboard', 
    icon: 'dashboard', 
    href: '/dashboard', 
    roles: ['doctor', 'nurse', 'admin', 'patient', 'ayush_practitioner', 'medical_representative', 'receptionist'],
    priority: 1
  },
  { 
    id: 'appointments', 
    name: 'Appointments', 
    label: 'Appointments', 
    icon: 'appointments', 
    href: '/appointments', 
    roles: ['doctor', 'nurse', 'admin', 'patient', 'ayush_practitioner', 'receptionist'],
    priority: 2
  },
  { 
    id: 'notifications', 
    name: 'Notifications', 
    label: 'Notifications', 
    icon: 'notifications', 
    href: '/notifications', 
    roles: ['doctor', 'nurse', 'admin', 'patient', 'ayush_practitioner', 'medical_representative', 'receptionist'],
    priority: 3
  },
  
  // Medical Features
  { 
    id: 'medical-records', 
    name: 'Medical Records', 
    label: 'Medical Records', 
    icon: 'medical-records', 
    href: '/medical-records', 
    roles: ['doctor', 'nurse', 'patient', 'ayush_practitioner'],
    priority: 4
  },
  { 
    id: 'prescriptions', 
    name: 'Prescriptions', 
    label: 'Prescriptions', 
    icon: 'prescriptions', 
    href: '/prescriptions', 
    roles: ['doctor', 'patient', 'ayush_practitioner'],
    priority: 5
  },
  { 
    id: 'lab-reports', 
    name: 'Lab Reports', 
    label: 'Lab Reports', 
    icon: 'lab-reports', 
    href: '/lab-reports', 
    roles: ['doctor', 'nurse', 'patient', 'ayush_practitioner'],
    priority: 6
  },
  { 
    id: 'consultation-notes', 
    name: 'Consultation Notes', 
    label: 'Consultation Notes', 
    icon: 'consultation-notes', 
    href: '/consultation-notes', 
    roles: ['doctor', 'nurse', 'ayush_practitioner'],
    priority: 7
  },
  { 
    id: 'treatment-plans', 
    name: 'Treatment Plans', 
    label: 'Treatment Plans', 
    icon: 'treatment-plans', 
    href: '/treatment-plans', 
    roles: ['doctor', 'ayush_practitioner'],
    priority: 8
  },
  { 
    id: 'vaccination', 
    name: 'Vaccination Records', 
    label: 'Vaccination Records', 
    icon: 'vaccination', 
    href: '/vaccination', 
    roles: ['doctor', 'nurse', 'patient', 'ayush_practitioner'],
    priority: 9
  },
  
  // Healthcare Services
  { 
    id: 'telemedicine', 
    name: 'Telemedicine', 
    label: 'Telemedicine', 
    icon: 'telemedicine', 
    href: '/telemedicine', 
    roles: ['doctor', 'patient', 'ayush_practitioner'],
    priority: 10
  },
  { 
    id: 'pharmacy', 
    name: 'Pharmacy', 
    label: 'Pharmacy', 
    icon: 'pharmacy', 
    href: '/pharmacy', 
    roles: ['doctor', 'nurse', 'patient', 'ayush_practitioner'],
    priority: 11
  },
  { 
    id: 'ai-assistant', 
    name: 'AI Assistant', 
    label: 'AI Assistant', 
    icon: 'ai-assistant', 
    href: '/ai-assistant', 
    roles: ['doctor', 'nurse', 'ayush_practitioner'],
    priority: 12
  },
  
  // Management Features - Admin & Staff
  { 
    id: 'patients', 
    name: 'Patient Management', 
    label: 'Patient Management', 
    icon: 'patients', 
    href: '/patients', 
    roles: ['doctor', 'nurse', 'admin', 'ayush_practitioner', 'receptionist'],
    priority: 13
  },
  { 
    id: 'doctors', 
    name: 'Doctor Management', 
    label: 'Doctor Management', 
    icon: 'doctors', 
    href: '/doctors', 
    roles: ['admin'],
    priority: 14
  },
  { 
    id: 'hospitals', 
    name: 'Hospital Management', 
    label: 'Hospital Management', 
    icon: 'hospitals', 
    href: '/hospitals', 
    roles: ['admin'],
    priority: 15
  },
  { 
    id: 'staff', 
    name: 'Staff Management', 
    label: 'Staff Management', 
    icon: 'staff', 
    href: '/staff', 
    roles: ['admin'],
    priority: 16
  },
  { 
    id: 'equipment', 
    name: 'Medical Equipment', 
    label: 'Medical Equipment', 
    icon: 'equipment', 
    href: '/equipment', 
    roles: ['admin'],
    priority: 17
  },
  { 
    id: 'waitlist', 
    name: 'Waitlist Management', 
    label: 'Waitlist Management', 
    icon: 'waitlist', 
    href: '/waitlist', 
    roles: ['admin', 'nurse', 'receptionist'],
    priority: 18
  },
  
  // Financial & Administrative
  { 
    id: 'payments', 
    name: 'Payments', 
    label: 'Payments', 
    icon: 'payments', 
    href: '/payments', 
    roles: ['admin', 'doctor', 'patient', 'receptionist'],
    priority: 19
  },
  { 
    id: 'insurance', 
    name: 'Insurance', 
    label: 'Insurance', 
    icon: 'insurance', 
    href: '/insurance', 
    roles: ['admin', 'doctor', 'patient', 'ayush_practitioner'],
    priority: 20
  },
  { 
    id: 'analytics', 
    name: 'Analytics', 
    label: 'Analytics', 
    icon: 'analytics', 
    href: '/analytics', 
    roles: ['admin', 'doctor'],
    priority: 21
  },
  
  // Specialized Features
  { 
    id: 'signatures', 
    name: 'Digital Signatures', 
    label: 'Digital Signatures', 
    icon: 'signatures', 
    href: '/signatures', 
    roles: ['doctor', 'ayush_practitioner'],
    priority: 22
  },
  { 
    id: 'referrals', 
    name: 'Referrals', 
    label: 'Referrals', 
    icon: 'referrals', 
    href: '/referrals', 
    roles: ['doctor', 'ayush_practitioner'],
    priority: 23
  },
  { 
    id: 'representatives', 
    name: 'Medical Representatives', 
    label: 'Medical Representatives', 
    icon: 'representatives', 
    href: '/representatives', 
    roles: ['admin', 'medical_representative'],
    priority: 24
  },
  
  // Government & Compliance
  { 
    id: 'government', 
    name: 'Government Schemes', 
    label: 'Government Schemes', 
    icon: 'government', 
    href: '/government', 
    roles: ['admin'],
    priority: 25
  },
  { 
    id: 'compliance', 
    name: 'Compliance', 
    label: 'Compliance', 
    icon: 'compliance', 
    href: '/compliance', 
    roles: ['admin'],
    priority: 26
  },
  
  // Personal & Family
  { 
    id: 'family', 
    name: 'Family Members', 
    label: 'Family Members', 
    icon: 'family', 
    href: '/family', 
    roles: ['patient'],
    priority: 27
  },
  
  // Settings & Support
  { 
    id: 'settings', 
    name: 'Settings', 
    label: 'Settings', 
    icon: 'settings', 
    href: '/settings', 
    roles: ['doctor', 'nurse', 'admin', 'patient', 'ayush_practitioner', 'medical_representative', 'receptionist'],
    priority: 98
  },
  { 
    id: 'help', 
    name: 'Help & Support', 
    label: 'Help & Support', 
    icon: 'help', 
    href: '/help', 
    roles: ['doctor', 'nurse', 'admin', 'patient', 'ayush_practitioner', 'medical_representative', 'receptionist'],
    priority: 99
  }
] as const;
