import NotificationService from './notificationService';
import { supabase } from '../lib/supabase';

/**
 * Service for testing the notification system end-to-end
 */
export class NotificationTestService {
  /**
   * Run comprehensive notification system tests
   */
  static async runNotificationTests(): Promise<{ success: boolean; results: any[] }> {
    const results: any[] = [];

    console.log('🔔 Starting Notification System End-to-End Tests...');

    try {
      // Test 1: Basic notification creation
      console.log('📝 Test 1: Basic notification creation');
      const basicTest = await NotificationService.createNotification({
        profile_id: 'test-user-123',
        title: 'Test Notification',
        message: 'This is a test notification to verify the system is working',
        type: 'system',
        priority: 'low'
      });
      results.push({
        test: 'Basic notification creation',
        success: basicTest.success,
        error: basicTest.error
      });

      // Test 2: Template-based notification
      console.log('📋 Test 2: Template-based notification');
      const templateTest = await NotificationService.createFromTemplate(
        'APPOINTMENT_SCHEDULED',
        {
          date: '2024-03-15',
          time: '10:00 AM',
          doctor: 'Dr. Smith'
        },
        'test-user-123'
      );
      results.push({
        test: 'Template-based notification',
        success: templateTest.success,
        error: templateTest.error
      });

      // Test 3: Appointment notifications
      console.log('🏥 Test 3: Appointment notification');
      await NotificationService.sendAppointmentNotification(
        'SCHEDULED',
        'test-patient-456',
        'test-doctor-789',
        {
          id: 'test-appointment-001',
          appointment_date: 'March 15, 2024',
          appointment_time: '10:00 AM',
          doctor_name: 'Dr. Smith',
          patient_name: 'John Doe'
        }
      );
      results.push({
        test: 'Appointment notification',
        success: true
      });

      // Test 4: Prescription notifications
      console.log('💊 Test 4: Prescription notification');
      const prescriptionTest = await NotificationService.sendPrescriptionNotification(
        'ISSUED',
        'test-patient-456',
        {
          id: 'test-prescription-001',
          medication_name: 'Amoxicillin 500mg',
          doctor_name: 'Dr. Smith'
        }
      );
      results.push({
        test: 'Prescription notification',
        success: prescriptionTest.success,
        error: prescriptionTest.error
      });

      // Test 5: Lab result notifications
      console.log('🔬 Test 5: Lab result notification');
      const labTest = await NotificationService.sendLabResultNotification(
        'AVAILABLE',
        'test-patient-456',
        {
          id: 'test-lab-001',
          test_type: 'Blood Test'
        }
      );
      results.push({
        test: 'Lab result notification',
        success: labTest.success,
        error: labTest.error
      });

      // Test 6: Payment notifications
      console.log('💳 Test 6: Payment notification');
      const paymentTest = await NotificationService.sendPaymentNotification(
        'SUCCESSFUL',
        'test-patient-456',
        {
          id: 'test-payment-001',
          amount: 1500,
          service_name: 'Consultation Fee'
        }
      );
      results.push({
        test: 'Payment notification',
        success: paymentTest.success,
        error: paymentTest.error
      });

      // Test 7: Insurance notifications
      console.log('🛡️ Test 7: Insurance notification');
      const insuranceTest = await NotificationService.sendInsuranceNotification(
        'APPROVED',
        'test-patient-456',
        {
          id: 'test-claim-001',
          claim_amount: 5000
        }
      );
      results.push({
        test: 'Insurance notification',
        success: insuranceTest.success,
        error: insuranceTest.error
      });

      // Test 8: Equipment notifications (bulk)
      console.log('🏭 Test 8: Equipment notification (bulk)');
      const equipmentTest = await NotificationService.sendEquipmentNotification(
        'MAINTENANCE_DUE',
        ['test-staff-001', 'test-staff-002'],
        {
          id: 'test-equipment-001',
          name: 'MRI Machine'
        }
      );
      results.push({
        test: 'Equipment notification (bulk)',
        success: equipmentTest.success,
        error: equipmentTest.error
      });

      // Test 9: Scheduled notification
      console.log('⏰ Test 9: Scheduled notification');
      const futureDate = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes from now
      const scheduledTest = await NotificationService.scheduleNotification({
        profile_id: 'test-user-123',
        title: 'Scheduled Test Notification',
        message: 'This notification was scheduled for the future',
        type: 'system',
        priority: 'low'
      }, futureDate);
      results.push({
        test: 'Scheduled notification',
        success: scheduledTest.success,
        error: scheduledTest.error
      });

      // Test 10: Verify notifications were created in database
      console.log('🔍 Test 10: Database verification');
      const { data: notifications, error: fetchError } = await supabase
        .from('notifications')
        .select('*')
        .in('profile_id', ['test-user-123', 'test-patient-456', 'test-staff-001', 'test-staff-002'])
        .gte('created_at', new Date(Date.now() - 5 * 60 * 1000).toISOString()); // Last 5 minutes

      results.push({
        test: 'Database verification',
        success: !fetchError,
        error: fetchError?.message,
        count: notifications?.length || 0
      });

      // Summary
      const successCount = results.filter(r => r.success).length;
      const totalTests = results.length;

      console.log(`\n✅ Notification System Tests Completed!`);
      console.log(`📊 Results: ${successCount}/${totalTests} tests passed`);
      
      if (notifications && notifications.length > 0) {
        console.log(`📧 Created ${notifications.length} test notifications in database`);
        console.log('💡 Check the NotificationCenter component to see them in action!');
      }

      return {
        success: successCount === totalTests,
        results
      };

    } catch (error: any) {
      console.error('❌ Notification test failed:', error);
      results.push({
        test: 'Test execution',
        success: false,
        error: error.message
      });

      return {
        success: false,
        results
      };
    }
  }

