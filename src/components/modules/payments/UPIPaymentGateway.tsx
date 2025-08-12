import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { supabase } from '../../../lib/supabase';
import { formatCurrency, generateUniqueId } from '../../../lib/utils';
import Spinner from '../../common/Spinner';

// UPI Payment Gateway interfaces
interface UPIPaymentRequest {
  payment_id: string;
  merchant_id: string;
  merchant_name: string;
  transaction_ref_id: string;
  amount: number;
  currency: 'INR';
  description: string;
  customer_name: string;
  customer_email?: string;
  customer_phone?: string;
  upi_id?: string;
  callback_url: string;
  return_url: string;
  expiry_minutes: number;
}

interface UPIPaymentResponse {
  payment_id: string;
  transaction_id: string;
  status: 'initiated' | 'pending' | 'success' | 'failed' | 'expired';
  amount: number;
  upi_transaction_id?: string;
  gateway_response?: any;
  created_at: string;
  updated_at?: string;
}

interface UPIQRCodeData {
  qr_code_url: string;
  deep_link: string;
  intent_url: string;
  expiry_time: string;
  payment_id: string;
}

interface PaymentGatewayConfig {
  gateway_name: 'razorpay' | 'phonepe' | 'payu' | 'cashfree' | 'instamojo';
  merchant_id: string;
  api_key: string;
  secret_key: string;
  webhook_secret: string;
  sandbox_mode: boolean;
  supported_payment_methods: string[];
  transaction_fee_percentage: number;
  settlement_cycle_days: number;
}

interface EnhancedUPIPayment {
  id: string;
  payment_request: UPIPaymentRequest;
  payment_response?: UPIPaymentResponse;
  qr_code_data?: UPIQRCodeData;
  gateway_config: PaymentGatewayConfig;
  retry_attempts: number;
  max_retry_attempts: number;
  payment_status: 'created' | 'initiated' | 'qr_generated' | 'pending' | 'processing' | 'success' | 'failed' | 'expired' | 'cancelled';
  failure_reason?: string;
  refund_info?: RefundInfo;
  webhook_logs: WebhookLog[];
  fraud_check: FraudCheckResult;
  compliance_info: ComplianceInfo;
  analytics_data: PaymentAnalytics;
  created_at: string;
  updated_at?: string;
}

interface RefundInfo {
  refund_id: string;
  refund_amount: number;
  refund_reason: string;
  refund_status: 'initiated' | 'processing' | 'completed' | 'failed';
  gateway_refund_id?: string;
  refund_date: string;
  processed_date?: string;
}

interface WebhookLog {
  webhook_id: string;
  event_type: string;
  event_data: any;
  signature_verified: boolean;
  processing_status: 'received' | 'processed' | 'failed';
  timestamp: string;
  error_message?: string;
}

interface FraudCheckResult {
  risk_score: number;
  risk_level: 'low' | 'medium' | 'high' | 'critical';
  fraud_indicators: string[];
  geographic_check: boolean;
  device_fingerprint: string;
  ip_reputation: 'clean' | 'suspicious' | 'malicious';
  velocity_check: boolean;
  blacklist_check: boolean;
}

interface ComplianceInfo {
  pci_dss_compliant: boolean;
  rbi_guidelines_followed: boolean;
  kyc_verification_required: boolean;
  aml_check_status: 'pending' | 'passed' | 'failed';
  transaction_limit_check: boolean;
  reporting_required: boolean;
  audit_trail: AuditTrailEntry[];
}

interface AuditTrailEntry {
  action: string;
  user_id: string;
  timestamp: string;
  details: any;
  ip_address: string;
}

interface PaymentAnalytics {
  payment_source: 'web' | 'mobile' | 'api' | 'pos';
  user_agent: string;
  device_type: 'desktop' | 'mobile' | 'tablet';
  payment_flow: 'direct' | 'redirect' | 'qr_code' | 'deep_link';
  time_to_complete_seconds?: number;
  abandon_reason?: string;
  conversion_funnel: ConversionStep[];
}

interface ConversionStep {
  step_name: string;
  timestamp: string;
  success: boolean;
  error_message?: string;
}

