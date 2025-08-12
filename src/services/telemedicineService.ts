import { supabase } from '../lib/supabase';
import NotificationService from './notificationService';

export interface TelemedicineSession {
  id: string;
  appointment_id: string;
  patient_id: string;
  doctor_id: string;
  room_name: string;
  session_status: 'scheduled' | 'active' | 'completed' | 'cancelled';
  start_time?: string;
  end_time?: string;
  duration_minutes?: number;
  recording_url?: string;
  session_notes?: string;
  prescription_issued?: boolean;
  follow_up_required?: boolean;
  follow_up_date?: string;
  technical_quality?: 'excellent' | 'good' | 'fair' | 'poor';
  patient_satisfaction?: number; // 1-5 rating
  created_at: string;
  updated_at?: string;
}

export interface SessionParticipant {
  user_id: string;
  role: 'doctor' | 'patient' | 'nurse' | 'observer';
  display_name: string;
  avatar_url?: string;
  joined_at?: string;
  left_at?: string;
  connection_quality?: 'excellent' | 'good' | 'fair' | 'poor';
  devices?: {
    camera: boolean;
    microphone: boolean;
    speaker: boolean;
  };
}

export interface VideoCallConfig {
  roomName: string;
  moderator: boolean;
  audioMuted?: boolean;
  videoMuted?: boolean;
  screenShareEnabled?: boolean;
  recordingEnabled?: boolean;
  chatEnabled?: boolean;
  participantLimit?: number;
  duration?: number; // minutes
  allowGuests?: boolean;
}

/**
 * Enhanced Telemedicine Service with video calling, session management, and notifications
 */
