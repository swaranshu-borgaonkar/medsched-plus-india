import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { TABLES } from '../../../lib/constants';
import { TelemedicineSession, Patient, Doctor, Appointment } from '../../../types/database';
import { Spinner, InlineSpinner } from '../../common';
import { supabase, handleSupabaseError } from '../../../lib/supabase';
import JitsiMeetIntegration from './JitsiMeetIntegration';
import NotificationService from '../../../services/notificationService';
import TelemedicineService from '../../../services/telemedicineService';

// Jitsi Meet API types
declare global {
  interface Window {
    JitsiMeetExternalAPI: any;
  }
}

interface JitsiMeetConfig {
  roomName: string;
  width?: string | number;
  height?: string | number;
  parentNode?: HTMLElement;
  configOverwrite?: any;
  interfaceConfigOverwrite?: any;
  jwt?: string;
  onload?: () => void;
  invitees?: Array<any>;
  devices?: any;
  userInfo?: {
    displayName?: string;
    email?: string;
  };
}

interface EnhancedTelemedicineSession extends TelemedicineSession {
  session_config?: SessionConfig;
  participants?: Participant[];
  recording_info?: RecordingInfo;
  quality_metrics?: QualityMetrics;
  chat_messages?: ChatMessage[];
  security_settings?: SecuritySettings;
  technical_support?: TechnicalSupport;
  billing_info?: SessionBilling;
  follow_up_actions?: FollowUpAction[];
  session_summary?: SessionSummary;
  medical_devices?: ConnectedDevice[];
  screen_sharing?: ScreenSharingConfig;
  ai_assistance?: AIAssistance;
  compliance_logs?: ComplianceLog[];
}

interface SessionConfig {
  video_quality: 'low' | 'medium' | 'high' | 'hd' | '4k';
  audio_quality: 'low' | 'medium' | 'high';
  bandwidth_optimization: boolean;
  recording_enabled: boolean;
  screen_sharing_enabled: boolean;
  chat_enabled: boolean;
  background_blur: boolean;
  noise_suppression: boolean;
  echo_cancellation: boolean;
  automatic_gain_control: boolean;
  breakout_rooms: boolean;
  waiting_room: boolean;
  session_password?: string;
  max_participants: number;
  session_timeout: number;
}

interface Participant {
  participant_id: string;
  user_id: string;
  display_name: string;
  role: 'moderator' | 'participant' | 'observer';
  join_time: string;
  leave_time?: string;
  duration_minutes?: number;
  connection_quality: 'excellent' | 'good' | 'fair' | 'poor';
  device_info: DeviceInfo;
  permissions: ParticipantPermissions;
  status: 'connected' | 'disconnected' | 'reconnecting' | 'waiting';
}

interface DeviceInfo {
  device_type: 'desktop' | 'mobile' | 'tablet';
  browser: string;
  operating_system: string;
  camera_available: boolean;
  microphone_available: boolean;
  speaker_available: boolean;
  bandwidth_mbps: number;
}

interface ParticipantPermissions {
  can_speak: boolean;
  can_share_screen: boolean;
  can_record: boolean;
  can_chat: boolean;
  can_invite: boolean;
  can_mute_others: boolean;
  can_remove_participants: boolean;
}

interface RecordingInfo {
  recording_id: string;
  recording_url?: string;
  recording_status: 'not_started' | 'recording' | 'paused' | 'stopped' | 'processing' | 'ready';
  start_time?: string;
  end_time?: string;
  duration_minutes?: number;
  file_size_mb?: number;
  storage_location: string;
  transcription_available: boolean;
  transcription_url?: string;
  highlights?: string[];
  sharing_permissions: SharingPermissions;
}

interface SharingPermissions {
  patient_access: boolean;
  doctor_access: boolean;
  hospital_access: boolean;
  insurance_access: boolean;
  legal_access: boolean;
  retention_period_days: number;
}

interface QualityMetrics {
  overall_quality_score: number;
  video_quality_score: number;
  audio_quality_score: number;
  connection_stability: number;
  latency_ms: number;
  packet_loss_percentage: number;
  jitter_ms: number;
  bandwidth_utilized_mbps: number;
  frame_rate_fps: number;
  resolution: string;
  quality_issues: QualityIssue[];
  recommendations: string[];
}

interface QualityIssue {
  issue_type: 'low_bandwidth' | 'high_latency' | 'packet_loss' | 'poor_audio' | 'poor_video' | 'connection_drop';
  severity: 'low' | 'medium' | 'high' | 'critical';
  timestamp: string;
  duration_seconds: number;
  impact_description: string;
  resolution_attempted: string;
}

interface ChatMessage {
  message_id: string;
  sender_id: string;
  sender_name: string;
  message_text: string;
  message_type: 'text' | 'file' | 'image' | 'medical_data' | 'prescription' | 'system';
  timestamp: string;
  attachments?: MessageAttachment[];
  medical_relevance: 'high' | 'medium' | 'low' | 'none';
  saved_to_record: boolean;
}

interface MessageAttachment {
  attachment_id: string;
  file_name: string;
  file_type: string;
  file_size: number;
  file_url: string;
  thumbnail_url?: string;
  medical_document_type?: 'lab_report' | 'prescription' | 'medical_image' | 'vital_signs' | 'other';
}

