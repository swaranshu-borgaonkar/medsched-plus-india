import { supabase } from '../lib/supabase';
import { paymentGatewayService } from './paymentGatewayService';

// Payment Webhook Service - Production-ready webhook handling
export interface WebhookPayload {
  event_type: string;
  payment_id: string;
  gateway_name: string;
  signature: string;
  timestamp: string;
  data: any;
  headers: Record<string, string>;
}

export interface WebhookProcessingResult {
  success: boolean;
  payment_id: string;
  new_status: string;
  error_message?: string;
  processing_time_ms: number;
  retry_required: boolean;
}

class PaymentWebhookService {
  private static instance: PaymentWebhookService;
  
  public static getInstance(): PaymentWebhookService {
    if (!PaymentWebhookService.instance) {
      PaymentWebhookService.instance = new PaymentWebhookService();
    }
    return PaymentWebhookService.instance;
  }

  // Process incoming webhook
  public async processWebhook(payload: WebhookPayload): Promise<WebhookProcessingResult> {
    const startTime = Date.now();
    
    try {
      // Log incoming webhook
      await this.logWebhookReceived(payload);
      
      // Verify webhook signature
      const isValidSignature = await this.verifyWebhookSignature(payload);
      
      if (!isValidSignature) {
        return {
          success: false,
          payment_id: payload.payment_id,
          new_status: 'signature_verification_failed',
          error_message: 'Invalid webhook signature',
          processing_time_ms: Date.now() - startTime,
          retry_required: false
        };
      }

      // Process webhook based on gateway
      const result = await this.processGatewayWebhook(payload);
      
      // Update payment status in database
      if (result.success) {
        await this.updatePaymentStatus(payload.payment_id, result.new_status, payload.data);
      }
      
      // Log processing result
      await this.logWebhookProcessed(payload, result);
      
      return {
        ...result,
        processing_time_ms: Date.now() - startTime
      };

    } catch (error: any) {
      const errorResult: WebhookProcessingResult = {
        success: false,
        payment_id: payload.payment_id,
        new_status: 'webhook_processing_error',
        error_message: error.message,
        processing_time_ms: Date.now() - startTime,
        retry_required: true
      };
      
      await this.logWebhookError(payload, errorResult);
      return errorResult;
    }
  }

  // Verify webhook signature
  private async verifyWebhookSignature(payload: WebhookPayload): Promise<boolean> {
    try {
      switch (payload.gateway_name) {
        case 'razorpay':
          return this.verifyRazorpaySignature(payload);
        case 'phonepe':
          return this.verifyPhonePeSignature(payload);
        case 'payu':
          return this.verifyPayUSignature(payload);
        case 'cashfree':
          return this.verifyCashfreeSignature(payload);
        default:
          console.warn(`Unknown gateway for signature verification: ${payload.gateway_name}`);
          return false;
      }
    } catch (error) {
      console.error('Signature verification failed:', error);
      return false;
    }
  }

  private async verifyRazorpaySignature(payload: WebhookPayload): Promise<boolean> {
    const verification = await paymentGatewayService.verifyRazorpayWebhook(
      JSON.stringify(payload.data), 
      payload.signature
    );
    return verification.is_valid;
  }

  private async verifyPhonePeSignature(payload: WebhookPayload): Promise<boolean> {
    const verification = await paymentGatewayService.verifyPhonePeWebhook(
      JSON.stringify(payload.data), 
      payload.signature
    );
    return verification.is_valid;
  }

  private async verifyPayUSignature(payload: WebhookPayload): Promise<boolean> {
    // PayU signature verification logic
    const expectedSignature = await this.createPayUSignature(payload.data);
    return payload.signature === expectedSignature;
  }

  private async verifyCashfreeSignature(payload: WebhookPayload): Promise<boolean> {
    // Cashfree signature verification logic
    const expectedSignature = await this.createCashfreeSignature(payload.data);
    return payload.signature === expectedSignature;
  }

  // Process webhook by gateway
  private async processGatewayWebhook(payload: WebhookPayload): Promise<Omit<WebhookProcessingResult, 'processing_time_ms'>> {
    switch (payload.gateway_name) {
      case 'razorpay':
        return this.processRazorpayWebhook(payload);
      case 'phonepe':
        return this.processPhonePeWebhook(payload);
      case 'payu':
        return this.processPayUWebhook(payload);
      case 'cashfree':
        return this.processCashfreeWebhook(payload);
      default:
        return {
          success: false,
          payment_id: payload.payment_id,
          new_status: 'unsupported_gateway',
          error_message: `Unsupported gateway: ${payload.gateway_name}`,
          retry_required: false
        };
    }
  }

