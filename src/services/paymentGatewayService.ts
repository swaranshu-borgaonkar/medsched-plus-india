import { supabase } from '../lib/supabase';

// Payment Gateway Service - Production-ready implementation
export interface PaymentGatewayConfig {
  gateway_name: 'razorpay' | 'phonepe' | 'payu' | 'cashfree' | 'instamojo';
  merchant_id: string;
  api_key: string;
  secret_key: string;
  webhook_secret: string;
  sandbox_mode: boolean;
  base_url: string;
  supported_methods: string[];
}

export interface PaymentRequest {
  payment_id: string;
  amount: number;
  currency: string;
  description: string;
  customer_name: string;
  customer_email?: string;
  customer_phone?: string;
  order_id?: string;
  callback_url: string;
  return_url: string;
  cancel_url: string;
}

export interface PaymentResponse {
  success: boolean;
  payment_id: string;
  gateway_payment_id?: string;
  gateway_order_id?: string;
  status: 'created' | 'pending' | 'success' | 'failed' | 'cancelled';
  payment_url?: string;
  qr_code_url?: string;
  deep_link?: string;
  error_message?: string;
  gateway_response?: any;
}

export interface WebhookVerification {
  is_valid: boolean;
  event_type: string;
  payment_id: string;
  status: string;
  error_message?: string;
}

class PaymentGatewayService {
  private static instance: PaymentGatewayService;
  private configs: Map<string, PaymentGatewayConfig> = new Map();
  
  public static getInstance(): PaymentGatewayService {
    if (!PaymentGatewayService.instance) {
      PaymentGatewayService.instance = new PaymentGatewayService();
    }
    return PaymentGatewayService.instance;
  }

  constructor() {
    this.initializeConfigs();
  }

  private initializeConfigs(): void {
    // Razorpay Configuration
    this.configs.set('razorpay', {
      gateway_name: 'razorpay',
      merchant_id: import.meta.env.VITE_RAZORPAY_MERCHANT_ID || '',
      api_key: import.meta.env.VITE_RAZORPAY_KEY_ID || '',
      secret_key: import.meta.env.VITE_RAZORPAY_SECRET || '',
      webhook_secret: import.meta.env.VITE_RAZORPAY_WEBHOOK_SECRET || '',
      sandbox_mode: import.meta.env.MODE !== 'production',
      base_url: 'https://api.razorpay.com/v1',
      supported_methods: ['upi', 'card', 'netbanking', 'wallet', 'emi']
    });

    // PhonePe Configuration
    this.configs.set('phonepe', {
      gateway_name: 'phonepe',
      merchant_id: import.meta.env.VITE_PHONEPE_MERCHANT_ID || '',
      api_key: import.meta.env.VITE_PHONEPE_API_KEY || '',
      secret_key: import.meta.env.VITE_PHONEPE_SECRET || '',
      webhook_secret: import.meta.env.VITE_PHONEPE_WEBHOOK_SECRET || '',
      sandbox_mode: import.meta.env.MODE !== 'production',
      base_url: import.meta.env.MODE === 'production' 
        ? 'https://api.phonepe.com/apis/hermes' 
        : 'https://api-preprod.phonepe.com/apis/pg-sandbox',
      supported_methods: ['upi', 'card', 'netbanking', 'wallet']
    });

    // PayU Configuration
    this.configs.set('payu', {
      gateway_name: 'payu',
      merchant_id: import.meta.env.VITE_PAYU_MERCHANT_ID || '',
      api_key: import.meta.env.VITE_PAYU_KEY || '',
      secret_key: import.meta.env.VITE_PAYU_SALT || '',
      webhook_secret: import.meta.env.VITE_PAYU_WEBHOOK_SECRET || '',
      sandbox_mode: import.meta.env.MODE !== 'production',
      base_url: import.meta.env.MODE === 'production' 
        ? 'https://secure.payu.in' 
        : 'https://test.payu.in',
      supported_methods: ['upi', 'card', 'netbanking', 'wallet', 'emi', 'cash_card']
    });

    // Cashfree Configuration  
    this.configs.set('cashfree', {
      gateway_name: 'cashfree',
      merchant_id: import.meta.env.VITE_CASHFREE_APP_ID || '',
      api_key: import.meta.env.VITE_CASHFREE_CLIENT_ID || '',
      secret_key: import.meta.env.VITE_CASHFREE_CLIENT_SECRET || '',
      webhook_secret: import.meta.env.VITE_CASHFREE_WEBHOOK_SECRET || '',
      sandbox_mode: import.meta.env.MODE !== 'production',
      base_url: import.meta.env.MODE === 'production' 
        ? 'https://api.cashfree.com/pg' 
        : 'https://sandbox.cashfree.com/pg',
      supported_methods: ['upi', 'card', 'netbanking', 'wallet', 'paylater']
    });
  }

