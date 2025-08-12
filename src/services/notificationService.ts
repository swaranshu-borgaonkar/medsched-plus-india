import { supabase } from '../lib/supabase';

export interface NotificationData {
  user_id?: string;
  profile_id: string;
  title: string;
  message: string;
  type: 'appointment' | 'prescription' | 'payment' | 'lab_result' | 'insurance' | 'equipment' | 'compliance' | 'system' | 'emergency';
  priority?: 'low' | 'medium' | 'high' | 'critical';
  data?: any;
  sent_via?: string[];
  scheduled_for?: string;
  action_url?: string;
}

export interface NotificationTemplate {
  title: string;
  message: string;
  type: NotificationData['type'];
  priority: NotificationData['priority'];
}

// Notification Templates for consistent messaging
export const NOTIFICATION_TEMPLATES: Record<string, NotificationTemplate> = {
  // Appointment Templates
  APPOINTMENT_SCHEDULED: {
    title: 'Appointment Scheduled',
    message: 'Your appointment has been scheduled for {date} at {time} with Dr. {doctor}',
    type: 'appointment',
    priority: 'medium'
  },
  APPOINTMENT_REMINDER_24H: {
    title: 'Appointment Reminder',
    message: 'You have an appointment tomorrow at {time} with Dr. {doctor}',
    type: 'appointment',
    priority: 'high'
  },
  APPOINTMENT_REMINDER_1H: {
    title: 'Appointment Starting Soon',
    message: 'Your appointment with Dr. {doctor} starts in 1 hour',
    type: 'appointment',
    priority: 'high'
  },
  APPOINTMENT_CANCELLED: {
    title: 'Appointment Cancelled',
    message: 'Your appointment with Dr. {doctor} on {date} has been cancelled',
    type: 'appointment',
    priority: 'high'
  },
  APPOINTMENT_COMPLETED: {
    title: 'Appointment Completed',
    message: 'Your appointment with Dr. {doctor} has been completed. Prescription and notes are available.',
    type: 'appointment',
    priority: 'medium'
  },

  // Prescription Templates
  PRESCRIPTION_ISSUED: {
    title: 'New Prescription Issued',
    message: 'Dr. {doctor} has issued a new prescription for {medication}',
    type: 'prescription',
    priority: 'high'
  },
  PRESCRIPTION_READY: {
    title: 'Prescription Ready for Pickup',
    message: 'Your prescription for {medication} is ready for pickup at {pharmacy}',
    type: 'prescription',
    priority: 'high'
  },
  PRESCRIPTION_REFILL_DUE: {
    title: 'Prescription Refill Due',
    message: 'Your prescription for {medication} is due for refill in {days} days',
    type: 'prescription',
    priority: 'medium'
  },
  DRUG_INTERACTION_WARNING: {
    title: 'Drug Interaction Alert',
    message: 'Potential interaction detected between {medication1} and {medication2}',
    type: 'prescription',
    priority: 'critical'
  },

  // Lab Result Templates
  LAB_RESULTS_AVAILABLE: {
    title: 'Lab Results Available',
    message: 'Your {test_type} results are now available for review',
    type: 'lab_result',
    priority: 'high'
  },
  LAB_CRITICAL_VALUES: {
    title: 'Critical Lab Values Detected',
    message: 'Your {test_type} results show critical values. Please contact your doctor immediately.',
    type: 'lab_result',
    priority: 'critical'
  },
  LAB_FOLLOWUP_REQUIRED: {
    title: 'Follow-up Test Required',
    message: 'Based on your {test_type} results, a follow-up test is recommended',
    type: 'lab_result',
    priority: 'high'
  },

  // Payment Templates
  PAYMENT_SUCCESSFUL: {
    title: 'Payment Successful',
    message: 'Your payment of ₹{amount} for {service} has been processed successfully',
    type: 'payment',
    priority: 'medium'
  },
  PAYMENT_FAILED: {
    title: 'Payment Failed',
    message: 'Your payment of ₹{amount} could not be processed. Please try again.',
    type: 'payment',
    priority: 'high'
  },
  PAYMENT_DUE: {
    title: 'Payment Due',
    message: 'You have an outstanding payment of ₹{amount} for {service}',
    type: 'payment',
    priority: 'medium'
  },
  REFUND_PROCESSED: {
    title: 'Refund Processed',
    message: 'Your refund of ₹{amount} has been processed and will reflect in 3-5 business days',
    type: 'payment',
    priority: 'medium'
  },

  // Insurance Templates
  INSURANCE_CLAIM_SUBMITTED: {
    title: 'Insurance Claim Submitted',
    message: 'Your insurance claim for ₹{amount} has been submitted for review',
    type: 'insurance',
    priority: 'medium'
  },
  INSURANCE_CLAIM_APPROVED: {
    title: 'Insurance Claim Approved',
    message: 'Your insurance claim for ₹{amount} has been approved. Settlement will be processed soon.',
    type: 'insurance',
    priority: 'high'
  },
  INSURANCE_CLAIM_REJECTED: {
    title: 'Insurance Claim Rejected',
    message: 'Your insurance claim for ₹{amount} has been rejected. Reason: {reason}',
    type: 'insurance',
    priority: 'high'
  },
  INSURANCE_SETTLEMENT_PROCESSED: {
    title: 'Insurance Settlement Processed',
    message: 'Your insurance settlement of ₹{amount} has been processed',
    type: 'insurance',
    priority: 'medium'
  },

  // Equipment Templates
  EQUIPMENT_MAINTENANCE_DUE: {
    title: 'Equipment Maintenance Due',
    message: '{equipment_name} requires maintenance. Please schedule service.',
    type: 'equipment',
    priority: 'medium'
  },
  EQUIPMENT_FAILURE: {
    title: 'Equipment Failure Alert',
    message: '{equipment_name} has reported a failure and requires immediate attention',
    type: 'equipment',
    priority: 'critical'
  },
  EQUIPMENT_LOW_STOCK: {
    title: 'Equipment Stock Low',
    message: '{equipment_name} inventory is running low. Current stock: {quantity}',
    type: 'equipment',
    priority: 'medium'
  },

  // Compliance Templates
  COMPLIANCE_DEADLINE_REMINDER: {
    title: 'Compliance Deadline Reminder',
    message: '{compliance_type} deadline is approaching. Due date: {due_date}',
    type: 'compliance',
    priority: 'high'
  },
  COMPLIANCE_VIOLATION: {
    title: 'Compliance Violation Alert',
    message: 'Compliance violation detected: {violation_type}',
    type: 'compliance',
    priority: 'critical'
  },

  // System Templates
  SYSTEM_MAINTENANCE: {
    title: 'System Maintenance Notice',
    message: 'System maintenance scheduled for {date} from {start_time} to {end_time}',
    type: 'system',
    priority: 'medium'
  }
};