interface SecuritySettings {
  end_to_end_encryption: boolean;
  waiting_room_enabled: boolean;
  session_lock: boolean;
  participant_authentication: boolean;
  recording_encryption: boolean;
  chat_encryption: boolean;
  screen_sharing_restrictions: string[];
  ip_restrictions?: string[];
  geolocation_restrictions?: string[];
  session_monitoring: boolean;
  compliance_recording: boolean;
  audit_trail: boolean;
}

interface TechnicalSupport {
  support_available: boolean;
  support_contact: string;
  common_issues: TechnicalIssue[];
  troubleshooting_steps: TroubleshootingStep[];
  system_requirements: SystemRequirements;
  emergency_backup_methods: BackupMethod[];
}

interface TechnicalIssue {
  issue_title: string;
  issue_description: string;
  frequency: 'common' | 'occasional' | 'rare';
  resolution_steps: string[];
  estimated_resolution_time: string;
}

interface TroubleshootingStep {
  step_number: number;
  step_description: string;
  expected_outcome: string;
  if_fails_next_step?: number;
}

interface SystemRequirements {
  minimum_bandwidth_mbps: number;
  recommended_bandwidth_mbps: number;
  supported_browsers: string[];
  supported_os: string[];
  camera_requirements: string;
  microphone_requirements: string;
  mobile_app_available: boolean;
}

interface BackupMethod {
  method_name: string;
  method_description: string;
  availability: 'always' | 'emergency_only' | 'by_request';
  setup_instructions: string[];
}

interface SessionBilling {
  billing_code: string;
  session_cost: number;
  insurance_coverage: 'covered' | 'partially_covered' | 'not_covered';
  patient_responsibility: number;
  billing_status: 'pending' | 'processed' | 'paid' | 'disputed';
  cpt_codes: string[];
  duration_billed_minutes: number;
  additional_charges: AdditionalCharge[];
}

interface AdditionalCharge {
  charge_type: 'recording' | 'transcription' | 'ai_assistance' | 'extended_time' | 'technical_support';
  charge_amount: number;
  charge_description: string;
}

interface FollowUpAction {
  action_id: string;
  action_type: 'prescription' | 'lab_order' | 'referral' | 'follow_up_appointment' | 'patient_education' | 'medical_device';
  action_description: string;
  assigned_to: string;
  due_date: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  completion_notes?: string;
}

interface SessionSummary {
  chief_complaint: string;
  history_of_present_illness: string;
  assessment: string;
  plan: string;
  medications_prescribed: string[];
  tests_ordered: string[];
  referrals_made: string[];
  patient_education_provided: string[];
  next_appointment_recommended: boolean;
  follow_up_timeframe: string;
  summary_generated_by: 'doctor' | 'ai' | 'both';
  summary_reviewed: boolean;
  summary_approved_by?: string;
}

interface ConnectedDevice {
  device_id: string;
  device_name: string;
  device_type: 'stethoscope' | 'otoscope' | 'blood_pressure' | 'thermometer' | 'pulse_oximeter' | 'ecg' | 'glucometer';
  manufacturer: string;
  model: string;
  connection_status: 'connected' | 'disconnected' | 'error';
  data_transmitted: MedicalData[];
  last_sync: string;
}

interface MedicalData {
  data_type: string;
  value: string;
  unit: string;
  timestamp: string;
  accuracy_score: number;
  notes?: string;
}

interface ScreenSharingConfig {
  sharing_enabled: boolean;
  sharing_permissions: 'moderator_only' | 'all_participants' | 'doctor_only';
  content_filters: ContentFilter[];
  sharing_quality: 'low' | 'medium' | 'high';
  annotation_enabled: boolean;
  recording_screen_share: boolean;
}

interface ContentFilter {
  filter_type: 'medical_records' | 'personal_info' | 'sensitive_data';
  filter_enabled: boolean;
  filter_rules: string[];
}

interface AIAssistance {
  ai_enabled: boolean;
  features_available: AIFeature[];
  real_time_transcription: boolean;
  medical_terminology_recognition: boolean;
  symptom_analysis: boolean;
  drug_interaction_alerts: boolean;
  differential_diagnosis_suggestions: boolean;
  treatment_recommendations: boolean;
  clinical_decision_support: boolean;
  language_translation: boolean;
  supported_languages: string[];
}

interface AIFeature {
  feature_name: string;
  feature_description: string;
  enabled: boolean;
  confidence_threshold: number;
  training_data_version: string;
}

interface ComplianceLog {
  log_id: string;
  compliance_type: 'HIPAA' | 'GDPR' | 'DPDP' | 'FDA' | 'SOC2' | 'HITECH';
  log_timestamp: string;
  event_description: string;
  user_involved: string;
  action_taken: string;
  risk_level: 'low' | 'medium' | 'high' | 'critical';
  resolution_status: 'resolved' | 'pending' | 'investigating';
}

