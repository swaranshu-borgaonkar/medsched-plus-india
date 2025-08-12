import { ROLE_PERMISSIONS, NAVIGATION_ITEMS } from './constants';
import type { UserProfile } from '../types/auth';

export type UserRole = 'doctor' | 'nurse' | 'admin' | 'patient' | 'ayush_practitioner' | 'medical_representative' | 'receptionist';

export class RoleBasedAccessControl {
  private userRole: UserRole | null;
  private userProfile: UserProfile | null;

  constructor(userProfile: UserProfile | null) {
    this.userProfile = userProfile;
    this.userRole = userProfile?.role as UserRole;
  }

  // Check if user has permission for a specific action
  hasPermission(permission: keyof typeof ROLE_PERMISSIONS.doctor): boolean {
    if (!this.userRole || !ROLE_PERMISSIONS[this.userRole]) {
      return false;
    }
    
    return ROLE_PERMISSIONS[this.userRole][permission] as boolean;
  }

  // Check if user can access a specific navigation item
  canAccessRoute(routeId: string): boolean {
    if (!this.userRole) return false;

    // Handle route aliases
    const actualRouteId = routeId === 'profile-settings' ? 'settings' : 
                         routeId === 'help-support' ? 'help' : routeId;

    const navItem = NAVIGATION_ITEMS.find(item => item.id === actualRouteId);
    if (!navItem) return false;

    return navItem.roles.includes(this.userRole);
  }

  // Get filtered navigation items for user's role
  getAccessibleNavItems() {
    return NAVIGATION_ITEMS
      .filter(item => this.userRole && item.roles.includes(this.userRole))
      .sort((a, b) => (a.priority || 999) - (b.priority || 999));
  }

  // Get role-specific dashboard content
  getDashboardContent() {
    const baseContent = {
      welcomeMessage: this.getWelcomeMessage(),
      quickActions: this.getQuickActions(),
      visibleStats: this.getVisibleStats(),
      featuredModules: this.getFeaturedModules()
    };

    return baseContent;
  }

  private getWelcomeMessage(): string {
    const name = this.userProfile?.first_name || 'User';
    
    switch (this.userRole) {
      case 'doctor':
        return `Dr. ${name}, manage your practice with excellence`;
      case 'nurse':
        return `${name}, coordinate patient care efficiently`;
      case 'admin':
        return `${name}, oversee your healthcare facility`;
      case 'patient':
        return `${name}, manage your health journey`;
      case 'ayush_practitioner':
        return `${name}, provide holistic AYUSH care`;
      case 'medical_representative':
        return `${name}, connect with healthcare professionals`;
      case 'receptionist':
        return `${name}, manage patient interactions smoothly`;
      default:
        return `Welcome, ${name}`;
    }
  }

  private getQuickActions() {
    if (!this.userRole) return [];

    const actions = {
      doctor: [
        { id: 'new-appointment', label: 'New Appointment', icon: 'calendar', route: 'appointments' },
        { id: 'create-prescription', label: 'Create Prescription', icon: 'pill', route: 'prescriptions' },
        { id: 'view-patients', label: 'View Patients', icon: 'users', route: 'patients' },
        { id: 'telemedicine', label: 'Start Consultation', icon: 'video', route: 'telemedicine' }
      ],
      nurse: [
        { id: 'patient-care', label: 'Patient Care', icon: 'heart', route: 'patients' },
        { id: 'medication-admin', label: 'Medication Admin', icon: 'pill', route: 'prescriptions' },
        { id: 'vital-signs', label: 'Record Vitals', icon: 'activity', route: 'medical-records' },
        { id: 'appointments', label: 'View Schedule', icon: 'calendar', route: 'appointments' }
      ],
      admin: [
        { id: 'user-management', label: 'Manage Users', icon: 'users', route: 'staff' },
        { id: 'analytics', label: 'View Analytics', icon: 'bar-chart', route: 'analytics' },
        { id: 'system-settings', label: 'System Settings', icon: 'settings', route: 'settings' },
        { id: 'compliance', label: 'Compliance', icon: 'shield', route: 'compliance' }
      ],
      patient: [
        { id: 'book-appointment', label: 'Book Appointment', icon: 'calendar', route: 'appointments' },
        { id: 'view-records', label: 'My Records', icon: 'file-text', route: 'medical-records' },
        { id: 'family-members', label: 'Family Members', icon: 'users', route: 'family' },
        { id: 'telemedicine', label: 'Video Consultation', icon: 'video', route: 'telemedicine' }
      ],
      ayush_practitioner: [
        { id: 'ayush-consultation', label: 'AYUSH Consultation', icon: 'leaf', route: 'appointments' },
        { id: 'herbal-prescription', label: 'Herbal Prescription', icon: 'pill', route: 'prescriptions' },
        { id: 'treatment-plans', label: 'Treatment Plans', icon: 'clipboard', route: 'treatment-plans' },
        { id: 'patient-records', label: 'Patient Records', icon: 'file-text', route: 'medical-records' }
      ],
      medical_representative: [
        { id: 'doctor-visits', label: 'Doctor Visits', icon: 'users', route: 'representatives' },
        { id: 'product-info', label: 'Product Information', icon: 'info', route: 'representatives' },
        { id: 'sample-tracking', label: 'Sample Tracking', icon: 'package', route: 'representatives' },
        { id: 'reports', label: 'Activity Reports', icon: 'bar-chart', route: 'representatives' }
      ],
      receptionist: [
        { id: 'patient-registration', label: 'Patient Registration', icon: 'user-plus', route: 'patients' },
        { id: 'appointment-scheduling', label: 'Schedule Appointment', icon: 'calendar', route: 'appointments' },
        { id: 'payment-processing', label: 'Process Payment', icon: 'credit-card', route: 'payments' },
        { id: 'waitlist-management', label: 'Manage Waitlist', icon: 'clock', route: 'waitlist' }
      ]
    };

    return actions[this.userRole] || [];
  }

