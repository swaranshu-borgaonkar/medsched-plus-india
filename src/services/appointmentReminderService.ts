import { supabase } from '../lib/supabase';
import NotificationService from './notificationService';

/**
 * Service for scheduling and managing appointment reminders
 */
export class AppointmentReminderService {
  /**
   * Schedule reminder notifications for an appointment
   */
  static async scheduleReminders(appointmentId: string): Promise<void> {
    try {
      // Get appointment details with patient and doctor info
      const { data: appointment, error: appointmentError } = await supabase
        .from('appointments')
        .select(`
          *,
          patients:patient_id (
            user_id,
            first_name,
            last_name
          ),
          doctors:doctor_id (
            user_id,
            first_name,
            last_name
          )
        `)
        .eq('id', appointmentId)
        .single();

      if (appointmentError || !appointment) {
        console.error('Failed to fetch appointment for reminders:', appointmentError);
        return;
      }

      const appointmentDate = new Date(appointment.appointment_date);
      const now = new Date();

      // Calculate reminder times
      const reminder24h = new Date(appointmentDate.getTime() - (24 * 60 * 60 * 1000)); // 24 hours before
      const reminder1h = new Date(appointmentDate.getTime() - (60 * 60 * 1000)); // 1 hour before

      const appointmentData = {
        id: appointment.id,
        appointment_date: appointmentDate.toLocaleDateString(),
        appointment_time: appointmentDate.toLocaleTimeString(),
        doctor_name: appointment.doctors ? `${appointment.doctors.first_name} ${appointment.doctors.last_name}` : 'your doctor',
        patient_name: appointment.patients ? `${appointment.patients.first_name} ${appointment.patients.last_name}` : 'your patient'
      };

      // Schedule 24-hour reminder if it's in the future
      if (reminder24h > now) {
        await NotificationService.scheduleNotification({
          profile_id: appointment.patient_id,
          title: 'Appointment Reminder',
          message: `You have an appointment tomorrow at ${appointmentData.appointment_time} with Dr. ${appointmentData.doctor_name}`,
          type: 'appointment',
          priority: 'high',
          action_url: `/appointments/${appointment.id}`,
          data: appointmentData
        }, reminder24h);

        // Also remind doctor
        await NotificationService.scheduleNotification({
          profile_id: appointment.doctor_id,
          title: 'Appointment Reminder',
          message: `You have an appointment tomorrow at ${appointmentData.appointment_time} with ${appointmentData.patient_name}`,
          type: 'appointment',
          priority: 'medium',
          action_url: `/appointments/${appointment.id}`,
          data: appointmentData
        }, reminder24h);
      }

      // Schedule 1-hour reminder if it's in the future
      if (reminder1h > now) {
        await NotificationService.scheduleNotification({
          profile_id: appointment.patient_id,
          title: 'Appointment Starting Soon',
          message: `Your appointment with Dr. ${appointmentData.doctor_name} starts in 1 hour`,
          type: 'appointment',
          priority: 'high',
          action_url: `/appointments/${appointment.id}`,
          data: appointmentData
        }, reminder1h);

        // Also remind doctor
        await NotificationService.scheduleNotification({
          profile_id: appointment.doctor_id,
          title: 'Appointment Starting Soon',
          message: `Your appointment with ${appointmentData.patient_name} starts in 1 hour`,
          type: 'appointment',
          priority: 'high',
          action_url: `/appointments/${appointment.id}`,
          data: appointmentData
        }, reminder1h);
      }

    } catch (error) {
      console.error('Failed to schedule appointment reminders:', error);
    }
  }

  /**
   * Process scheduled reminders (to be called by a cron job or background service)
   */
  static async processScheduledReminders(): Promise<void> {
    try {
      const now = new Date();
      
      // Find notifications scheduled to be sent now or in the past
      const { data: scheduledNotifications, error } = await supabase
        .from('notifications')
        .select('*')
        .lte('scheduled_for', now.toISOString())
        .is('sent_at', null)
        .eq('type', 'appointment');

      if (error) {
        console.error('Failed to fetch scheduled notifications:', error);
        return;
      }

      // Mark them as sent
      if (scheduledNotifications && scheduledNotifications.length > 0) {
        const notificationIds = scheduledNotifications.map(n => n.id);
        
        const { error: updateError } = await supabase
          .from('notifications')
          .update({ sent_at: now.toISOString() })
          .in('id', notificationIds);

        if (updateError) {
          console.error('Failed to mark notifications as sent:', updateError);
        } else {
          console.log(`Processed ${scheduledNotifications.length} scheduled appointment reminders`);
        }
      }
    } catch (error) {
      console.error('Failed to process scheduled reminders:', error);
    }
  }

  /**
   * Cancel scheduled reminders for an appointment (e.g., when appointment is cancelled)
   */
  static async cancelReminders(appointmentId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('type', 'appointment')
        .is('sent_at', null)
        .contains('data', { id: appointmentId });

      if (error) {
        console.error('Failed to cancel appointment reminders:', error);
      }
    } catch (error) {
      console.error('Failed to cancel appointment reminders:', error);
    }
  }
}

export default AppointmentReminderService;