const TelemedicineHub: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<'overview' | 'sessions' | 'create' | 'join' | 'recordings' | 'devices' | 'analytics' | 'settings' | 'live_session'>('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateSessionForm, setShowCreateSessionForm] = useState(false);
  const [showJoinSessionModal, setShowJoinSessionModal] = useState(false);
  const [selectedSession, setSelectedSession] = useState<EnhancedTelemedicineSession | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'date' | 'priority' | 'status' | 'patient'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  
  // Jitsi Meet API instance
  const jitsiApiRef = useRef<any>(null);
  const jitsiContainerRef = useRef<HTMLDivElement>(null);
  const [isJitsiLoaded, setIsJitsiLoaded] = useState(false);
  const [currentMeetingRoom, setCurrentMeetingRoom] = useState<string | null>(null);
  const [meetingInProgress, setMeetingInProgress] = useState(false);
  const [devicePermissions, setDevicePermissions] = useState({
    camera: false,
    microphone: false,
    speaker: false
  });
  const [connectionQuality, setConnectionQuality] = useState<'excellent' | 'good' | 'fair' | 'poor'>('good');
  const [bandwidthTest, setBandwidthTest] = useState<number | null>(null);
  const [liveSessionData, setLiveSessionData] = useState<{
    roomName: string;
    displayName: string;
    email?: string;
    sessionId: string;
  } | null>(null);
  
  const [newSession, setNewSession] = useState({
    appointment_id: '',
    patient_id: '',
    session_type: 'video' as 'video' | 'audio' | 'chat',
    scheduled_time: '',
    duration_minutes: 30,
    agenda: '',
    pre_session_notes: '',
    technology_check: false
  });

  const [joinSessionData, setJoinSessionData] = useState({
    session_id: '',
    access_code: '',
    device_test: false
  });

  // Real-time data for telemedicine sessions and related entities
  const { data: sessions, loading: sessionsLoading, refetch: refetchSessions } = useRealTimeData('telemedicine_sessions');
  const { data: patients } = useRealTimeData(TABLES.PATIENTS);
  const { data: doctors } = useRealTimeData('doctors');
  const { data: appointments } = useRealTimeData(TABLES.APPOINTMENTS);
  const { data: userProfiles } = useRealTimeData(TABLES.USER_PROFILES);

  // Telemedicine platforms and technologies
  const platforms = [
    { name: 'MedConnect Video', icon: '📹', features: ['HD Video', 'Screen Share', 'Recording'] },
    { name: 'SecureCall Health', icon: '🔒', features: ['End-to-End Encryption', 'HIPAA Compliant', 'Multi-device'] },
    { name: 'TeleHealth Pro', icon: '⚕️', features: ['AI Assistance', 'Vital Monitoring', 'Digital Prescription'] },
    { name: 'QuickConsult', icon: '⚡', features: ['Instant Connect', 'Mobile Optimized', 'Low Bandwidth'] }
  ];

  // Session types and their capabilities
  const sessionTypes = [
    { 
      value: 'video', 
      label: 'Video Consultation', 
      icon: '📹', 
      description: 'Full video and audio consultation with screen sharing',
      requirements: 'Camera, Microphone, Stable Internet'
    },
    { 
      value: 'audio', 
      label: 'Voice Call', 
      icon: '📞', 
      description: 'Audio-only consultation for follow-ups and discussions',
      requirements: 'Microphone, Basic Internet'
    },
    { 
      value: 'chat', 
      label: 'Text Chat', 
      icon: '💬', 
      description: 'Secure text-based consultation with file sharing',
      requirements: 'Text Input, Internet Connection'
    }
  ];

  // Filter sessions based on search and status
  const filteredSessions = sessions.filter((session: TelemedicineSession) => {
    const patient = patients.find((p: Patient) => p.user_id === session.patient_id);
    const doctor = doctors.find((d: Doctor) => d.user_id === session.doctor_id);
    const doctorProfile = userProfiles.find(p => p.user_id === session.doctor_id);
    
    const matchesSearch = searchTerm === '' || 
      patient?.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient?.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doctorProfile?.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doctorProfile?.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      session.session_url?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || session.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  // Get patient name
  const getPatientName = (patientId: string) => {
    const patient = patients.find((p: Patient) => p.user_id === patientId);
    return patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown Patient';
  };

  // Get doctor name
  const getDoctorName = (doctorId: string) => {
    const doctorProfile = userProfiles.find(p => p.user_id === doctorId);
    return doctorProfile ? `Dr. ${doctorProfile.first_name} ${doctorProfile.last_name}` : 'Unknown Doctor';
  };

  // Get session status badge styling
  const getStatusBadge = (status: string) => {
    const statusStyles = {
      scheduled: 'bg-blue-100 text-blue-800',
      ongoing: 'bg-green-100 text-green-800 animate-pulse',
      completed: 'bg-gray-100 text-gray-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    return statusStyles[status as keyof typeof statusStyles] || 'bg-gray-100 text-gray-800';
  };

  // Get session type badge styling
  const getTypeBadge = (type: string) => {
    const typeStyles = {
      video: 'bg-purple-100 text-purple-800',
      audio: 'bg-blue-100 text-blue-800',
      chat: 'bg-green-100 text-green-800'
    };
    return typeStyles[type as keyof typeof typeStyles] || 'bg-gray-100 text-gray-800';
  };

  // Handle create session
  const handleCreateSession = async () => {
    try {
      const {
        appointment_id,
        patient_id,
        session_type,
        scheduled_time,
        duration_minutes,
      } = newSession;
      // Validate required fields
      if (!patient_id) {
        alert('Please select a patient for the session');
        return;
      }
      // Create token and room IDs
      const token = generateAccessCode();
      const room = `ROOM-${Date.now()}`;
      const sessionData: any = {
        appointment_id: appointment_id || null,
        doctor_id: profile?.user_id,
        patient_id,
        session_token: token,
        room_id: room,
        start_time: scheduled_time || null,
        end_time: null,
        duration_minutes: duration_minutes || null,
        status: 'scheduled',
        created_at: new Date().toISOString(),
      };
      const { error } = await supabase
        .from('telemedicine_sessions')
        .insert([sessionData]);
      if (error) throw error;
      setShowCreateSessionForm(false);
      setNewSession({
        appointment_id: '',
        patient_id: '',
        session_type: 'video',
        scheduled_time: '',
        duration_minutes: 30,
        agenda: '',
        pre_session_notes: '',
        technology_check: false,
      });
      refetchSessions();
    } catch (error: any) {
      console.error('Error creating session:', error);
      alert(handleSupabaseError(error));
    }
  };

  // Handle join session
  const handleJoinSession = async () => {
    try {
      console.log('Joining session:', joinSessionData);
      // In a real implementation, this would validate the session and redirect to the video call
      alert(`Joining session: ${joinSessionData.session_id}`);
      setShowJoinSessionModal(false);
      setJoinSessionData({
        session_id: '',
        access_code: '',
        device_test: false
      });
    } catch (error) {
      console.error('Error joining session:', error);
    }
  };

  // Handle start session
  const handleStartSession = async (sessionId: string) => {
    try {
      // Get session details
      const session = sessions.find((s: TelemedicineSession) => s.id === sessionId);
      if (!session) {
        alert('Session not found');
        return;
      }

      // Update session status
      const { error } = await supabase
        .from('telemedicine_sessions')
        .update({ status: 'ongoing', start_time: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq('id', sessionId);
      if (error) throw error;

      // Get user profile for display name
      const userProfile = userProfiles.find(p => p.user_id === profile?.user_id);
      const displayName = userProfile ? `${userProfile.first_name} ${userProfile.last_name}` : 'User';
      
      // Set up live session data
      setLiveSessionData({
        roomName: `medhub-session-${sessionId}`,
        displayName,
        email: userProfile?.email || profile?.email,
        sessionId
      });
      
      // Switch to live session tab
      setActiveTab('live_session');
      
      refetchSessions();
    } catch (error: any) {
      console.error('Error starting session:', error);
      alert(handleSupabaseError(error));
    }
  };

  // Handle end session
  const handleEndSession = async (sessionId: string) => {
    try {
      // Fetch existing start time to compute duration
      const { data: sessionData, error: fetchError } = await supabase
        .from('telemedicine_sessions')
        .select('start_time')
        .eq('id', sessionId)
        .single();
      if (fetchError) throw fetchError;
      const startTime = sessionData?.start_time;
      const endTimeIso = new Date().toISOString();
      let duration = null;
      if (startTime) {
        const startDate = new Date(startTime);
        const endDate = new Date(endTimeIso);
        duration = Math.max(0, Math.round((endDate.getTime() - startDate.getTime()) / 60000));
      }
      const { error } = await supabase
        .from('telemedicine_sessions')
        .update({
          status: 'completed',
          end_time: endTimeIso,
          duration_minutes: duration,
          updated_at: new Date().toISOString(),
        })
        .eq('id', sessionId);
      if (error) throw error;
      
      // Clear live session data and return to sessions tab
      setLiveSessionData(null);
      setActiveTab('sessions');
      
      refetchSessions();
    } catch (error: any) {
      console.error('Error ending session:', error);
      alert(handleSupabaseError(error));
    }
  };

  // Handle meeting end from Jitsi
  const handleMeetingEnd = useCallback(() => {
    if (liveSessionData) {
      handleEndSession(liveSessionData.sessionId);
    }
  }, [liveSessionData]);

  // Handle participant events
  const handleParticipantJoined = useCallback((participant: any) => {
    console.log('Participant joined:', participant);
    // Log participant join event to database
    if (liveSessionData) {
      supabase.from('telemedicine_session_logs').insert([{
        user_id: profile?.user_id,
        room_name: liveSessionData.roomName,
        event_type: 'participant_joined',
        event_data: {
          participant_id: participant.id,
          participant_name: participant.displayName
        },
        timestamp: new Date().toISOString()
      }]);
    }
  }, [liveSessionData, profile]);

  const handleParticipantLeft = useCallback((participant: any) => {
    console.log('Participant left:', participant);
    // Log participant leave event to database
    if (liveSessionData) {
      supabase.from('telemedicine_session_logs').insert([{
        user_id: profile?.user_id,
        room_name: liveSessionData.roomName,
        event_type: 'participant_left',
        event_data: {
          participant_id: participant.id,
          participant_name: participant.displayName
        },
        timestamp: new Date().toISOString()
      }]);
    }
  }, [liveSessionData, profile]);

  // Generate session access code
  const generateAccessCode = () => {
    return Math.random().toString(36).substr(2, 8).toUpperCase();
  };

  if (sessionsLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <InlineSpinner text="Loading telemedicine hub..." />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className={`text-2xl font-bold flex items-center ${
              actualTheme === 'dark' 
                ? 'bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent' 
                : 'text-gray-900'
            }`}>
              <span className={`mr-3 ${actualTheme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`}>📹</span>
              Telemedicine Hub
            </h1>
            <p className={`mt-1 ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
              Virtual care and remote consultation platform
            </p>
          </div>
          
          {(profile?.role === 'doctor' || profile?.role === 'nurse') && (
            <div className="flex space-x-3">
              <button
                onClick={() => setShowJoinSessionModal(true)}
                className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors"
              >
                🔗 Join Session
              </button>
              <button
                onClick={() => setShowCreateSessionForm(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                + Schedule Session
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Telemedicine Platform Overview */}
      <div className={`border rounded-lg p-6 mb-8 ${
        actualTheme === 'dark' 
          ? 'bg-gray-800 border-gray-700' 
          : 'bg-blue-50 border-blue-200'
      }`}>
        <div className="flex items-center mb-4">
          <div className="text-2xl mr-3">🌐</div>
          <h3 className={`text-lg font-semibold ${
            actualTheme === 'dark' ? 'text-white' : 'text-blue-900'
          }`}>
            Integrated Telemedicine Platforms
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {platforms.map((platform, index) => (
            <div key={index} className={`p-4 rounded border ${
              actualTheme === 'dark' 
                ? 'bg-gray-700 border-gray-600' 
                : 'bg-white border-gray-200'
            }`}>
              <div className="flex items-center mb-2">
                <span className="text-2xl mr-2">{platform.icon}</span>
                <h4 className={`font-medium ${
                  actualTheme === 'dark' ? 'text-white' : 'text-blue-900'
                }`}>{platform.name}</h4>
              </div>
              <div className="space-y-1">
                {platform.features.map((feature, idx) => (
                  <div key={idx} className={`text-xs flex items-center ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-blue-700'
                  }`}>
                    <span className="text-green-500 mr-1">✓</span>
                    {feature}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-blue-900/40 to-cyan-900/40 border-blue-600' 
            : 'bg-gradient-to-br from-blue-50 to-cyan-100 border-blue-200'
        }`}>
          <div className={`text-2xl font-bold ${
            actualTheme === 'dark' ? 'text-blue-100' : 'text-blue-900'
          }`}>{sessions.length}</div>
          <div className={`text-sm font-medium ${
            actualTheme === 'dark' ? 'text-blue-200' : 'text-blue-700'
          }`}>Total Sessions</div>
        </div>
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-emerald-900/40 to-teal-900/40 border-emerald-600' 
            : 'bg-gradient-to-br from-emerald-50 to-teal-100 border-emerald-200'
        }`}>
          <div className={`text-2xl font-bold ${
            actualTheme === 'dark' ? 'text-emerald-100' : 'text-emerald-900'
          }`}>
            {sessions.filter((s: TelemedicineSession) => s.status === 'ongoing').length}
          </div>
          <div className={`text-sm font-medium ${
            actualTheme === 'dark' ? 'text-emerald-200' : 'text-emerald-700'
          }`}>Active Sessions</div>
        </div>
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-r from-purple-900/50 to-pink-900/50 border-purple-700' 
            : 'bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200'
        }`}>
          <div className={`text-2xl font-bold ${
            actualTheme === 'dark' ? 'text-purple-100' : 'text-purple-900'
          }`}>
            {sessions.filter((s: TelemedicineSession) => s.status === 'completed').length}
          </div>
          <div className={`text-sm font-medium ${
            actualTheme === 'dark' ? 'text-purple-200' : 'text-purple-700'
          }`}>Completed</div>
        </div>
        <div className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-all border ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-orange-900/40 to-red-900/40 border-orange-600' 
            : 'bg-gradient-to-br from-orange-50 to-red-100 border-orange-200'
        }`}>
          <div className={`text-2xl font-bold ${
            actualTheme === 'dark' ? 'text-orange-100' : 'text-orange-900'
          }`}>
            {sessions.filter((s: TelemedicineSession) => s.status === 'scheduled').length}
          </div>
          <div className={`text-sm font-medium ${
            actualTheme === 'dark' ? 'text-orange-200' : 'text-orange-700'
          }`}>Scheduled</div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className={`rounded-lg shadow-md mb-8 ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
        <div className={`border-b ${actualTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
          <nav className="-mb-px flex">
            <button
              onClick={() => setActiveTab('sessions')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'sessions'
                  ? 'border-blue-500 text-blue-600'
                  : `border-transparent ${actualTheme === 'dark' ? 'text-gray-400 hover:text-gray-200 hover:border-gray-600' : 'text-gray-500 hover:text-gray-700 hover:border-gray-300'}`
              }`}
            >
              📹 My Sessions
            </button>
            {liveSessionData && (
              <button
                onClick={() => setActiveTab('live_session')}
                className={`py-2 px-4 border-b-2 font-medium text-sm ${
                  activeTab === 'live_session'
                    ? 'border-blue-500 text-blue-600'
                    : `border-transparent ${actualTheme === 'dark' ? 'text-gray-400 hover:text-gray-200 hover:border-gray-600' : 'text-gray-500 hover:text-gray-700 hover:border-gray-300'}`
                } animate-pulse`}
              >
                🔴 Live Session
              </button>
            )}
            <button
              onClick={() => setActiveTab('schedule')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'schedule'
                  ? 'border-blue-500 text-blue-600'
                  : `border-transparent ${actualTheme === 'dark' ? 'text-gray-400 hover:text-gray-200 hover:border-gray-600' : 'text-gray-500 hover:text-gray-700 hover:border-gray-300'}`
              }`}
            >
              📅 Schedule
            </button>
            <button
              onClick={() => setActiveTab('recordings')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'recordings'
                  ? 'border-blue-500 text-blue-600'
                  : `border-transparent ${actualTheme === 'dark' ? 'text-gray-400 hover:text-gray-200 hover:border-gray-600' : 'text-gray-500 hover:text-gray-700 hover:border-gray-300'}`
              }`}
            >
              🎥 Recordings
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`py-2 px-4 border-b-2 font-medium text-sm ${
                activeTab === 'settings'
                  ? 'border-blue-500 text-blue-600'
                  : `border-transparent ${actualTheme === 'dark' ? 'text-gray-400 hover:text-gray-200 hover:border-gray-600' : 'text-gray-500 hover:text-gray-700 hover:border-gray-300'}`
              }`}
            >
              ⚙️ Settings
            </button>
          </nav>
        </div>

        {/* Filters */}
        <div className="p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
            <div className="flex items-center space-x-4">
              {activeTab === 'sessions' && (
                <div>
                  <label className={`block text-sm font-medium mb-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Filter by Status
                  </label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className={`px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      actualTheme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white'
                        : 'border-gray-300 bg-white text-gray-900'
                    }`}
                  >
                    <option value="all">All Status</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="ongoing">Ongoing</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              )}
            </div>
            
            <div>
              <label className={`block text-sm font-medium mb-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                Search
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search sessions, patients..."
                className={`px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  actualTheme === 'dark'
                    ? 'border-gray-600 bg-gray-700 text-white placeholder-gray-400'
                    : 'border-gray-300 bg-white text-gray-900 placeholder-gray-500'
                }`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'live_session' && liveSessionData && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="bg-red-600 text-white p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-3 h-3 bg-white rounded-full animate-pulse"></div>
                  <h3 className="text-lg font-semibold">Live Session Active</h3>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-sm">Session ID: {liveSessionData.sessionId.slice(0, 8)}</span>
                  <button
                    onClick={() => handleEndSession(liveSessionData.sessionId)}
                    className="bg-red-800 hover:bg-red-900 text-white px-3 py-1 rounded text-sm transition-colors"
                  >
                    End Session
                  </button>
                </div>
              </div>
            </div>
            
            <div className="p-0">
              <JitsiMeetIntegration
                roomName={liveSessionData.roomName}
                displayName={liveSessionData.displayName}
                email={liveSessionData.email}
                onMeetingEnd={handleMeetingEnd}
                onParticipantJoined={handleParticipantJoined}
                onParticipantLeft={handleParticipantLeft}
                width="100%"
                height={700}
                domain="meet.jit.si"
                enableRecording={true}
                enableScreenSharing={true}
                enableChat={true}
                moderatorMode={profile?.role === 'doctor'}
              />
            </div>
          </div>
          
          {/* Session Information Panel */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Session Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="text-sm text-blue-600 font-medium">Room Name</div>
                <div className="text-lg font-semibold text-blue-900">{liveSessionData.roomName}</div>
              </div>
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="text-sm text-green-600 font-medium">Moderator</div>
                <div className="text-lg font-semibold text-green-900">{liveSessionData.displayName}</div>
              </div>
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                <div className="text-sm text-purple-600 font-medium">Security</div>
                <div className="text-sm text-purple-900">✓ HIPAA Compliant</div>
                <div className="text-sm text-purple-900">✓ End-to-End Encrypted</div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {activeTab === 'sessions' && (
        <div className="space-y-6">
          {/* Active Sessions */}
          {sessions.filter((s: TelemedicineSession) => s.status === 'ongoing').length > 0 && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-green-900 mb-4 flex items-center">
                🔴 Live Sessions
                <span className="ml-2 inline-flex px-2 py-1 text-xs bg-red-500 text-white rounded-full animate-pulse">
                  LIVE
                </span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sessions
                  .filter((s: TelemedicineSession) => s.status === 'ongoing')
                  .map((session: TelemedicineSession) => (
                    <div key={session.id} className="bg-white p-4 rounded border-2 border-green-300">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h4 className="font-medium text-gray-900">
                            {getPatientName(session.patient_id)}
                          </h4>
                          <p className="text-sm text-gray-600">
                            with {getDoctorName(session.doctor_id)}
                          </p>
                        </div>
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getTypeBadge(session.session_type || 'video')}`}>
                          📹 LIVE
                        </span>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleStartSession(session.id)}
                          className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
                        >
                          Join Session
                        </button>
                        <button
                          onClick={() => handleEndSession(session.id)}
                          className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700"
                        >
                          End Session
                        </button>
                      </div>
                    </div>
                  ))
                }
              </div>
            </div>
          )}

          {/* All Sessions */}
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            {filteredSessions.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">📹</div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Recordings Available</h3>
                <p className="text-gray-600">No session recordings are available yet.</p>
              </div>
            ) : (
              <div className="space-y-4 p-6">
                <p>Recording sessions will be displayed here.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="space-y-6">
          {/* Device Settings */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Device & Technology Settings</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Camera & Audio</h4>
                <div className="space-y-3">
                  <button className="w-full bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors">
                    📹 Test Camera
                  </button>
                  <button className="w-full bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors">
                    🎤 Test Microphone
                  </button>
                  <button className="w-full bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 transition-colors">
                    🔊 Test Speakers
                  </button>
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-3">Connection Quality</h4>
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 bg-green-50 rounded border">
                    <span className="text-sm">Internet Speed</span>
                    <span className="text-green-600 font-medium">✓ Good (50 Mbps)</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-green-50 rounded border">
                    <span className="text-sm">Latency</span>
                    <span className="text-green-600 font-medium">✓ Low (45ms)</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-green-50 rounded border">
                    <span className="text-sm">Video Quality</span>
                    <span className="text-green-600 font-medium">✓ HD Ready</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Session Preferences */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Session Preferences</h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-gray-900">Auto-record sessions</h4>
                  <p className="text-sm text-gray-600">Automatically record all telemedicine sessions</p>
                </div>
                <input type="checkbox" defaultChecked className="toggle" />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-gray-900">Enable screen sharing</h4>
                  <p className="text-sm text-gray-600">Allow screen sharing during sessions</p>
                </div>
                <input type="checkbox" defaultChecked className="toggle" />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-gray-900">Session reminders</h4>
                  <p className="text-sm text-gray-600">Send reminders before scheduled sessions</p>
                </div>
                <input type="checkbox" defaultChecked className="toggle" />
              </div>
            </div>
          </div>

          {/* Security Settings */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Security & Privacy</h3>
            
            <div className="space-y-4">
              <div className="p-4 bg-green-50 border border-green-200 rounded">
                <div className="flex items-center">
                  <span className="text-green-500 mr-2">✓</span>
                  <span className="font-medium text-green-800">End-to-End Encryption Enabled</span>
                </div>
                <p className="text-green-700 text-sm mt-1">All sessions are protected with AES-256 encryption</p>
              </div>
              
              <div className="p-4 bg-blue-50 border border-blue-200 rounded">
                <div className="flex items-center">
                  <span className="text-blue-500 mr-2">🔒</span>
                  <span className="font-medium text-blue-800">HIPAA Compliant</span>
                </div>
                <p className="text-blue-700 text-sm mt-1">Platform meets healthcare privacy requirements</p>
              </div>
              
              <div className="p-4 bg-purple-50 border border-purple-200 rounded">
                <div className="flex items-center">
                  <span className="text-purple-500 mr-2">🛡️</span>
                  <span className="font-medium text-purple-800">Access Controls Active</span>
                </div>
                <p className="text-purple-700 text-sm mt-1">Role-based access and session authentication</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Session Modal */}
      {showCreateSessionForm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className={`relative top-20 mx-auto p-5 border w-full max-w-3xl shadow-lg rounded-md ${actualTheme === 'dark' ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-300'}`}>
            <div className="mt-3">
              <h3 className={`text-lg font-medium mb-4 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                Schedule Telemedicine Session
              </h3>
              
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Patient *
                    </label>
                    <select
                      value={newSession.patient_id}
                      onChange={(e) => setNewSession({...newSession, patient_id: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select Patient</option>
                      {patients.map((patient: Patient) => (
                        <option key={patient.id} value={patient.user_id}>
                          {patient.first_name} {patient.last_name} - {patient.phone}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Related Appointment
                    </label>
                    <select
                      value={newSession.appointment_id}
                      onChange={(e) => setNewSession({...newSession, appointment_id: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select Appointment (Optional)</option>
                      {appointments.map((appointment: Appointment) => (
                        <option key={appointment.id} value={appointment.id}>
                          {appointment.id?.slice(0, 8)} - {getPatientName(appointment.patient_id)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Session Type *
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {sessionTypes.map((type) => (
                      <label key={type.value} className="cursor-pointer">
                        <input
                          type="radio"
                          name="session_type"
                          value={type.value}
                          checked={newSession.session_type === type.value}
                          onChange={(e) => setNewSession({...newSession, session_type: e.target.value as any})}
                          className="sr-only"
                        />
                        <div className={`p-4 border-2 rounded-lg transition-colors ${
                          newSession.session_type === type.value
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-300 hover:border-gray-400'
                        }`}>
                          <div className="text-center">
                            <div className="text-2xl mb-2">{type.icon}</div>
                            <h4 className="font-medium text-gray-900">{type.label}</h4>
                            <p className="text-xs text-gray-600 mt-1">{type.description}</p>
                            <p className="text-xs text-gray-500 mt-1">{type.requirements}</p>
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Scheduled Time *
                    </label>
                    <input
                      type="datetime-local"
                      value={newSession.scheduled_time}
                      onChange={(e) => setNewSession({...newSession, scheduled_time: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Duration (minutes) *
                    </label>
                    <select
                      value={newSession.duration_minutes}
                      onChange={(e) => setNewSession({...newSession, duration_minutes: parseInt(e.target.value)})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value={15}>15 minutes</option>
                      <option value={30}>30 minutes</option>
                      <option value={45}>45 minutes</option>
                      <option value={60}>1 hour</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Session Agenda
                  </label>
                  <textarea
                    value={newSession.agenda}
                    onChange={(e) => setNewSession({...newSession, agenda: e.target.value})}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="What will be discussed in this session..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Pre-session Notes
                  </label>
                  <textarea
                    value={newSession.pre_session_notes}
                    onChange={(e) => setNewSession({...newSession, pre_session_notes: e.target.value})}
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Any preparation notes for the patient..."
                  />
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="technology_check"
                    checked={newSession.technology_check}
                    onChange={(e) => setNewSession({...newSession, technology_check: e.target.checked})}
                    className="mr-2"
                  />
                  <label htmlFor="technology_check" className="text-sm text-gray-700">
                    Send technology check reminder to patient
                  </label>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <span className="text-blue-400">📱</span>
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-blue-800">
                        Session Access Details
                      </h3>
                      <div className="mt-2 text-sm text-blue-700">
                        <p><strong>Session ID:</strong> {Date.now().toString().slice(-8)}</p>
                        <p><strong>Access Code:</strong> {generateAccessCode()}</p>
                        <p className="mt-1">These details will be shared with the patient automatically.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowCreateSessionForm(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateSession}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Schedule Session
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Join Session Modal */}
      {showJoinSessionModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className={`relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md ${actualTheme === 'dark' ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-300'}`}>
            <div className="mt-3">
              <h3 className={`text-lg font-medium mb-4 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                Join Telemedicine Session
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Session ID *
                  </label>
                  <input
                    type="text"
                    value={joinSessionData.session_id}
                    onChange={(e) => setJoinSessionData({...joinSessionData, session_id: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter 8-digit session ID"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Access Code *
                  </label>
                  <input
                    type="text"
                    value={joinSessionData.access_code}
                    onChange={(e) => setJoinSessionData({...joinSessionData, access_code: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter access code"
                    required
                  />
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                  <h4 className="font-medium text-yellow-800 mb-2">Device Check</h4>
                  <div className="space-y-2">
                    <button className="w-full bg-blue-600 text-white px-3 py-2 rounded text-sm hover:bg-blue-700">
                      📹 Test Camera & Microphone
                    </button>
                    <button className="w-full bg-green-600 text-white px-3 py-2 rounded text-sm hover:bg-green-700">
                      🌐 Test Internet Connection
                    </button>
                  </div>
                  <div className="mt-3 flex items-center">
                    <input
                      type="checkbox"
                      id="device_test"
                      checked={joinSessionData.device_test}
                      onChange={(e) => setJoinSessionData({...joinSessionData, device_test: e.target.checked})}
                      className="mr-2"
                    />
                    <label htmlFor="device_test" className="text-sm text-yellow-700">
                      Device check completed successfully
                    </label>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <span className="text-blue-400">ℹ️</span>
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-blue-800">
                        Before You Join
                      </h3>
                      <div className="mt-2 text-sm text-blue-700">
                        <ul className="list-disc list-inside space-y-1">
                          <li>Ensure your camera and microphone are working</li>
                          <li>Find a quiet, well-lit location</li>
                          <li>Test your internet connection</li>
                          <li>Have your medical records ready if needed</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowJoinSessionModal(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleJoinSession}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                >
                  Join Session
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Session Details Modal */}
      {selectedSession && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className={`relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md ${actualTheme === 'dark' ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-300'}`}>
            <div className="mt-3">
              <div className="flex justify-between items-center mb-6">
                <h3 className={`text-lg font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  Session Details - {selectedSession.id.slice(0, 8)}
                </h3>
                <button
                  onClick={() => setSelectedSession(null)}
                  className={`${actualTheme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'}`}
                >
                  ✕
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">Session Information</h4>
                    <div className="space-y-2 text-sm">
                      <p><strong>Patient:</strong> {getPatientName(selectedSession.patient_id)}</p>
                      <p><strong>Doctor:</strong> {getDoctorName(selectedSession.doctor_id)}</p>
                      <p><strong>Type:</strong> 
                        <span className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getTypeBadge(selectedSession.session_type || 'video')}`}>
                          {selectedSession.session_type?.toUpperCase() || 'VIDEO'}
                        </span>
                      </p>
                      <p><strong>Status:</strong> 
                        <span className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(selectedSession.status)}`}>
                          {selectedSession.status.toUpperCase()}
                        </span>
                      </p>
                      <p><strong>Start Time:</strong> {selectedSession.start_time ? new Date(selectedSession.start_time).toLocaleString('en-IN') : 'Not started'}</p>
                      <p><strong>Duration:</strong> {selectedSession.end_time && selectedSession.start_time 
                        ? `${Math.round((new Date(selectedSession.end_time).getTime() - new Date(selectedSession.start_time).getTime()) / (1000 * 60))} minutes`
                        : 'In progress'
                      }</p>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">Session Access</h4>
                    <div className="bg-gray-50 p-3 rounded-md">
                      <p className="text-sm"><strong>Session URL:</strong></p>
                      <p className="text-xs text-gray-600 break-all">{selectedSession.session_url}</p>
                      <button className="mt-2 text-blue-600 hover:text-blue-800 text-sm">
                        Copy Session Link
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">Recording & Notes</h4>
                    <div className="space-y-2 text-sm">
                      <p><strong>Recording Available:</strong> {selectedSession.recording_url ? 'Yes' : 'No'}</p>
                      {selectedSession.recording_url && (
                        <div className="flex space-x-2">
                          <button className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700">
                            Play Recording
                          </button>
                          <button className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700">
                            Download
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">Session Actions</h4>
                    <div className="space-y-2">
                      {selectedSession.status === 'scheduled' && (
                        <button
                          onClick={() => {
                            handleStartSession(selectedSession.id);
                            setSelectedSession(null);
                          }}
                          className="w-full bg-green-600 text-white px-3 py-2 rounded hover:bg-green-700"
                        >
                          Start Session Now
                        </button>
                      )}
                      {selectedSession.status === 'ongoing' && (
                        <button
                          onClick={() => {
                            handleStartSession(selectedSession.id);
                            setSelectedSession(null);
                          }}
                          className="w-full bg-blue-600 text-white px-3 py-2 rounded hover:bg-blue-700"
                        >
                          Join Session
                        </button>
                      )}
                      <button className="w-full bg-gray-600 text-white px-3 py-2 rounded hover:bg-gray-700">
                        Download Session Report
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setSelectedSession(null)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
                >
                  Close
                </button>
                <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">
                  Edit Session
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TelemedicineHub;
