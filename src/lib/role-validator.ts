import { NAVIGATION_ITEMS, ROLE_PERMISSIONS, USER_ROLES } from './constants';

// Complete role validation for production deployment
export const validateAllRoles = () => {
  const allRoles = USER_ROLES.map(r => r.value);
  
  console.log('🔍 COMPLETE ROLE VALIDATION FOR PRODUCTION');
  console.log('==========================================');
  
  // Test each role
  allRoles.forEach(role => {
    console.log(`\n👤 ROLE: ${role.toUpperCase()}`);
    
    // Check if role has permissions defined
    if (!ROLE_PERMISSIONS[role as keyof typeof ROLE_PERMISSIONS]) {
      console.error(`❌ CRITICAL: Role ${role} missing permissions definition`);
      return;
    }
    
    // Check navigation items for this role
    const roleNavItems = NAVIGATION_ITEMS.filter(item => item.roles.includes(role));
    console.log(`📋 Navigation items: ${roleNavItems.length} modules`);
    
    if (roleNavItems.length === 0) {
      console.error(`❌ CRITICAL: Role ${role} has NO navigation items`);
    } else {
      roleNavItems.forEach(item => {
        console.log(`  ✅ ${item.label} (${item.id})`);
      });
    }
    
    // Check permissions
    const perms = ROLE_PERMISSIONS[role as keyof typeof ROLE_PERMISSIONS];
    console.log(`🔐 Key permissions:`, {
      canViewPatients: perms.canViewPatients,
      canEditPatients: perms.canEditPatients,
      canCreatePrescriptions: perms.canCreatePrescriptions,
      canViewMedicalRecords: perms.canViewMedicalRecords
    });
  });
  
  console.log('\n🎯 VALIDATION COMPLETE');
  return true;
};

// Test specific role navigation
export const testRoleNavigation = (role: string) => {
  const items = NAVIGATION_ITEMS.filter(item => item.roles.includes(role));
  console.log(`🧪 Testing role: ${role}`);
  console.log(`📱 Available modules: ${items.length}`);
  items.forEach(item => console.log(`  - ${item.label}`));
  return items;
};