/**
 * Centralized notification service for creating and sending notifications
 */
export class NotificationService {
  /**
   * Create a new notification
   */
  static async createNotification(data: NotificationData): Promise<{ success: boolean; error?: string; notification?: any }> {
    try {
      const notification = {
        profile_id: data.profile_id,
        user_id: data.user_id || data.profile_id,
        title: data.title,
        message: data.message,
        type: data.type,
        priority: data.priority || 'medium',
        read: false,
        data: data.data || {},
        sent_via: data.sent_via || ['in_app'],
        scheduled_for: data.scheduled_for || new Date().toISOString(),
        sent_at: new Date().toISOString(),
        action_url: data.action_url,
        created_at: new Date().toISOString()
      };

      const { data: result, error } = await supabase
        .from('notifications')
        .insert([notification])
        .select()
        .single();

      if (error) {
        console.error('Failed to create notification:', error);
        return { success: false, error: error.message };
      }

      return { success: true, notification: result };
    } catch (error: any) {
      console.error('Error creating notification:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Create notification from template with variable substitution
   */
  static async createFromTemplate(
    templateKey: string,
    variables: Record<string, any>,
    profileId: string,
    additionalData?: Partial<NotificationData>
  ): Promise<{ success: boolean; error?: string; notification?: any }> {
    const template = NOTIFICATION_TEMPLATES[templateKey];
    if (!template) {
      return { success: false, error: `Template '${templateKey}' not found` };
    }

    // Substitute variables in title and message
    const title = this.substituteVariables(template.title, variables);
    const message = this.substituteVariables(template.message, variables);

    const notificationData: NotificationData = {
      profile_id: profileId,
      title,
      message,
      type: template.type,
      priority: template.priority,
      data: variables,
      ...additionalData
    };

    return this.createNotification(notificationData);
  }

  /**
   * Create bulk notifications for multiple users
   */
  static async createBulkNotifications(
    notifications: NotificationData[]
  ): Promise<{ success: boolean; error?: string; created: number }> {
    try {
      const notificationRecords = notifications.map(data => ({
        profile_id: data.profile_id,
        user_id: data.user_id || data.profile_id,
        title: data.title,
        message: data.message,
        type: data.type,
        priority: data.priority || 'medium',
        read: false,
        data: data.data || {},
        sent_via: data.sent_via || ['in_app'],
        scheduled_for: data.scheduled_for || new Date().toISOString(),
        sent_at: new Date().toISOString(),
        action_url: data.action_url,
        created_at: new Date().toISOString()
      }));

      const { data: results, error } = await supabase
        .from('notifications')
        .insert(notificationRecords)
        .select();

      if (error) {
        console.error('Failed to create bulk notifications:', error);
        return { success: false, error: error.message, created: 0 };
      }

      return { success: true, created: results?.length || 0 };
    } catch (error: any) {
      console.error('Error creating bulk notifications:', error);
      return { success: false, error: error.message, created: 0 };
    }
  }

  /**
   * Send appointment-related notifications
   */
  static async sendAppointmentNotification(
    type: 'SCHEDULED' | 'REMINDER_24H' | 'REMINDER_1H' | 'CANCELLED' | 'COMPLETED',
    patientId: string,
    doctorId: string,
    appointmentData: any
  ) {
    const templateKey = `APPOINTMENT_${type}`;
    const variables = {
      date: appointmentData.appointment_date,
      time: appointmentData.appointment_time,
      doctor: appointmentData.doctor_name || 'your doctor'
    };

    // Send to patient
    await this.createFromTemplate(templateKey, variables, patientId, {
      action_url: `/appointments/${appointmentData.id}`
    });

    // Send to doctor (if not cancelled by doctor)
    if (type !== 'CANCELLED') {
      await this.createFromTemplate(templateKey, {
        ...variables,
        doctor: appointmentData.patient_name || 'your patient'
      }, doctorId, {
        action_url: `/appointments/${appointmentData.id}`
      });
    }
  }

  /**
   * Send prescription-related notifications
   */
  static async sendPrescriptionNotification(
    type: 'ISSUED' | 'READY' | 'REFILL_DUE' | 'DRUG_INTERACTION',
    patientId: string,
    prescriptionData: any
  ) {
    const templateKey = `PRESCRIPTION_${type}`;
    const variables = {
      medication: prescriptionData.medication_name,
      doctor: prescriptionData.doctor_name,
      pharmacy: prescriptionData.pharmacy_name || 'your pharmacy',
      days: prescriptionData.days_until_refill,
      medication1: prescriptionData.medication1,
      medication2: prescriptionData.medication2
    };

    return this.createFromTemplate(templateKey, variables, patientId, {
      action_url: `/prescriptions/${prescriptionData.id}`
    });
  }

  /**
   * Send lab result notifications
   */
  static async sendLabResultNotification(
    type: 'AVAILABLE' | 'CRITICAL_VALUES' | 'FOLLOWUP_REQUIRED',
    patientId: string,
    labData: any
  ) {
    const templateKey = `LAB_${type}`;
    const variables = {
      test_type: labData.test_type
    };

    return this.createFromTemplate(templateKey, variables, patientId, {
      action_url: `/lab-reports/${labData.id}`,
      priority: type === 'CRITICAL_VALUES' ? 'critical' : 'high'
    });
  }

  /**
   * Send payment-related notifications
   */
  static async sendPaymentNotification(
    type: 'SUCCESSFUL' | 'FAILED' | 'DUE' | 'REFUND_PROCESSED',
    patientId: string,
    paymentData: any
  ) {
    const templateKey = `PAYMENT_${type}`;
    const variables = {
      amount: paymentData.amount,
      service: paymentData.service_name
    };

    return this.createFromTemplate(templateKey, variables, patientId, {
      action_url: `/payments/${paymentData.id}`
    });
  }

  /**
   * Send insurance claim notifications
   */
  static async sendInsuranceNotification(
    type: 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'SETTLEMENT_PROCESSED',
    patientId: string,
    claimData: any
  ) {
    const templateKey = `INSURANCE_CLAIM_${type}`;
    const variables = {
      amount: claimData.claim_amount,
      reason: claimData.rejection_reason
    };

    return this.createFromTemplate(templateKey, variables, patientId, {
      action_url: `/insurance/claims/${claimData.id}`
    });
  }

  /**
   * Send equipment-related notifications to staff
   */
  static async sendEquipmentNotification(
    type: 'MAINTENANCE_DUE' | 'FAILURE' | 'LOW_STOCK',
    staffIds: string[],
    equipmentData: any
  ) {
    const templateKey = `EQUIPMENT_${type}`;
    const variables = {
      equipment_name: equipmentData.name,
      quantity: equipmentData.quantity
    };

    const notifications = staffIds.map(staffId => ({
      profile_id: staffId,
      title: this.substituteVariables(NOTIFICATION_TEMPLATES[templateKey].title, variables),
      message: this.substituteVariables(NOTIFICATION_TEMPLATES[templateKey].message, variables),
      type: NOTIFICATION_TEMPLATES[templateKey].type as NotificationData['type'],
      priority: NOTIFICATION_TEMPLATES[templateKey].priority,
      data: equipmentData,
      action_url: `/equipment/${equipmentData.id}`
    }));

    return this.createBulkNotifications(notifications);
  }

  /**
   * Substitute variables in template strings
   */
  private static substituteVariables(template: string, variables: Record<string, any>): string {
    return template.replace(/\{(\w+)\}/g, (match, key) => {
      return variables[key] !== undefined ? variables[key] : match;
    });
  }

  /**
   * Schedule future notifications
   */
  static async scheduleNotification(
    data: NotificationData,
    scheduleFor: Date
  ): Promise<{ success: boolean; error?: string }> {
    const notificationData = {
      ...data,
      scheduled_for: scheduleFor.toISOString()
    };

    return this.createNotification(notificationData);
  }

  /**
   * Mark notification as read
   */
  static async markAsRead(notificationId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId);

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete notification
   */
  static async deleteNotification(notificationId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId);

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

export default NotificationService;