export class TelemedicineService {
  /**
   * Create a new telemedicine session
   */
  static async createSession(
    appointmentId: string,
    patientId: string,
    doctorId: string,
    sessionConfig?: Partial<TelemedicineSession>
  ): Promise<{ success: boolean; session?: TelemedicineSession; error?: string }> {
    try {
      const roomName = `medcall-${appointmentId}-${Date.now()}`;
      
      const sessionData: Partial<TelemedicineSession> = {
        appointment_id: appointmentId,
        patient_id: patientId,
        doctor_id: doctorId,
        room_name: roomName,
        session_status: 'scheduled',
        created_at: new Date().toISOString(),
        ...sessionConfig
      };

      const { data: session, error } = await supabase
        .from('telemedicine_sessions')
        .insert([sessionData])
        .select('*')
        .single();

      if (error) throw error;

      // Send notifications to participants
      await this.notifySessionCreated(session);

      return { success: true, session };
    } catch (error: any) {
      console.error('Failed to create telemedicine session:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Start a telemedicine session
   */
  static async startSession(sessionId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { data: session, error } = await supabase
        .from('telemedicine_sessions')
        .update({
          session_status: 'active',
          start_time: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', sessionId)
        .select('*')
        .single();

      if (error) throw error;

      // Notify participants that session has started
      await this.notifySessionStarted(session);

      return { success: true };
    } catch (error: any) {
      console.error('Failed to start telemedicine session:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * End a telemedicine session
   */
  static async endSession(
    sessionId: string,
    sessionNotes?: string,
    followUpRequired?: boolean,
    followUpDate?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Get current session to calculate duration
      const { data: currentSession } = await supabase
        .from('telemedicine_sessions')
        .select('*')
        .eq('id', sessionId)
        .single();

      let durationMinutes = 0;
      if (currentSession?.start_time) {
        const startTime = new Date(currentSession.start_time);
        const endTime = new Date();
        durationMinutes = Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60));
      }

      const { data: session, error } = await supabase
        .from('telemedicine_sessions')
        .update({
          session_status: 'completed',
          end_time: new Date().toISOString(),
          duration_minutes: durationMinutes,
          session_notes: sessionNotes,
          follow_up_required: followUpRequired,
          follow_up_date: followUpDate,
          updated_at: new Date().toISOString()
        })
        .eq('id', sessionId)
        .select('*')
        .single();

      if (error) throw error;

      // Send session completion notifications
      await this.notifySessionCompleted(session);

      return { success: true };
    } catch (error: any) {
      console.error('Failed to end telemedicine session:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Cancel a telemedicine session
   */
  static async cancelSession(sessionId: string, reason?: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { data: session, error } = await supabase
        .from('telemedicine_sessions')
        .update({
          session_status: 'cancelled',
          session_notes: reason ? `Cancelled: ${reason}` : 'Session cancelled',
          updated_at: new Date().toISOString()
        })
        .eq('id', sessionId)
        .select('*')
        .single();

      if (error) throw error;

      // Notify participants about cancellation
      await this.notifySessionCancelled(session, reason);

      return { success: true };
    } catch (error: any) {
      console.error('Failed to cancel telemedicine session:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get video call configuration for a session
   */
  static getVideoCallConfig(session: TelemedicineSession, userRole: string): VideoCallConfig {
    const isModerator = userRole === 'doctor' || userRole === 'admin';
    
    return {
      roomName: session.room_name,
      moderator: isModerator,
      audioMuted: false,
      videoMuted: false,
      screenShareEnabled: isModerator,
      recordingEnabled: isModerator,
      chatEnabled: true,
      participantLimit: 10,
      duration: 60, // Default 60 minutes
      allowGuests: false
    };
  }

  /**
   * Generate secure JWT token for video calling (if required)
   */
  static async generateVideoCallToken(sessionId: string, userId: string): Promise<string | null> {
    // Implementation depends on your video calling provider
    // For Jitsi Meet, JWT is optional but recommended for security
    
    try {
      // This would typically call your backend API to generate a JWT
      // For now, return null (Jitsi will work without JWT in development)
      return null;
    } catch (error) {
      console.error('Failed to generate video call token:', error);
      return null;
    }
  }

  /**
   * Track participant activity
   */
  static async trackParticipantJoin(sessionId: string, participant: SessionParticipant): Promise<void> {
    try {
      const participantData = {
        ...participant,
        joined_at: new Date().toISOString()
      };

      // Store in session_participants table (if exists) or update session
      await supabase
        .from('telemedicine_sessions')
        .update({
          updated_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      console.log(`Participant ${participant.display_name} joined session ${sessionId}`);
    } catch (error) {
      console.error('Failed to track participant join:', error);
    }
  }

  /**
   * Track participant leaving
   */
  static async trackParticipantLeave(sessionId: string, userId: string): Promise<void> {
    try {
      await supabase
        .from('telemedicine_sessions')
        .update({
          updated_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      console.log(`Participant ${userId} left session ${sessionId}`);
    } catch (error) {
      console.error('Failed to track participant leave:', error);
    }
  }

  /**
   * Rate session quality
   */
  static async rateSession(
    sessionId: string,
    rating: number,
    feedback?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('telemedicine_sessions')
        .update({
          patient_satisfaction: rating,
          session_notes: feedback ? `${feedback}` : undefined,
          updated_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      if (error) throw error;

      return { success: true };
    } catch (error: any) {
      console.error('Failed to rate session:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get session analytics
   */
  static async getSessionAnalytics(doctorId?: string, hospitalId?: string): Promise<any> {
    try {
      let query = supabase
        .from('telemedicine_sessions')
        .select('*');

      if (doctorId) {
        query = query.eq('doctor_id', doctorId);
      }

      const { data: sessions, error } = await query;

      if (error) throw error;

      const analytics = {
        totalSessions: sessions.length,
        completedSessions: sessions.filter(s => s.session_status === 'completed').length,
        cancelledSessions: sessions.filter(s => s.session_status === 'cancelled').length,
        averageDuration: sessions
          .filter(s => s.duration_minutes)
          .reduce((acc, s) => acc + (s.duration_minutes || 0), 0) / sessions.length || 0,
        averageRating: sessions
          .filter(s => s.patient_satisfaction)
          .reduce((acc, s) => acc + (s.patient_satisfaction || 0), 0) / sessions.length || 0,
        popularTimes: this.calculatePopularTimes(sessions),
        qualityMetrics: this.calculateQualityMetrics(sessions)
      };

      return analytics;
    } catch (error) {
      console.error('Failed to get session analytics:', error);
      return null;
    }
  }

  /**
   * Private helper methods for notifications
   */
  private static async notifySessionCreated(session: TelemedicineSession): Promise<void> {
    try {
      // Notify patient
      await NotificationService.createNotification({
        profile_id: session.patient_id,
        title: 'Telemedicine Session Scheduled',
        message: 'Your video consultation has been scheduled. You will receive a link to join shortly.',
        type: 'appointment',
        priority: 'medium',
        action_url: `/telemedicine/session/${session.id}`,
        data: session
      });

      // Notify doctor
      await NotificationService.createNotification({
        profile_id: session.doctor_id,
        title: 'Telemedicine Session Created',
        message: 'A video consultation session has been scheduled with your patient.',
        type: 'appointment',
        priority: 'medium',
        action_url: `/telemedicine/session/${session.id}`,
        data: session
      });
    } catch (error) {
      console.error('Failed to send session creation notifications:', error);
    }
  }

  private static async notifySessionStarted(session: TelemedicineSession): Promise<void> {
    try {
      // Notify patient
      await NotificationService.createNotification({
        profile_id: session.patient_id,
        title: 'Video Consultation Started',
        message: 'Your doctor is ready. Click to join the video call.',
        type: 'appointment',
        priority: 'high',
        action_url: `/telemedicine/session/${session.id}`,
        data: session
      });
    } catch (error) {
      console.error('Failed to send session start notifications:', error);
    }
  }

  private static async notifySessionCompleted(session: TelemedicineSession): Promise<void> {
    try {
      // Notify patient
      await NotificationService.createNotification({
        profile_id: session.patient_id,
        title: 'Consultation Completed',
        message: 'Your video consultation has ended. Check for any follow-up instructions.',
        type: 'appointment',
        priority: 'medium',
        action_url: `/appointments/${session.appointment_id}`,
        data: session
      });

      // Request rating
      await NotificationService.createNotification({
        profile_id: session.patient_id,
        title: 'Rate Your Experience',
        message: 'Please rate your telemedicine experience to help us improve our service.',
        type: 'system',
        priority: 'low',
        action_url: `/telemedicine/rate/${session.id}`,
        data: { ...session, action: 'rate_session' }
      });
    } catch (error) {
      console.error('Failed to send session completion notifications:', error);
    }
  }

  private static async notifySessionCancelled(session: TelemedicineSession, reason?: string): Promise<void> {
    try {
      const message = reason 
        ? `Your video consultation has been cancelled: ${reason}`
        : 'Your video consultation has been cancelled.';

      // Notify patient
      await NotificationService.createNotification({
        profile_id: session.patient_id,
        title: 'Consultation Cancelled',
        message,
        type: 'appointment',
        priority: 'high',
        data: session
      });

      // Notify doctor
      await NotificationService.createNotification({
        profile_id: session.doctor_id,
        title: 'Consultation Cancelled',
        message: `The video consultation session has been cancelled.`,
        type: 'appointment',
        priority: 'medium',
        data: session
      });
    } catch (error) {
      console.error('Failed to send session cancellation notifications:', error);
    }
  }

  private static calculatePopularTimes(sessions: TelemedicineSession[]): any {
    // Calculate popular consultation times
    const hourCounts: { [hour: number]: number } = {};
    
    sessions.forEach(session => {
      if (session.start_time) {
        const hour = new Date(session.start_time).getHours();
        hourCounts[hour] = (hourCounts[hour] || 0) + 1;
      }
    });

    return hourCounts;
  }

  private static calculateQualityMetrics(sessions: TelemedicineSession[]): any {
    const qualityCounts = sessions.reduce((acc, session) => {
      if (session.technical_quality) {
        acc[session.technical_quality] = (acc[session.technical_quality] || 0) + 1;
      }
      return acc;
    }, {} as { [key: string]: number });

    return qualityCounts;
  }
}

export default TelemedicineService;