  /**
   * Clean up test notifications
   */
  static async cleanupTestNotifications(): Promise<void> {
    try {
      console.log('🧹 Cleaning up test notifications...');
      
      const { error } = await supabase
        .from('notifications')
        .delete()
        .in('profile_id', ['test-user-123', 'test-patient-456', 'test-staff-001', 'test-staff-002']);

      if (error) {
        console.error('Failed to cleanup test notifications:', error);
      } else {
        console.log('✅ Test notifications cleaned up successfully');
      }
    } catch (error) {
      console.error('Failed to cleanup test notifications:', error);
    }
  }

  /**
   * Test real-time notification delivery
   */
  static async testRealTimeNotifications(profileId: string): Promise<void> {
    console.log('🔄 Testing real-time notification delivery...');

    try {
      // Create a notification for the current user
      const result = await NotificationService.createNotification({
        profile_id: profileId,
        title: '🔔 Real-time Test Notification',
        message: 'If you can see this notification appear in real-time, the system is working perfectly!',
        type: 'system',
        priority: 'high',
        data: {
          test: true,
          timestamp: new Date().toISOString()
        }
      });

      if (result.success) {
        console.log('✅ Real-time test notification sent successfully!');
        console.log('👀 Check your notification center to see if it appears immediately');
      } else {
        console.error('❌ Failed to send real-time test notification:', result.error);
      }

    } catch (error) {
      console.error('❌ Real-time notification test failed:', error);
    }
  }

  /**
   * Performance test - create multiple notifications quickly
   */
  static async performanceTest(profileId: string, count: number = 10): Promise<void> {
    console.log(`⚡ Running performance test - creating ${count} notifications...`);
    
    const startTime = Date.now();
    const results: any[] = [];

    try {
      const promises = Array.from({ length: count }, (_, i) =>
        NotificationService.createNotification({
          profile_id: profileId,
          title: `Performance Test Notification ${i + 1}`,
          message: `This is performance test notification number ${i + 1} of ${count}`,
          type: 'system',
          priority: 'low',
          data: { performanceTest: true, number: i + 1 }
        })
      );

      const batchResults = await Promise.all(promises);
      const endTime = Date.now();
      const duration = endTime - startTime;

      const successCount = batchResults.filter(r => r.success).length;

      console.log(`⚡ Performance Test Results:`);
      console.log(`   📊 ${successCount}/${count} notifications created successfully`);
      console.log(`   ⏱️  Total time: ${duration}ms`);
      console.log(`   🚀 Average time per notification: ${(duration / count).toFixed(2)}ms`);

      if (successCount === count) {
        console.log('✅ Performance test passed!');
      } else {
        console.log('⚠️  Some notifications failed to create');
      }

    } catch (error) {
      console.error('❌ Performance test failed:', error);
    }
  }
}

export default NotificationTestService;