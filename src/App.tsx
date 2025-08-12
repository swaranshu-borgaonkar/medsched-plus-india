import { useAuth } from './hooks/useAuth';
import { useTheme } from './contexts/ThemeContext';
import Login from './components/auth/Login';
import Navigation from './components/common/Navigation';
import Header from './components/common/Header';
import { PageLoader } from './components/common/Spinner';
import Dashboard from './components/modules/dashboard';
import AppointmentList from './components/modules/appointments';
import PatientList from './components/modules/patients';
import HospitalManagement from './components/modules/hospitals';
import PharmacyHub from './components/modules/pharmacy';
import GovernmentSchemes from './components/modules/government';
import MedicalRepresentatives from './components/modules/representatives';
import DigitalSignatures from './components/modules/signatures';
import ReferralSystem from './components/modules/referrals';
import TelemedicineHub from './components/modules/telemedicine/TelemedicineHub';
import AIAssistant from './components/modules/ai';
import AdvancedAnalytics from './components/modules/analytics';

// Newly added modules for extended healthcare functionality
import DoctorManagement from './components/modules/doctors';
import PrescriptionManagement from './components/modules/prescriptions';
import MedicalRecords from './components/modules/records/MedicalRecords';
import ConsultationNotes from './components/modules/records/ConsultationNotes';
import LabReports from './components/modules/labs';
import InsuranceClaims from './components/modules/insurance';
import TreatmentPlans from './components/modules/plans';
import FamilyMembers from './components/modules/family';
import MedicalEquipment from './components/modules/equipment';
import StaffManagement from './components/modules/staff';
import ComplianceLogs from './components/modules/compliance';
import VaccinationRecords from './components/modules/vaccination';
import WaitlistManagement from './components/modules/waitlist/WaitlistManagement';
import NotificationCenter from './components/modules/notifications';
import PaymentManagement from './components/modules/payments';
import ProfileSettings from './components/modules/settings';
import HelpSupport from './components/modules/support';
import { canAccessRoute } from './lib/rbac';
import { useState } from 'react';

const App = () => {
  const { user, loading, error, profile } = useAuth();
  const { actualTheme } = useTheme();
  const [currentView, setCurrentView] = useState('dashboard');

  const renderCurrentView = () => {
    // Check if user has access to the current view
    if (currentView !== 'dashboard' && !canAccessRoute(profile, currentView)) {
      return (
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className={`border rounded-lg p-6 text-center ${
            actualTheme === 'dark' 
              ? 'bg-red-900/20 border-red-800' 
              : 'bg-red-50 border-red-200'
          }`}>
            <div className="text-red-500 text-4xl mb-4">🚫</div>
            <h2 className={`text-xl font-semibold mb-2 ${
              actualTheme === 'dark' ? 'text-red-400' : 'text-red-800'
            }`}>Access Denied</h2>
            <p className={`mb-4 ${
              actualTheme === 'dark' ? 'text-red-300' : 'text-red-600'
            }`}>
              You don't have permission to access this module with your current role: <span className="font-semibold capitalize">{profile?.role?.replace('_', ' ')}</span>
            </p>
            <button 
              onClick={() => setCurrentView('dashboard')}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      );
    }

    switch (currentView) {
      case 'dashboard':
        return <Dashboard setCurrentView={setCurrentView} />;
      case 'appointments':
        return <AppointmentList />;
      case 'patients':
        return <PatientList />;
      case 'hospitals':
        return <HospitalManagement />;
      case 'pharmacy':
        return <PharmacyHub />;
      case 'government':
        return <GovernmentSchemes />;
      case 'representatives':
        return <MedicalRepresentatives />;
      case 'signatures':
        return <DigitalSignatures />;
      case 'referrals':
        return <ReferralSystem />;
      case 'telemedicine':
        return <TelemedicineHub />;
      case 'ai-assistant':
        return <AIAssistant />;
      case 'analytics':
        return <AdvancedAnalytics />;
      case 'doctors':
        return <DoctorManagement />;
      case 'prescriptions':
        return <PrescriptionManagement />;
      case 'medical-records':
        return <MedicalRecords />;
      case 'consultation-notes':
        return <ConsultationNotes />;
      case 'lab-reports':
        return <LabReports />;
      case 'insurance':
        return <InsuranceClaims />;
      case 'treatment-plans':
        return <TreatmentPlans />;
      case 'family':
        return <FamilyMembers />;
      case 'equipment':
        return <MedicalEquipment />;
      case 'staff':
        return <StaffManagement />;
      case 'compliance':
        return <ComplianceLogs />;
      case 'vaccination':
        return <VaccinationRecords />;
      case 'waitlist':
        return <WaitlistManagement />;
      case 'notifications':
      case 'notification-center':
        return <NotificationCenter />;
      case 'payments':
        return <PaymentManagement />;
      case 'settings':
      case 'profile-settings':
        return <ProfileSettings />;
      case 'help':
      case 'help-support':
        return <HelpSupport />;
      default:
        return <Dashboard />;
    }
  };

  // Show loading spinner only during initial auth check, not during login process
  if (loading && !user) {
    return <PageLoader />;
  }

  return (
    <div className={`min-h-screen transition-colors duration-200 ${actualTheme === 'dark' ? 'dark bg-gray-900' : 'bg-gray-50'}`}>
      {!user ? (
        <Login />
      ) : (
        <div className="flex">
          <Navigation currentView={currentView} setCurrentView={setCurrentView} />
          <div className="flex-1">
            <Header currentView={currentView} setCurrentView={setCurrentView} />
            {renderCurrentView()}
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