  // Razorpay Implementation
  public async createRazorpayPayment(request: PaymentRequest): Promise<PaymentResponse> {
    try {
      const config = this.configs.get('razorpay')!;
      
      const orderData = {
        amount: request.amount * 100, // Convert to paise
        currency: request.currency,
        receipt: request.payment_id,
        notes: {
          description: request.description,
          customer_name: request.customer_name,
          customer_email: request.customer_email,
          customer_phone: request.customer_phone
        }
      };

      // In production, make actual API call to Razorpay
      const response = await fetch(`${config.base_url}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${btoa(`${config.api_key}:${config.secret_key}`)}`
        },
        body: JSON.stringify(orderData)
      });

      if (!response.ok) {
        throw new Error(`Razorpay API error: ${response.statusText}`);
      }

      const orderResult = await response.json();

      // Generate UPI QR code for the payment
      const upiString = `upi://pay?pa=medhub@razorpay&pn=MedHub Healthcare&am=${request.amount}&tn=${encodeURIComponent(request.description)}&tr=${request.payment_id}`;
      const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(upiString)}`;

      return {
        success: true,
        payment_id: request.payment_id,
        gateway_payment_id: orderResult.id,
        gateway_order_id: orderResult.id,
        status: 'created',
        payment_url: `${window.location.origin}/payment/razorpay/${orderResult.id}`,
        qr_code_url: qrCodeUrl,
        deep_link: upiString,
        gateway_response: orderResult
      };

    } catch (error: any) {
      return {
        success: false,
        payment_id: request.payment_id,
        status: 'failed',
        error_message: error.message
      };
    }
  }

  // PhonePe Implementation
  public async createPhonePePayment(request: PaymentRequest): Promise<PaymentResponse> {
    try {
      const config = this.configs.get('phonepe')!;
      
      const paymentRequest = {
        merchantId: config.merchant_id,
        merchantTransactionId: request.payment_id,
        merchantUserId: `USER_${Date.now()}`,
        amount: request.amount * 100, // Convert to paise
        redirectUrl: request.return_url,
        redirectMode: 'POST',
        callbackUrl: request.callback_url,
        mobileNumber: request.customer_phone?.replace(/\D/g, ''),
        paymentInstrument: {
          type: 'PAY_PAGE'
        }
      };

      // Create base64 encoded payload
      const payload = btoa(JSON.stringify(paymentRequest));
      
      // Create checksum
      const checksum = await this.createPhonePeChecksum(payload, '/pg/v1/pay', config.secret_key);

      const headers = {
        'Content-Type': 'application/json',
        'X-VERIFY': checksum,
        'X-MERCHANT-ID': config.merchant_id
      };

      const response = await fetch(`${config.base_url}/pg/v1/pay`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ request: payload })
      });

      if (!response.ok) {
        throw new Error(`PhonePe API error: ${response.statusText}`);
      }

      const result = await response.json();

      if (result.success) {
        return {
          success: true,
          payment_id: request.payment_id,
          gateway_payment_id: result.data.merchantTransactionId,
          status: 'created',
          payment_url: result.data.instrumentResponse.redirectInfo.url,
          gateway_response: result
        };
      } else {
        throw new Error(result.message || 'PhonePe payment creation failed');
      }

    } catch (error: any) {
      return {
        success: false,
        payment_id: request.payment_id,
        status: 'failed',
        error_message: error.message
      };
    }
  }

  // PayU Implementation
  public async createPayUPayment(request: PaymentRequest): Promise<PaymentResponse> {
    try {
      const config = this.configs.get('payu')!;
      
      const paymentData = {
        key: config.api_key,
        txnid: request.payment_id,
        amount: request.amount.toString(),
        productinfo: request.description,
        firstname: request.customer_name,
        email: request.customer_email || 'customer@medhub.com',
        phone: request.customer_phone || '9999999999',
        surl: request.return_url,
        furl: request.cancel_url,
        service_provider: 'payu_paisa'
      };

      // Create hash
      const hashString = `${config.api_key}|${paymentData.txnid}|${paymentData.amount}|${paymentData.productinfo}|${paymentData.firstname}|${paymentData.email}|||||||||||${config.secret_key}`;
      const hash = await this.createSHA512Hash(hashString);
      
      const formData = new FormData();
      Object.entries({ ...paymentData, hash }).forEach(([key, value]) => {
        formData.append(key, value as string);
      });

      // Generate payment URL
      const paymentUrl = `${config.base_url}/_payment`;

      return {
        success: true,
        payment_id: request.payment_id,
        gateway_payment_id: request.payment_id,
        status: 'created',
        payment_url: paymentUrl,
        gateway_response: { paymentData, hash }
      };

    } catch (error: any) {
      return {
        success: false,
        payment_id: request.payment_id,
        status: 'failed',
        error_message: error.message
      };
    }
  }

  // Cashfree Implementation
  public async createCashfreePayment(request: PaymentRequest): Promise<PaymentResponse> {
    try {
      const config = this.configs.get('cashfree')!;
      
      const paymentRequest = {
        order_id: request.payment_id,
        order_amount: request.amount,
        order_currency: request.currency,
        customer_details: {
          customer_id: `CUST_${Date.now()}`,
          customer_name: request.customer_name,
          customer_email: request.customer_email || 'customer@medhub.com',
          customer_phone: request.customer_phone || '9999999999'
        },
        order_meta: {
          return_url: request.return_url,
          notify_url: request.callback_url
        }
      };

      const headers = {
        'Content-Type': 'application/json',
        'x-client-id': config.api_key,
        'x-client-secret': config.secret_key,
        'x-api-version': '2022-09-01'
      };

      const response = await fetch(`${config.base_url}/orders`, {
        method: 'POST',
        headers,
        body: JSON.stringify(paymentRequest)
      });

      if (!response.ok) {
        throw new Error(`Cashfree API error: ${response.statusText}`);
      }

      const result = await response.json();

      // Create payment session
      const sessionResponse = await fetch(`${config.base_url}/orders/${result.order_id}/payments/sessions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({})
      });

      if (!sessionResponse.ok) {
        throw new Error(`Cashfree session creation error: ${sessionResponse.statusText}`);
      }

      const sessionResult = await sessionResponse.json();

      return {
        success: true,
        payment_id: request.payment_id,
        gateway_payment_id: result.order_id,
        status: 'created',
        payment_url: sessionResult.payment_link,
        gateway_response: { order: result, session: sessionResult }
      };

    } catch (error: any) {
      return {
        success: false,
        payment_id: request.payment_id,
        status: 'failed',
        error_message: error.message
      };
    }
  }

  // Webhook verification methods
  public async verifyRazorpayWebhook(payload: string, signature: string): Promise<WebhookVerification> {
    try {
      const config = this.configs.get('razorpay')!;
      
      // Verify signature using crypto
      const expectedSignature = await this.createHMACSHA256(payload, config.webhook_secret);
      
      if (signature !== expectedSignature) {
        return {
          is_valid: false,
          event_type: '',
          payment_id: '',
          status: '',
          error_message: 'Invalid signature'
        };
      }

      const event = JSON.parse(payload);
      
      return {
        is_valid: true,
        event_type: event.event,
        payment_id: event.payload.payment.entity.order_id,
        status: event.payload.payment.entity.status
      };

    } catch (error: any) {
      return {
        is_valid: false,
        event_type: '',
        payment_id: '',
        status: '',
        error_message: error.message
      };
    }
  }

  public async verifyPhonePeWebhook(payload: string, checksum: string): Promise<WebhookVerification> {
    try {
      const config = this.configs.get('phonepe')!;
      
      // Verify checksum
      const expectedChecksum = await this.createPhonePeChecksum(payload, '/pg/v1/status', config.secret_key);
      
      if (checksum !== expectedChecksum) {
        return {
          is_valid: false,
          event_type: '',
          payment_id: '',
          status: '',
          error_message: 'Invalid checksum'
        };
      }

      const event = JSON.parse(atob(payload));
      
      return {
        is_valid: true,
        event_type: 'PAYMENT_SUCCESS',
        payment_id: event.merchantTransactionId,
        status: event.responseCode === 'SUCCESS' ? 'success' : 'failed'
      };

    } catch (error: any) {
      return {
        is_valid: false,
        event_type: '',
        payment_id: '',
        status: '',
        error_message: error.message
      };
    }
  }

  // Payment status checking
  public async checkPaymentStatus(gatewayName: string, paymentId: string): Promise<any> {
    switch (gatewayName) {
      case 'razorpay':
        return this.checkRazorpayStatus(paymentId);
      case 'phonepe':
        return this.checkPhonePeStatus(paymentId);
      case 'payu':
        return this.checkPayUStatus(paymentId);
      case 'cashfree':
        return this.checkCashfreeStatus(paymentId);
      default:
        throw new Error(`Unsupported gateway: ${gatewayName}`);
    }
  }

  private async checkRazorpayStatus(paymentId: string): Promise<any> {
    const config = this.configs.get('razorpay')!;
    
    const response = await fetch(`${config.base_url}/orders/${paymentId}`, {
      headers: {
        'Authorization': `Basic ${btoa(`${config.api_key}:${config.secret_key}`)}`
      }
    });

    if (!response.ok) {
      throw new Error(`Razorpay status check failed: ${response.statusText}`);
    }

    return response.json();
  }

  private async checkPhonePeStatus(paymentId: string): Promise<any> {
    const config = this.configs.get('phonepe')!;
    
    const checksum = await this.createPhonePeChecksum('', `/pg/v1/status/${config.merchant_id}/${paymentId}`, config.secret_key);
    
    const response = await fetch(`${config.base_url}/pg/v1/status/${config.merchant_id}/${paymentId}`, {
      headers: {
        'Content-Type': 'application/json',
        'X-VERIFY': checksum,
        'X-MERCHANT-ID': config.merchant_id
      }
    });

    if (!response.ok) {
      throw new Error(`PhonePe status check failed: ${response.statusText}`);
    }

    return response.json();
  }

  private async checkPayUStatus(paymentId: string): Promise<any> {
    const config = this.configs.get('payu')!;
    
    const response = await fetch(`${config.base_url}/merchant/postservice?form=2`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        key: config.api_key,
        command: 'verify_payment',
        hash: await this.createSHA512Hash(`${config.api_key}|verify_payment|${paymentId}|${config.secret_key}`),
        var1: paymentId
      })
    });

    if (!response.ok) {
      throw new Error(`PayU status check failed: ${response.statusText}`);
    }

    return response.json();
  }

  private async checkCashfreeStatus(paymentId: string): Promise<any> {
    const config = this.configs.get('cashfree')!;
    
    const response = await fetch(`${config.base_url}/orders/${paymentId}`, {
      headers: {
        'x-client-id': config.api_key,
        'x-client-secret': config.secret_key,
        'x-api-version': '2022-09-01'
      }
    });

    if (!response.ok) {
      throw new Error(`Cashfree status check failed: ${response.statusText}`);
    }

    return response.json();
  }

  // Utility methods for cryptographic operations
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

  private async createSHA512Hash(data: string): Promise<string> {
    const encoder = new TextEncoder();
    const hashBuffer = await crypto.subtle.digest('SHA-512', encoder.encode(data));
    return Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  private async createPhonePeChecksum(payload: string, endpoint: string, secretKey: string): Promise<string> {
    const data = payload + endpoint + secretKey;
    const hash = await this.createSHA256Hash(data);
    return hash + '###1';
  }

  private async createSHA256Hash(data: string): Promise<string> {
    const encoder = new TextEncoder();
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(data));
    return Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  // Database logging
  public async logPaymentTransaction(paymentData: any): Promise<void> {
    try {
      const { error } = await supabase.from('payment_transactions').insert([{
        payment_id: paymentData.payment_id,
        gateway_name: paymentData.gateway_name,
        amount: paymentData.amount,
        currency: paymentData.currency,
        status: paymentData.status,
        gateway_response: paymentData.gateway_response,
        customer_info: paymentData.customer_info,
        created_at: new Date().toISOString()
      }]);

      if (error) {
        console.error('Failed to log payment transaction:', error);
      }
    } catch (error) {
      console.error('Database logging error:', error);
    }
  }

  // Refund processing
  public async processRefund(gatewayName: string, paymentId: string, amount: number, reason: string): Promise<any> {
    switch (gatewayName) {
      case 'razorpay':
        return this.processRazorpayRefund(paymentId, amount, reason);
      case 'phonepe':
        return this.processPhonePeRefund(paymentId, amount, reason);
      case 'payu':
        return this.processPayURefund(paymentId, amount, reason);
      case 'cashfree':
        return this.processCashfreeRefund(paymentId, amount, reason);
      default:
        throw new Error(`Refund not supported for gateway: ${gatewayName}`);
    }
  }

  private async processRazorpayRefund(paymentId: string, amount: number, reason: string): Promise<any> {
    const config = this.configs.get('razorpay')!;
    
    const response = await fetch(`${config.base_url}/payments/${paymentId}/refund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${btoa(`${config.api_key}:${config.secret_key}`)}`
      },
      body: JSON.stringify({
        amount: amount * 100, // Convert to paise
        notes: { reason }
      })
    });

    if (!response.ok) {
      throw new Error(`Razorpay refund failed: ${response.statusText}`);
    }

    return response.json();
  }

  private async processPhonePeRefund(paymentId: string, amount: number, reason: string): Promise<any> {
    const config = this.configs.get('phonepe')!;
    
    const refundRequest = {
      merchantId: config.merchant_id,
      merchantTransactionId: paymentId,
      originalTransactionId: paymentId,
      amount: amount * 100,
      callbackUrl: `${window.location.origin}/api/webhook/phonepe/refund`
    };

    const payload = btoa(JSON.stringify(refundRequest));
    const checksum = await this.createPhonePeChecksum(payload, '/pg/v1/refund', config.secret_key);

    const response = await fetch(`${config.base_url}/pg/v1/refund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-VERIFY': checksum,
        'X-MERCHANT-ID': config.merchant_id
      },
      body: JSON.stringify({ request: payload })
    });

    if (!response.ok) {
      throw new Error(`PhonePe refund failed: ${response.statusText}`);
    }

    return response.json();
  }

  private async processPayURefund(paymentId: string, amount: number, reason: string): Promise<any> {
    // PayU refund implementation
    const config = this.configs.get('payu')!;
    
    const refundData = {
      key: config.api_key,
      command: 'cancel_refund_transaction',
      hash: await this.createSHA512Hash(`${config.api_key}|cancel_refund_transaction|${paymentId}|${config.secret_key}`),
      var1: paymentId,
      var2: amount.toString(),
      var3: reason
    };

    const formData = new URLSearchParams();
    Object.entries(refundData).forEach(([key, value]) => {
      formData.append(key, value as string);
    });

    const response = await fetch(`${config.base_url}/merchant/postservice.php?form=2`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: formData
    });

    if (!response.ok) {
      throw new Error(`PayU refund failed: ${response.statusText}`);
    }

    return response.json();
  }

  private async processCashfreeRefund(paymentId: string, amount: number, reason: string): Promise<any> {
    const config = this.configs.get('cashfree')!;
    
    const response = await fetch(`${config.base_url}/orders/${paymentId}/refunds`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': config.api_key,
        'x-client-secret': config.secret_key,
        'x-api-version': '2022-09-01'
      },
      body: JSON.stringify({
        refund_amount: amount,
        refund_id: `REF_${Date.now()}`,
        refund_note: reason
      })
    });

    if (!response.ok) {
      throw new Error(`Cashfree refund failed: ${response.statusText}`);
    }

    return response.json();
  }

  // Get available payment methods for a gateway
  public getAvailablePaymentMethods(gatewayName: string): string[] {
    const config = this.configs.get(gatewayName);
    return config ? config.supported_methods : [];
  }

  // Get gateway configuration
  public getGatewayConfig(gatewayName: string): PaymentGatewayConfig | undefined {
    return this.configs.get(gatewayName);
  }

  // Health check for gateways
  public async performHealthCheck(): Promise<Map<string, boolean>> {
    const healthStatus = new Map<string, boolean>();
    
    // Skip health checks in development to avoid CORS issues
    if (import.meta.env.DEV) {
      console.log('🔧 Payment gateway health checks disabled in development mode');
      for (const gatewayName of this.configs.keys()) {
        healthStatus.set(gatewayName, true); // Assume healthy in dev
      }
      return healthStatus;
    }
    
    for (const [gatewayName, config] of this.configs.entries()) {
      try {
        // In production, these calls would go through your backend API
        // which would then call the payment gateways to avoid CORS issues
        const response = await fetch(`/api/payment-gateways/${gatewayName}/health`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });
        healthStatus.set(gatewayName, response.ok);
      } catch (error) {
        console.warn(`Payment gateway ${gatewayName} health check failed:`, error);
        healthStatus.set(gatewayName, false);
      }
    }
    
    return healthStatus;
  }
}

// Export singleton instance
export const paymentGatewayService = PaymentGatewayService.getInstance();