  private async processRazorpayWebhook(payload: WebhookPayload): Promise<Omit<WebhookProcessingResult, 'processing_time_ms'>> {
    const eventType = payload.event_type;
    const paymentData = payload.data.payload.payment.entity;
    
    let newStatus = 'unknown';
    let success = true;
    
    switch (eventType) {
      case 'payment.captured':
        newStatus = 'success';
        break;
      case 'payment.failed':
        newStatus = 'failed';
        break;
      case 'payment.authorized':
        newStatus = 'authorized';
        break;
      case 'refund.created':
        newStatus = 'refund_initiated';
        break;
      case 'refund.processed':
        newStatus = 'refunded';
        break;
      default:
        success = false;
        newStatus = 'unhandled_event';
    }

    return {
      success,
      payment_id: payload.payment_id,
      new_status: newStatus,
      error_message: success ? undefined : `Unhandled Razorpay event: ${eventType}`,
      retry_required: !success
    };
  }

  private async processPhonePeWebhook(payload: WebhookPayload): Promise<Omit<WebhookProcessingResult, 'processing_time_ms'>> {
    const responseCode = payload.data.responseCode;
    const transactionId = payload.data.merchantTransactionId;
    
    let newStatus = 'unknown';
    let success = true;
    
    switch (responseCode) {
      case 'SUCCESS':
        newStatus = 'success';
        break;
      case 'FAILED':
        newStatus = 'failed';
        break;
      case 'PENDING':
        newStatus = 'pending';
        break;
      default:
        success = false;
        newStatus = 'unhandled_response';
    }

    return {
      success,
      payment_id: transactionId,
      new_status: newStatus,
      error_message: success ? undefined : `Unhandled PhonePe response: ${responseCode}`,
      retry_required: !success
    };
  }

  private async processPayUWebhook(payload: WebhookPayload): Promise<Omit<WebhookProcessingResult, 'processing_time_ms'>> {
    const status = payload.data.status;
    const transactionId = payload.data.txnid;
    
    let newStatus = 'unknown';
    let success = true;
    
    switch (status) {
      case 'success':
        newStatus = 'success';
        break;
      case 'failure':
        newStatus = 'failed';
        break;
      case 'pending':
        newStatus = 'pending';
        break;
      default:
        success = false;
        newStatus = 'unhandled_status';
    }

    return {
      success,
      payment_id: transactionId,
      new_status: newStatus,
      error_message: success ? undefined : `Unhandled PayU status: ${status}`,
      retry_required: !success
    };
  }

  private async processCashfreeWebhook(payload: WebhookPayload): Promise<Omit<WebhookProcessingResult, 'processing_time_ms'>> {
    const orderStatus = payload.data.order_status;
    const orderId = payload.data.order_id;
    
    let newStatus = 'unknown';
    let success = true;
    
    switch (orderStatus) {
      case 'PAID':
        newStatus = 'success';
        break;
      case 'FAILED':
      case 'CANCELLED':
        newStatus = 'failed';
        break;
      case 'PENDING':
        newStatus = 'pending';
        break;
      default:
        success = false;
        newStatus = 'unhandled_order_status';
    }

    return {
      success,
      payment_id: orderId,
      new_status: newStatus,
      error_message: success ? undefined : `Unhandled Cashfree order status: ${orderStatus}`,
      retry_required: !success
    };
  }

  // Update payment status in database
  private async updatePaymentStatus(paymentId: string, newStatus: string, webhookData: any): Promise<void> {
    try {
      // Update in both payments and upi_payments tables
      const { error: paymentError } = await supabase
        .from('payments')
        .update({
          status: this.mapWebhookStatusToPaymentStatus(newStatus),
          updated_at: new Date().toISOString()
        })
        .eq('id', paymentId);

      if (paymentError) {
        console.error('Failed to update payment status:', paymentError);
      }

      const { error: upiError } = await supabase
        .from('upi_payments')
        .update({
          payment_status: newStatus,
          payment_response: webhookData,
          updated_at: new Date().toISOString()
        })
        .eq('id', paymentId);

      if (upiError) {
        console.error('Failed to update UPI payment status:', upiError);
      }

    } catch (error) {
      console.error('Database update failed:', error);
      throw error;
    }
  }