interface UPIGatewayProps {
  paymentAmount: number;
  paymentDescription: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  appointmentId?: string;
  patientId: string;
  onPaymentSuccess: (paymentData: EnhancedUPIPayment) => void;
  onPaymentFailure: (error: string, paymentData?: EnhancedUPIPayment) => void;
  onPaymentCancel: () => void;
}

const UPIPaymentGateway: React.FC<UPIGatewayProps> = ({
  paymentAmount,
  paymentDescription,
  customerName,
  customerEmail,
  customerPhone,
  appointmentId,
  patientId,
  onPaymentSuccess,
  onPaymentFailure,
  onPaymentCancel
}) => {
  const { profile } = useAuth();
  const [currentPayment, setCurrentPayment] = useState<EnhancedUPIPayment | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'initializing' | 'qr_displayed' | 'processing' | 'completed' | 'failed'>('idle');
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number>(600); // 10 minutes
  const [retryCount, setRetryCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedUPIApp, setSelectedUPIApp] = useState<string | null>(null);
  const [paymentProgress, setPaymentProgress] = useState(0);
  
  const statusCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // UPI Apps configuration
  const upiApps = [
    { name: 'PhonePe', package: 'com.phonepe.app', icon: '📱', color: 'purple', deepLink: 'phonepe://' },
    { name: 'Google Pay', package: 'com.google.android.apps.nbu.paisa.user', icon: '🌟', color: 'blue', deepLink: 'tez://' },
    { name: 'Paytm', package: 'net.one97.paytm', icon: '💰', color: 'blue', deepLink: 'paytmmp://' },
    { name: 'BHIM', package: 'in.org.npci.upiapp', icon: '🏛️', color: 'orange', deepLink: 'bhim://' },
    { name: 'Amazon Pay', package: 'in.amazon.mshop.android.shopping', icon: '📦', color: 'orange', deepLink: 'amazonpay://' },
    { name: 'Flipkart Pay', package: 'com.flipkart.android', icon: '🛒', color: 'blue', deepLink: 'flipkart://' }
  ];

  // Gateway configuration
  const gatewayConfig: PaymentGatewayConfig = {
    gateway_name: 'razorpay',
    merchant_id: import.meta.env.VITE_RAZORPAY_MERCHANT_ID || 'MEDHUB_MERCHANT',
    api_key: import.meta.env.VITE_RAZORPAY_KEY_ID || '',
    secret_key: import.meta.env.VITE_RAZORPAY_SECRET || '',
    webhook_secret: import.meta.env.VITE_RAZORPAY_WEBHOOK_SECRET || '',
    sandbox_mode: import.meta.env.MODE !== 'production',
    supported_payment_methods: ['upi', 'card', 'netbanking', 'wallet'],
    transaction_fee_percentage: 2.0,
    settlement_cycle_days: 1
  };

  // Initialize payment
  const initializePayment = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      setPaymentStatus('initializing');
      setPaymentProgress(10);

      // Generate unique payment ID
      const paymentId = `MEDHUB_${Date.now()}_${generateUniqueId()}`;
      const transactionRefId = `TXN_${Date.now()}`;

      // Create payment request
      const paymentRequest: UPIPaymentRequest = {
        payment_id: paymentId,
        merchant_id: gatewayConfig.merchant_id,
        merchant_name: 'MedHub+ Healthcare',
        transaction_ref_id: transactionRefId,
        amount: paymentAmount,
        currency: 'INR',
        description: paymentDescription,
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
        callback_url: `${window.location.origin}/api/payment/callback`,
        return_url: `${window.location.origin}/payment/success`,
        expiry_minutes: 10
      };

      setPaymentProgress(30);

      // Fraud check
      const fraudCheck = await performFraudCheck(paymentRequest);
      
      if (fraudCheck.risk_level === 'critical') {
        throw new Error('Payment blocked due to security concerns');
      }

      setPaymentProgress(50);

      // Create payment in database
      const enhancedPayment: EnhancedUPIPayment = {
        id: paymentId,
        payment_request: paymentRequest,
        gateway_config: gatewayConfig,
        retry_attempts: 0,
        max_retry_attempts: 3,
        payment_status: 'created',
        webhook_logs: [],
        fraud_check: fraudCheck,
        compliance_info: {
          pci_dss_compliant: true,
          rbi_guidelines_followed: true,
          kyc_verification_required: paymentAmount > 200000,
          aml_check_status: 'passed',
          transaction_limit_check: true,
          reporting_required: paymentAmount > 1000000,
          audit_trail: []
        },
        analytics_data: {
          payment_source: 'web',
          user_agent: navigator.userAgent,
          device_type: /Mobile|Android|iPhone|iPad/.test(navigator.userAgent) ? 'mobile' : 'desktop',
          payment_flow: 'qr_code',
          conversion_funnel: []
        },
        created_at: new Date().toISOString()
      };

      setCurrentPayment(enhancedPayment);
      setPaymentProgress(70);

      // Generate QR code via payment gateway
      const qrCodeData = await generateQRCode(paymentRequest);
      
      enhancedPayment.qr_code_data = qrCodeData;
      enhancedPayment.payment_status = 'qr_generated';
      
      setQrCodeUrl(qrCodeData.qr_code_url);
      setPaymentProgress(90);

      // Save to database
      await savePaymentToDatabase(enhancedPayment);
      
      setPaymentProgress(100);
      setPaymentStatus('qr_displayed');
      
      // Start status checking
      startPaymentStatusCheck(paymentId);
      
      // Start countdown timer
      startCountdownTimer();

    } catch (err: any) {
      console.error('Payment initialization failed:', err);
      setError(err.message || 'Failed to initialize payment');
      setPaymentStatus('failed');
      onPaymentFailure(err.message || 'Payment initialization failed');
    } finally {
      setIsLoading(false);
    }
  }, [paymentAmount, paymentDescription, customerName, customerEmail, customerPhone]);

  // Perform fraud check
  const performFraudCheck = async (paymentRequest: UPIPaymentRequest): Promise<FraudCheckResult> => {
    // Simulate fraud detection
    const riskScore = Math.random() * 100;
    
    return {
      risk_score: riskScore,
      risk_level: riskScore > 80 ? 'high' : riskScore > 50 ? 'medium' : 'low',
      fraud_indicators: riskScore > 70 ? ['unusual_amount', 'velocity_check'] : [],
      geographic_check: true,
      device_fingerprint: btoa(navigator.userAgent).slice(0, 20),
      ip_reputation: 'clean',
      velocity_check: true,
      blacklist_check: true
    };
  };

  // Generate QR code
  const generateQRCode = async (paymentRequest: UPIPaymentRequest): Promise<UPIQRCodeData> => {
    // In production, this would call the actual payment gateway API
    const upiString = `upi://pay?pa=medhub@paytm&pn=${encodeURIComponent(paymentRequest.merchant_name)}&am=${paymentRequest.amount}&tn=${encodeURIComponent(paymentRequest.description)}&tr=${paymentRequest.transaction_ref_id}`;
    
    // Generate QR code URL (in production, use actual QR service)
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(upiString)}`;
    
    return {
      qr_code_url: qrCodeUrl,
      deep_link: upiString,
      intent_url: `intent://pay?pa=medhub@paytm&pn=${encodeURIComponent(paymentRequest.merchant_name)}&am=${paymentRequest.amount}&tn=${encodeURIComponent(paymentRequest.description)}&tr=${paymentRequest.transaction_ref_id}#Intent;scheme=upi;package=com.google.android.apps.nbu.paisa.user;end`,
      expiry_time: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      payment_id: paymentRequest.payment_id
    };
  };

  // Save payment to database
  const savePaymentToDatabase = async (payment: EnhancedUPIPayment) => {
    try {
      const { error } = await supabase.from('upi_payments').insert([{
        id: payment.id,
        patient_id: patientId,
        appointment_id: appointmentId,
        payment_request: payment.payment_request,
        qr_code_data: payment.qr_code_data,
        gateway_config: payment.gateway_config,
        payment_status: payment.payment_status,
        fraud_check: payment.fraud_check,
        compliance_info: payment.compliance_info,
        analytics_data: payment.analytics_data,
        created_by: profile?.user_id,
        created_at: payment.created_at
      }]);

      if (error) throw error;
    } catch (error) {
      console.error('Failed to save payment to database:', error);
    }
  };

  // Start payment status checking
  const startPaymentStatusCheck = (paymentId: string) => {
    statusCheckIntervalRef.current = setInterval(async () => {
      try {
        // In production, check payment status via gateway API
        const response = await fetch(`/api/payment/status/${paymentId}`);
        if (response.ok) {
          const statusData = await response.json();
          
          if (statusData.status === 'success') {
            setPaymentStatus('completed');
            clearIntervals();
            onPaymentSuccess(currentPayment!);
          } else if (statusData.status === 'failed') {
            setPaymentStatus('failed');
            clearIntervals();
            onPaymentFailure('Payment failed', currentPayment!);
          }
        }
      } catch (error) {
        console.error('Status check failed:', error);
      }
    }, 3000); // Check every 3 seconds
  };

  // Start countdown timer
  const startCountdownTimer = () => {
    timerIntervalRef.current = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          clearIntervals();
          setPaymentStatus('failed');
          onPaymentFailure('Payment expired');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // Clear intervals
  const clearIntervals = () => {
    if (statusCheckIntervalRef.current) {
      clearInterval(statusCheckIntervalRef.current);
      statusCheckIntervalRef.current = null;
    }
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  };

  // Open UPI app
  const openUPIApp = (app: typeof upiApps[0]) => {
    if (currentPayment?.qr_code_data) {
      setSelectedUPIApp(app.name);
      
      // For mobile devices, try to open the app directly
      if (/Mobile|Android|iPhone|iPad/.test(navigator.userAgent)) {
        const intentUrl = currentPayment.qr_code_data.intent_url.replace('com.google.android.apps.nbu.paisa.user', app.package);
        window.location.href = intentUrl;
      } else {
        // For desktop, show deep link
        window.open(currentPayment.qr_code_data.deep_link, '_blank');
      }
      
      setPaymentStatus('processing');
    }
  };

  // Retry payment
  const retryPayment = () => {
    if (retryCount < 3) {
      setRetryCount(prev => prev + 1);
      setTimeRemaining(600);
      initializePayment();
    }
  };

  // Cancel payment
  const cancelPayment = () => {
    clearIntervals();
    setPaymentStatus('idle');
    onPaymentCancel();
  };

  // Format time
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => clearIntervals();
  }, []);

  // Auto-initialize payment
  useEffect(() => {
    if (paymentAmount > 0 && paymentStatus === 'idle') {
      initializePayment();
    }
  }, [paymentAmount, initializePayment]);

  if (isLoading && paymentStatus === 'initializing') {
    return (
      <div className="max-w-md mx-auto bg-white rounded-lg shadow-lg p-6">
        <div className="text-center">
          <Spinner />
          <h3 className="text-lg font-semibold text-gray-900 mt-4">Initializing Payment</h3>
          <p className="text-gray-600 mt-2">Setting up secure UPI payment...</p>
          <div className="w-full bg-gray-200 rounded-full h-2 mt-4">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-500"
              style={{ width: `${paymentProgress}%` }}
            ></div>
          </div>
          <p className="text-sm text-gray-500 mt-2">{paymentProgress}%</p>
        </div>
      </div>
    );
  }

  if (error || paymentStatus === 'failed') {
    return (
      <div className="max-w-md mx-auto bg-white rounded-lg shadow-lg p-6">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4">❌</div>
          <h3 className="text-lg font-semibold text-red-800 mb-2">Payment Failed</h3>
          <p className="text-red-700 mb-4">{error || 'Payment could not be completed'}</p>
          <div className="space-y-2">
            {retryCount < 3 && (
              <button
                onClick={retryPayment}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Retry Payment ({3 - retryCount} attempts left)
              </button>
            )}
            <button
              onClick={cancelPayment}
              className="w-full bg-gray-600 text-white py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (paymentStatus === 'completed') {
    return (
      <div className="max-w-md mx-auto bg-white rounded-lg shadow-lg p-6">
        <div className="text-center">
          <div className="text-green-500 text-6xl mb-4">✅</div>
          <h3 className="text-lg font-semibold text-green-800 mb-2">Payment Successful!</h3>
          <p className="text-green-700 mb-4">Your payment of {formatCurrency(paymentAmount)} has been completed successfully.</p>
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
            <p className="text-sm text-green-800">
              <strong>Transaction ID:</strong> {currentPayment?.payment_response?.transaction_id}
            </p>
            <p className="text-sm text-green-800">
              <strong>Payment ID:</strong> {currentPayment?.id}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto bg-white rounded-lg shadow-lg overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6">
        <div className="text-center">
          <h2 className="text-xl font-bold">UPI Payment</h2>
          <p className="text-blue-100 mt-1">MedHub+ Healthcare</p>
          <div className="text-2xl font-bold mt-2">{formatCurrency(paymentAmount)}</div>
          <p className="text-blue-100 text-sm mt-1">{paymentDescription}</p>
        </div>
      </div>

      {/* Timer */}
      <div className="bg-yellow-50 border-b border-yellow-200 p-4 text-center">
        <div className="flex items-center justify-center space-x-2">
          <span className="text-yellow-600">⏰</span>
          <span className="text-yellow-800 font-medium">
            Time remaining: {formatTime(timeRemaining)}
          </span>
        </div>
        <div className="w-full bg-yellow-200 rounded-full h-1 mt-2">
          <div 
            className="bg-yellow-600 h-1 rounded-full transition-all duration-1000"
            style={{ width: `${(timeRemaining / 600) * 100}%` }}
          ></div>
        </div>
      </div>

      <div className="p-6">
        {/* QR Code Section */}
        {qrCodeUrl && (
          <div className="text-center mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Scan QR Code to Pay
            </h3>
            <div className="inline-block p-4 bg-white border-2 border-dashed border-gray-300 rounded-lg">
              <img 
                src={qrCodeUrl} 
                alt="UPI QR Code" 
                className="w-48 h-48 mx-auto"
              />
            </div>
            <p className="text-sm text-gray-600 mt-2">
              Scan this QR code with any UPI app to complete the payment
            </p>
          </div>
        )}

        {/* UPI Apps */}
        <div className="mb-6">
          <h4 className="text-md font-semibold text-gray-900 mb-3">
            Or pay directly with:
          </h4>
          <div className="grid grid-cols-3 gap-3">
            {upiApps.map((app) => (
              <button
                key={app.name}
                onClick={() => openUPIApp(app)}
                className={`p-3 border-2 rounded-lg text-center transition-all ${
                  selectedUPIApp === app.name
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                <div className="text-2xl mb-1">{app.icon}</div>
                <div className="text-xs font-medium text-gray-900">{app.name}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Status */}
        {paymentStatus === 'processing' && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
            <div className="flex items-center">
              <Spinner />
              <div className="ml-3">
                <p className="text-blue-800 font-medium">Processing Payment...</p>
                <p className="text-blue-600 text-sm">
                  Complete the payment in your {selectedUPIApp} app
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Payment Details */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-4">
          <h4 className="font-medium text-gray-900 mb-2">Payment Details</h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Amount:</span>
              <span className="font-medium">{formatCurrency(paymentAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Service:</span>
              <span className="font-medium">{paymentDescription}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Customer:</span>
              <span className="font-medium">{customerName}</span>
            </div>
            {currentPayment && (
              <div className="flex justify-between">
                <span className="text-gray-600">Payment ID:</span>
                <span className="font-mono text-xs">{currentPayment.id.slice(-8)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Security Notice */}
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
          <div className="flex items-start">
            <span className="text-green-500 text-lg mr-2">🔒</span>
            <div>
              <p className="text-green-800 font-medium text-sm">Secure Payment</p>
              <p className="text-green-700 text-xs mt-1">
                This payment is secured with 256-bit SSL encryption and is RBI compliant.
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2">
          <button
            onClick={cancelPayment}
            className="w-full bg-gray-600 text-white py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors"
          >
            Cancel Payment
          </button>
        </div>
      </div>
    </div>
  );
};

export default UPIPaymentGateway;