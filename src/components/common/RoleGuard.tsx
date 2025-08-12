import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { canAccessRoute, hasPermission, createRBAC } from '../../lib/rbac';
import type { UserRole } from '../../lib/rbac';
import { ROLE_PERMISSIONS } from '../../lib/constants';

interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  requiredPermission?: keyof typeof ROLE_PERMISSIONS.doctor;
  routeId?: string;
  fallback?: React.ReactNode;
  showAccessDenied?: boolean;
}

const RoleGuard: React.FC<RoleGuardProps> = ({
  children,
  allowedRoles,
  requiredPermission,
  routeId,
  fallback,
  showAccessDenied = true
}) => {
  const { profile } = useAuth();
  
  if (!profile) {
    return fallback || null;
  }

  const rbac = createRBAC(profile);
  let hasAccess = true;

  // Check role-based access
  if (allowedRoles && !allowedRoles.includes(profile.role as UserRole)) {
    hasAccess = false;
  }

  // Check permission-based access
  if (requiredPermission && !hasPermission(profile, requiredPermission)) {
    hasAccess = false;
  }

  // Check route-based access
  if (routeId && !canAccessRoute(profile, routeId)) {
    hasAccess = false;
  }

  if (!hasAccess) {
    if (fallback) {
      return <>{fallback}</>;
    }

    if (showAccessDenied) {
      return (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
          <div className="text-yellow-500 text-2xl mb-2">⚠️</div>
          <p className="text-yellow-800 text-sm">
            This feature is not available for your role: <span className="font-semibold capitalize">{profile.role?.replace('_', ' ')}</span>
          </p>
        </div>
      );
    }

    return null;
  }

  return <>{children}</>;
};

export default RoleGuard;

// Convenience components for common use cases
export const DoctorOnly: React.FC<{ children: React.ReactNode; fallback?: React.ReactNode }> = ({ children, fallback }) => (
  <RoleGuard allowedRoles={['doctor']} fallback={fallback}>
    {children}
  </RoleGuard>
);

export const AdminOnly: React.FC<{ children: React.ReactNode; fallback?: React.ReactNode }> = ({ children, fallback }) => (
  <RoleGuard allowedRoles={['admin']} fallback={fallback}>
    {children}
  </RoleGuard>
);

export const MedicalStaffOnly: React.FC<{ children: React.ReactNode; fallback?: React.ReactNode }> = ({ children, fallback }) => (
  <RoleGuard allowedRoles={['doctor', 'nurse', 'ayush_practitioner']} fallback={fallback}>
    {children}
  </RoleGuard>
);

export const PatientOnly: React.FC<{ children: React.ReactNode; fallback?: React.ReactNode }> = ({ children, fallback }) => (
  <RoleGuard allowedRoles={['patient']} fallback={fallback}>
    {children}
  </RoleGuard>
);

export const RequiresPrescriptionAccess: React.FC<{ children: React.ReactNode; fallback?: React.ReactNode }> = ({ children, fallback }) => (
  <RoleGuard requiredPermission="canCreatePrescriptions" fallback={fallback}>
    {children}
  </RoleGuard>
);

export const RequiresPatientManagement: React.FC<{ children: React.ReactNode; fallback?: React.ReactNode }> = ({ children, fallback }) => (
  <RoleGuard requiredPermission="canViewPatients" fallback={fallback}>
    {children}
  </RoleGuard>
);