  private getVisibleStats() {
    if (!this.userRole) return [];

    const stats = {
      doctor: ['appointments', 'patients', 'revenue', 'consultations'],
      nurse: ['patients', 'appointments', 'medications', 'vitals'],
      admin: ['users', 'revenue', 'facilities', 'compliance'],
      patient: ['appointments', 'medications', 'reports', 'family'],
      ayush_practitioner: ['appointments', 'patients', 'treatments', 'herbs'],
      medical_representative: ['visits', 'samples', 'doctors', 'products'],
      receptionist: ['appointments', 'patients', 'payments', 'waitlist']
    };

    return stats[this.userRole] || [];
  }

  private getFeaturedModules() {
    if (!this.userRole) return [];

    const modules = {
      doctor: ['appointments', 'prescriptions', 'telemedicine', 'analytics'],
      nurse: ['patients', 'medical-records', 'appointments', 'pharmacy'],
      admin: ['analytics', 'staff', 'compliance', 'hospitals'],
      patient: ['appointments', 'medical-records', 'telemedicine', 'family'],
      ayush_practitioner: ['appointments', 'prescriptions', 'treatment-plans', 'telemedicine'],
      medical_representative: ['representatives', 'notifications', 'help'],
      receptionist: ['appointments', 'patients', 'payments', 'waitlist']
    };

    return modules[this.userRole] || [];
  }

  // Check if user is in a specific role group
  isInRoleGroup(group: 'medical' | 'admin' | 'patient' | 'support'): boolean {
    if (!this.userRole) return false;

    const roleGroups = {
      medical: ['doctor', 'nurse', 'ayush_practitioner'],
      admin: ['admin'],
      patient: ['patient'],
      support: ['receptionist', 'medical_representative']
    };

    return roleGroups[group].includes(this.userRole);
  }

  // Get role display information
  getRoleDisplayInfo() {
    if (!this.userRole) return { name: 'Unknown', color: 'gray', icon: 'user' };

    const roleInfo = {
      doctor: { name: 'Doctor', color: 'blue', icon: 'stethoscope' },
      nurse: { name: 'Nurse', color: 'green', icon: 'heart' },
      admin: { name: 'Administrator', color: 'purple', icon: 'shield' },
      patient: { name: 'Patient', color: 'teal', icon: 'user' },
      ayush_practitioner: { name: 'AYUSH Practitioner', color: 'orange', icon: 'leaf' },
      medical_representative: { name: 'Medical Rep', color: 'indigo', icon: 'briefcase' },
      receptionist: { name: 'Receptionist', color: 'pink', icon: 'phone' }
    };

    return roleInfo[this.userRole] || { name: 'User', color: 'gray', icon: 'user' };
  }
}

// Utility functions for easy access
export const createRBAC = (userProfile: UserProfile | null) => new RoleBasedAccessControl(userProfile);

export const hasPermission = (userProfile: UserProfile | null, permission: keyof typeof ROLE_PERMISSIONS.doctor): boolean => {
  return createRBAC(userProfile).hasPermission(permission);
};

export const canAccessRoute = (userProfile: UserProfile | null, routeId: string): boolean => {
  return createRBAC(userProfile).canAccessRoute(routeId);
};

export const getAccessibleNavItems = (userProfile: UserProfile | null) => {
  return createRBAC(userProfile).getAccessibleNavItems();
};