  // Map webhook status to payment status
  private mapWebhookStatusToPaymentStatus(webhookStatus: string): string {
    const statusMap: Record<string, string> = {
      'success': 'completed',
      'failed': 'failed',
      'pending': 'pending',
      'authorized': 'pending',
      'refunded': 'refunded',
      'refund_initiated': 'pending'
    };
    
    return statusMap[webhookStatus] || 'pending';
  }

  // Logging methods
  private async logWebhookReceived(payload: WebhookPayload): Promise<void> {
    try {
      const { error } = await supabase
        .from('payment_webhook_logs')
        .insert([{
          payment_id: payload.payment_id,
          gateway_name: payload.gateway_name,
          event_type: payload.event_type,
          webhook_data: payload.data,
          headers: payload.headers,
          signature: payload.signature,
          status: 'received',
          timestamp: new Date().toISOString()
        }]);

      if (error) {
        console.error('Failed to log webhook received:', error);
      }
    } catch (error) {
      console.error('Webhook logging failed:', error);
    }
  }

  private async logWebhookProcessed(payload: WebhookPayload, result: WebhookProcessingResult): Promise<void> {
    try {
      const { error } = await supabase
        .from('payment_webhook_logs')
        .update({
          status: result.success ? 'processed' : 'failed',
          processing_result: result,
          processing_time_ms: result.processing_time_ms,
          error_message: result.error_message,
          updated_at: new Date().toISOString()
        })
        .eq('payment_id', payload.payment_id)
        .eq('event_type', payload.event_type);

      if (error) {
        console.error('Failed to log webhook processed:', error);
      }
    } catch (error) {
      console.error('Webhook processing logging failed:', error);
    }
  }

  private async logWebhookError(payload: WebhookPayload, result: WebhookProcessingResult): Promise<void> {
    try {
      const { error } = await supabase
        .from('payment_webhook_logs')
        .insert([{
          payment_id: payload.payment_id,
          gateway_name: payload.gateway_name,
          event_type: payload.event_type,
          webhook_data: payload.data,
          headers: payload.headers,
          signature: payload.signature,
          status: 'error',
          processing_result: result,
          processing_time_ms: result.processing_time_ms,
          error_message: result.error_message,
          timestamp: new Date().toISOString()
        }]);

      if (error) {
        console.error('Failed to log webhook error:', error);
      }
    } catch (error) {
      console.error('Webhook error logging failed:', error);
    }
  }

  // Retry failed webhook processing
  public async retryFailedWebhook(webhookId: string): Promise<WebhookProcessingResult> {
    try {
      // Get webhook data from logs
      const { data: webhookLog, error } = await supabase
        .from('payment_webhook_logs')
        .select('*')
        .eq('id', webhookId)
        .single();

      if (error || !webhookLog) {
        throw new Error('Webhook log not found');
      }

      // Reconstruct payload
      const payload: WebhookPayload = {
        event_type: webhookLog.event_type,
        payment_id: webhookLog.payment_id,
        gateway_name: webhookLog.gateway_name,
        signature: webhookLog.signature,
        timestamp: webhookLog.timestamp,
        data: webhookLog.webhook_data,
        headers: webhookLog.headers
      };

      // Process webhook again
      return await this.processWebhook(payload);

    } catch (error: any) {
      return {
        success: false,
        payment_id: '',
        new_status: 'retry_failed',
        error_message: error.message,
        processing_time_ms: 0,
        retry_required: false
      };
    }
  }

