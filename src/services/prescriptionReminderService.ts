import { supabase } from '../lib/supabase';
import NotificationService from './notificationService';

/**
 * Service for managing prescription refill reminders and status updates
 */
export class PrescriptionReminderService {
  /**
   * Schedule refill reminders based on prescription duration
   */
  static async scheduleRefillReminder(prescriptionId: string): Promise<void> {
    try {
      // Get prescription details with patient info
      const { data: prescription, error: prescriptionError } = await supabase
        .from('prescriptions')
        .select(`
          *,
          patients:patient_id (
            user_id,
            first_name,
            last_name
          )
        `)
        .eq('id', prescriptionId)
        .single();

      if (prescriptionError || !prescription) {
        console.error('Failed to fetch prescription for reminders:', prescriptionError);
        return;
      }

      // Calculate refill reminder date (3 days before medication runs out)
      const createdDate = new Date(prescription.created_at);
      const durationInDays = prescription.duration_days || 30; // Default 30 days
      const refillReminderDate = new Date(createdDate.getTime() + ((durationInDays - 3) * 24 * 60 * 60 * 1000));
      
      const now = new Date();

      // Only schedule if the reminder date is in the future
      if (refillReminderDate > now) {
        // Get medication names
        const medicationNames = prescription.medications && prescription.medications.length > 0 
          ? prescription.medications.map((med: any) => med.medication_name || med.name).join(', ')
          : 'your medication';

        await NotificationService.scheduleNotification({
          profile_id: prescription.patient_id,
          title: 'Prescription Refill Due',
          message: `Your prescription for ${medicationNames} is due for refill in 3 days`,
          type: 'prescription',
          priority: 'medium',
          action_url: `/prescriptions/${prescription.id}`,
          data: {
            id: prescription.id,
            medication_name: medicationNames,
            days_until_refill: 3
          }
        }, refillReminderDate);

        console.log(`Scheduled refill reminder for prescription ${prescriptionId} on ${refillReminderDate}`);
      }

    } catch (error) {
      console.error('Failed to schedule prescription refill reminder:', error);
    }
  }

  /**
   * Update prescription status and send appropriate notifications
   */
  static async updatePrescriptionStatus(
    prescriptionId: string, 
    newStatus: 'pending' | 'filled' | 'ready' | 'dispensed' | 'cancelled'
  ): Promise<void> {
    try {
      // Update the status
      const { error: updateError } = await supabase
        .from('prescriptions')
        .update({ 
          status: newStatus, 
          updated_at: new Date().toISOString() 
        })
        .eq('id', prescriptionId);

      if (updateError) {
        throw updateError;
      }

      // Get prescription details with patient info for notifications
      const { data: prescription, error: prescriptionError } = await supabase
        .from('prescriptions')
        .select(`
          *,
          patients:patient_id (
            user_id,
            first_name,
            last_name
          )
        `)
        .eq('id', prescriptionId)
        .single();

      if (prescriptionError || !prescription) {
        console.error('Failed to fetch prescription for notification:', prescriptionError);
        return;
      }

      // Get medication names
      const medicationNames = prescription.medications && prescription.medications.length > 0 
        ? prescription.medications.map((med: any) => med.medication_name || med.name).join(', ')
        : 'your medication';

      // Send notifications based on status
      switch (newStatus) {
        case 'ready':
          await NotificationService.sendPrescriptionNotification(
            'READY',
            prescription.patient_id,
            {
              id: prescription.id,
              medication_name: medicationNames,
              pharmacy_name: 'your pharmacy'
            }
          );
          break;

        case 'dispensed':
          // Mark as completed - could send a confirmation notification
          await NotificationService.createNotification({
            profile_id: prescription.patient_id,
            title: 'Prescription Dispensed',
            message: `Your prescription for ${medicationNames} has been dispensed`,
            type: 'prescription',
            priority: 'low',
            action_url: `/prescriptions/${prescription.id}`
          });
          break;

        case 'cancelled':
          await NotificationService.createNotification({
            profile_id: prescription.patient_id,
            title: 'Prescription Cancelled',
            message: `Your prescription for ${medicationNames} has been cancelled`,
            type: 'prescription',
            priority: 'high',
            action_url: `/prescriptions/${prescription.id}`
          });
          break;
      }

    } catch (error) {
      console.error('Failed to update prescription status:', error);
      throw error;
    }
  }

  /**
   * Process scheduled prescription reminders (to be called by a cron job)
   */
  static async processScheduledRefillReminders(): Promise<void> {
    try {
      const now = new Date();
      
      // Find scheduled prescription notifications
      const { data: scheduledNotifications, error } = await supabase
        .from('notifications')
        .select('*')
        .lte('scheduled_for', now.toISOString())
        .is('sent_at', null)
        .eq('type', 'prescription');

      if (error) {
        console.error('Failed to fetch scheduled prescription notifications:', error);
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
          console.error('Failed to mark prescription notifications as sent:', updateError);
        } else {
          console.log(`Processed ${scheduledNotifications.length} scheduled prescription reminders`);
        }
      }
    } catch (error) {
      console.error('Failed to process scheduled prescription reminders:', error);
    }
  }

  /**
   * Check for prescriptions that need refill reminders (alternative to scheduling)
   */
  static async checkAndSendRefillReminders(): Promise<void> {
    try {
      const now = new Date();
      const threeDaysFromNow = new Date(now.getTime() + (3 * 24 * 60 * 60 * 1000));

      // Find prescriptions that are due for refill in 3 days
      const { data: prescriptions, error } = await supabase
        .from('prescriptions')
        .select(`
          *,
          patients:patient_id (
            user_id,
            first_name,
            last_name
          )
        `)
        .eq('status', 'dispensed')
        .not('refill_reminder_sent', 'eq', true);

      if (error) {
        console.error('Failed to fetch prescriptions for refill check:', error);
        return;
      }

      const prescriptionsNeedingReminders = prescriptions?.filter(prescription => {
        const createdDate = new Date(prescription.created_at);
        const durationInDays = prescription.duration_days || 30;
        const refillDate = new Date(createdDate.getTime() + (durationInDays * 24 * 60 * 60 * 1000));
        
        // Check if refill is due within 3 days
        return refillDate >= now && refillDate <= threeDaysFromNow;
      }) || [];

      // Send reminders
      for (const prescription of prescriptionsNeedingReminders) {
        const medicationNames = prescription.medications && prescription.medications.length > 0 
          ? prescription.medications.map((med: any) => med.medication_name || med.name).join(', ')
          : 'your medication';

        const refillDate = new Date(new Date(prescription.created_at).getTime() + (prescription.duration_days * 24 * 60 * 60 * 1000));
        const daysUntilRefill = Math.ceil((refillDate.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));

        await NotificationService.sendPrescriptionNotification(
          'REFILL_DUE',
          prescription.patient_id,
          {
            id: prescription.id,
            medication_name: medicationNames,
            days_until_refill: daysUntilRefill
          }
        );

        // Mark as reminder sent
        await supabase
          .from('prescriptions')
          .update({ refill_reminder_sent: true })
          .eq('id', prescription.id);
      }

      if (prescriptionsNeedingReminders.length > 0) {
        console.log(`Sent ${prescriptionsNeedingReminders.length} prescription refill reminders`);
      }

    } catch (error) {
      console.error('Failed to check and send refill reminders:', error);
    }
  }
}

export default PrescriptionReminderService;