  // Get webhook statistics
  public async getWebhookStats(gatewayName?: string, timeframe?: { start: Date; end: Date }): Promise<any> {
    try {
      let query = supabase
        .from('payment_webhook_logs')
        .select('*');

      if (gatewayName) {
        query = query.eq('gateway_name', gatewayName);
      }

      if (timeframe) {
        query = query
          .gte('timestamp', timeframe.start.toISOString())
          .lte('timestamp', timeframe.end.toISOString());
      }

      const { data: webhookLogs, error } = await query;

      if (error) {
        throw error;
      }

      const stats = {
        total_webhooks: webhookLogs.length,
        successful_webhooks: webhookLogs.filter(log => log.status === 'processed').length,
        failed_webhooks: webhookLogs.filter(log => log.status === 'failed' || log.status === 'error').length,
        average_processing_time: webhookLogs.reduce((sum, log) => sum + (log.processing_time_ms || 0), 0) / webhookLogs.length,
        gateway_breakdown: this.calculateGatewayBreakdown(webhookLogs),
        event_type_breakdown: this.calculateEventTypeBreakdown(webhookLogs)
      };

      return stats;

    } catch (error) {
      console.error('Failed to get webhook stats:', error);
      throw error;
    }
  }

  private calculateGatewayBreakdown(webhookLogs: any[]): Record<string, any> {
    const breakdown: Record<string, any> = {};
    
    webhookLogs.forEach(log => {
      if (!breakdown[log.gateway_name]) {
        breakdown[log.gateway_name] = {
          total: 0,
          successful: 0,
          failed: 0
        };
      }
      
      breakdown[log.gateway_name].total++;
      
      if (log.status === 'processed') {
        breakdown[log.gateway_name].successful++;
      } else if (log.status === 'failed' || log.status === 'error') {
        breakdown[log.gateway_name].failed++;
      }
    });
    
    return breakdown;
  }

  private calculateEventTypeBreakdown(webhookLogs: any[]): Record<string, number> {
    const breakdown: Record<string, number> = {};
    
    webhookLogs.forEach(log => {
      breakdown[log.event_type] = (breakdown[log.event_type] || 0) + 1;
    });
    
    return breakdown;
  }

  // Utility methods for signature creation (used in verification)
  private async createPayUSignature(data: any): Promise<string> {
    // PayU signature creation logic
    const hashString = `${data.key}|${data.txnid}|${data.amount}|${data.productinfo}|${data.firstname}|${data.email}|||||||||||${import.meta.env.VITE_PAYU_SALT}`;
    return this.createSHA512Hash(hashString);
  }

  private async createCashfreeSignature(data: any): Promise<string> {
    // Cashfree signature creation logic
    const signatureData = `${data.order_id}${data.order_amount}${data.order_currency}${data.order_status}`;
    return this.createHMACSHA256(signatureData, import.meta.env.VITE_CASHFREE_CLIENT_SECRET || '');
  }

  private async createSHA512Hash(data: string): Promise<string> {
    const encoder = new TextEncoder();
    const hashBuffer = await crypto.subtle.digest('SHA-512', encoder.encode(data));
    return Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  private async createHMACSHA256(data: string, secret: string): Promise<string> {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    
    const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
    return Array.from(new Uint8Array(signature))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  // Duplicate detection
  public async isDuplicateWebhook(payload: WebhookPayload): Promise<boolean> {
    try {
      const { data: existingLogs, error } = await supabase
        .from('payment_webhook_logs')
        .select('id')
        .eq('payment_id', payload.payment_id)
        .eq('event_type', payload.event_type)
        .eq('gateway_name', payload.gateway_name)
        .gte('timestamp', new Date(Date.now() - 5 * 60 * 1000).toISOString()) // Last 5 minutes
        .limit(1);

      if (error) {
        console.error('Duplicate check failed:', error);
        return false; // Assume not duplicate if check fails
      }

      return (existingLogs?.length || 0) > 0;

    } catch (error) {
      console.error('Duplicate detection failed:', error);
      return false;
    }
  }

  // Webhook rate limiting
  public async isRateLimited(gatewayName: string, windowMinutes: number = 1, maxRequests: number = 100): Promise<boolean> {
    try {
      const windowStart = new Date(Date.now() - windowMinutes * 60 * 1000);
      
      const { data: recentWebhooks, error } = await supabase
        .from('payment_webhook_logs')
        .select('id')
        .eq('gateway_name', gatewayName)
        .gte('timestamp', windowStart.toISOString());

      if (error) {
        console.error('Rate limit check failed:', error);
        return false; // Allow if check fails
      }

      return (recentWebhooks?.length || 0) >= maxRequests;

    } catch (error) {
      console.error('Rate limiting check failed:', error);
      return false;
    }
  }
}

// Export singleton instance
export const paymentWebhookService = PaymentWebhookService.getInstance();