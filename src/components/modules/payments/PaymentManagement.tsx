import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { useTheme } from '../../../contexts/ThemeContext';
import { supabase, handleSupabaseError } from '../../../lib/supabase';
import { formatCurrency, formatDateTime } from '../../../lib/utils';
import { Button } from '../../ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { InlineSpinner } from '../../common/Spinner';
import UPIPaymentGateway from './UPIPaymentGateway';
import { paymentGatewayService } from '../../../services/paymentGatewayService';
import NotificationService from '../../../services/notificationService';
import {
  CreditCard,
  Smartphone,
  Receipt,
  Clock,
  CheckCircle,
  AlertCircle,
  Filter,
  Search,
  Download,
  Send,
  Wallet,
  Building2,
  QrCode,
  ArrowUpRight,
  ArrowDownLeft,
  TrendingUp,
  DollarSign,
  RefreshCw,
  Shield,
  Zap,
  FileText,
  CreditCard as CardIcon,
} from 'lucide-react';

interface Payment {
  id: string;
  patient_id: string;
  appointment_id?: string;
  amount: number;
  payment_method: 'upi' | 'card' | 'cash' | 'insurance';
  payment_gateway: 'razorpay' | 'payu' | 'cashfree' | 'phonepe' | 'googlepay' | 'paytm' | 'manual';
  transaction_id?: string;
  upi_id?: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  description: string;
  created_at: string;
  updated_at?: string;
  razorpay_payment_id?: string;
  razorpay_order_id?: string;
  receipt_url?: string;
}

interface EnhancedUPIPayment {
  id: string;
  patient_id: string;
  appointment_id?: string;
  payment_request: any;
  payment_response?: any;
  qr_code_data?: any;
  gateway_config: any;
  payment_status: string;
  retry_attempts: number;
  fraud_check: any;
  compliance_info: any;
  analytics_data: any;
  created_at: string;
  updated_at?: string;
}

interface PaymentGatewayStats {
  razorpay: { transactions: number; amount: number; success_rate: number };
  phonepe: { transactions: number; amount: number; success_rate: number };
  payu: { transactions: number; amount: number; success_rate: number };
  cashfree: { transactions: number; amount: number; success_rate: number };
}

interface PaymentStats {
  totalRevenue: number;
  pendingPayments: number;
  completedPayments: number;
  failedPayments: number;
  todayRevenue: number;
  monthlyRevenue: number;
}

const PaymentManagement: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const [activeTab, setActiveTab] = useState('overview');
  const [showUPIPayment, setShowUPIPayment] = useState(false);
  const [selectedPaymentForUPI, setSelectedPaymentForUPI] = useState<Payment | null>(null);
  const [gatewayStats, setGatewayStats] = useState<PaymentGatewayStats>({
    razorpay: { transactions: 0, amount: 0, success_rate: 0 },
    phonepe: { transactions: 0, amount: 0, success_rate: 0 },
    payu: { transactions: 0, amount: 0, success_rate: 0 },
    cashfree: { transactions: 0, amount: 0, success_rate: 0 }
  });
  const [gatewayHealth, setGatewayHealth] = useState<Map<string, boolean>>(new Map());
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreatePayment, setShowCreatePayment] = useState(false);
  const [stats, setStats] = useState<PaymentStats>({
    totalRevenue: 0,
    pendingPayments: 0,
    completedPayments: 0,
    failedPayments: 0,
    todayRevenue: 0,
    monthlyRevenue: 0,
  });

  const [newPayment, setNewPayment] = useState({
    patient_id: '',
    amount: '',
    payment_method: 'upi' as const,
    payment_gateway: 'razorpay' as const,
    description: '',
    upi_id: '',
  });

  // Real-time data
  const {
    data: payments = [],
    loading: paymentsLoading,
    refetch: refetchPayments,
  } = useRealTimeData<Payment[]>('payments');

  const { data: patients = [] } = useRealTimeData<any[]>('patients');
  const { data: appointments = [] } = useRealTimeData<any[]>('appointments');
  const { data: upiPayments = [], refetch: refetchUPIPayments } = useRealTimeData<EnhancedUPIPayment[]>('upi_payments');

  // Calculate stats when payments change
  useEffect(() => {
    if (payments.length > 0) {
      const now = new Date();
      const today = now.toDateString();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();

      const newStats: PaymentStats = {
        totalRevenue: payments
          .filter(p => p.status === 'completed')
          .reduce((sum, p) => sum + p.amount, 0),
        pendingPayments: payments.filter(p => p.status === 'pending').length,
        completedPayments: payments.filter(p => p.status === 'completed').length,
        failedPayments: payments.filter(p => p.status === 'failed').length,
        todayRevenue: payments
          .filter(p => 
            p.status === 'completed' && 
            new Date(p.created_at).toDateString() === today
          )
          .reduce((sum, p) => sum + p.amount, 0),
        monthlyRevenue: payments
          .filter(p => {
            const paymentDate = new Date(p.created_at);
            return p.status === 'completed' && 
              paymentDate.getMonth() === currentMonth && 
              paymentDate.getFullYear() === currentYear;
          })
          .reduce((sum, p) => sum + p.amount, 0),
      };

      setStats(newStats);
      
      // Calculate gateway-wise stats
      const gateways = ['razorpay', 'phonepe', 'payu', 'cashfree'];
      const newGatewayStats: PaymentGatewayStats = {
        razorpay: { transactions: 0, amount: 0, success_rate: 0 },
        phonepe: { transactions: 0, amount: 0, success_rate: 0 },
        payu: { transactions: 0, amount: 0, success_rate: 0 },
        cashfree: { transactions: 0, amount: 0, success_rate: 0 }
      };
      
      gateways.forEach(gateway => {
        const gatewayPayments = payments.filter(p => p.payment_gateway === gateway);
        const successfulPayments = gatewayPayments.filter(p => p.status === 'completed');
        
        newGatewayStats[gateway as keyof PaymentGatewayStats] = {
          transactions: gatewayPayments.length,
          amount: successfulPayments.reduce((sum, p) => sum + p.amount, 0),
          success_rate: gatewayPayments.length > 0 ? (successfulPayments.length / gatewayPayments.length) * 100 : 0
        };
      });
      
      setGatewayStats(newGatewayStats);
    }
  }, [payments]);

  // Check gateway health on component mount
  useEffect(() => {
    const checkGatewayHealth = async () => {
      try {
        const healthStatus = await paymentGatewayService.performHealthCheck();
        setGatewayHealth(healthStatus);
      } catch (error) {
        console.error('Failed to check gateway health:', error);
      }
    };
    
    checkGatewayHealth();
    // Check every 5 minutes
    const interval = setInterval(checkGatewayHealth, 5 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, []);

  // Filter payments
  const filteredPayments = payments.filter(payment => {
    const matchesStatus = statusFilter === 'all' || payment.status === statusFilter;
    const matchesMethod = paymentMethodFilter === 'all' || payment.payment_method === paymentMethodFilter;
    const matchesSearch = searchTerm === '' || 
      payment.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payment.transaction_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payment.upi_id?.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesStatus && matchesMethod && matchesSearch;
  });

  const getPatientName = (patientId: string) => {
    const patient = patients.find(p => p.user_id === patientId);
    return patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown Patient';
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge variant="success" icon={<CheckCircle className="w-3 h-3" />}>Completed</Badge>;
      case 'pending':
        return <Badge variant="warning" icon={<Clock className="w-3 h-3" />}>Pending</Badge>;
      case 'failed':
        return <Badge variant="error" icon={<AlertCircle className="w-3 h-3" />}>Failed</Badge>;
      case 'refunded':
        return <Badge variant="info" icon={<ArrowDownLeft className="w-3 h-3" />}>Refunded</Badge>;
      default:
        return <Badge variant="default">{status}</Badge>;
    }
  };

  const getPaymentMethodIcon = (method: string) => {
    switch (method) {
      case 'upi':
        return <Smartphone className="w-4 h-4" />;
      case 'card':
        return <CreditCard className="w-4 h-4" />;
      case 'cash':
        return <Wallet className="w-4 h-4" />;
      case 'insurance':
        return <Building2 className="w-4 h-4" />;
      default:
        return <DollarSign className="w-4 h-4" />;
    }
  };

  const handleCreatePayment = async () => {
    try {
      if (!newPayment.patient_id || !newPayment.amount || !newPayment.description) {
        alert('Please fill in all required fields');
        return;
      }

      const paymentData = {
        patient_id: newPayment.patient_id,
        amount: parseFloat(newPayment.amount),
        payment_method: newPayment.payment_method,
        payment_gateway: newPayment.payment_gateway,
        description: newPayment.description,
        upi_id: newPayment.upi_id || null,
        status: 'pending',
        created_at: new Date().toISOString(),
      };

      const { data: insertedPayment, error } = await supabase
        .from('payments')
        .insert([paymentData])
        .select('*')
        .single();

      if (error) throw error;

      // Send payment creation notification to patient
      if (insertedPayment && newPayment.patient_id) {
        await NotificationService.sendPaymentNotification(
          'DUE',
          newPayment.patient_id,
          {
            id: insertedPayment.id,
            amount: paymentData.amount,
            service_name: paymentData.description || 'Healthcare Services'
          }
        );
      }

      setShowCreatePayment(false);
      setNewPayment({
        patient_id: '',
        amount: '',
        payment_method: 'upi',
        payment_gateway: 'razorpay',
        description: '',
        upi_id: '',
      });
      refetchPayments();
    } catch (error: any) {
      alert(handleSupabaseError(error));
    }
  };

  const handleInitiateUPIPayment = async (payment: Payment) => {
    setSelectedPaymentForUPI(payment);
    setShowUPIPayment(true);
  };

  const handleUPIPaymentSuccess = async (paymentData: any) => {
    try {
      // Update the original payment record
      await updatePaymentStatus(selectedPaymentForUPI!.id, 'completed', paymentData.id);
      
      // Send success notification to patient
      if (selectedPaymentForUPI) {
        await NotificationService.sendPaymentNotification(
          'SUCCESSFUL',
          selectedPaymentForUPI.patient_id,
          {
            id: selectedPaymentForUPI.id,
            amount: selectedPaymentForUPI.amount,
            service_name: selectedPaymentForUPI.description || 'Healthcare Services'
          }
        );
      }
      
      setShowUPIPayment(false);
      setSelectedPaymentForUPI(null);
      refetchPayments();
      refetchUPIPayments();
    } catch (error) {
      console.error('Failed to update payment status:', error);
    }
  };

  const handleUPIPaymentFailure = async (error: string, paymentData?: any) => {
    try {
      if (selectedPaymentForUPI) {
        await updatePaymentStatus(selectedPaymentForUPI.id, 'failed');
        
        // Send failure notification to patient
        await NotificationService.sendPaymentNotification(
          'FAILED',
          selectedPaymentForUPI.patient_id,
          {
            id: selectedPaymentForUPI.id,
            amount: selectedPaymentForUPI.amount,
            service_name: selectedPaymentForUPI.description || 'Healthcare Services'
          }
        );
      }
      setShowUPIPayment(false);
      setSelectedPaymentForUPI(null);
      refetchPayments();
      alert(`Payment failed: ${error}`);
    } catch (err) {
      console.error('Failed to update payment status:', err);
    }
  };

  const handleUPIPaymentCancel = () => {
    setShowUPIPayment(false);
    setSelectedPaymentForUPI(null);
  };

  const handleRefundPayment = async (paymentId: string, amount: number) => {
    try {
      const payment = payments.find(p => p.id === paymentId);
      if (!payment) {
        alert('Payment not found');
        return;
      }

      const reason = prompt('Enter refund reason:');
      if (!reason) return;

      // Process refund through gateway service
      const refundResult = await paymentGatewayService.processRefund(
        payment.payment_gateway,
        payment.transaction_id || paymentId,
        amount,
        reason
      );

      if (refundResult.success) {
        await updatePaymentStatus(paymentId, 'refunded');
        
        // Send refund notification to patient
        await NotificationService.sendPaymentNotification(
          'REFUND_PROCESSED',
          payment.patient_id,
          {
            id: payment.id,
            amount: amount,
            service_name: payment.description || 'Healthcare Services'
          }
        );
        
        refetchPayments();
        alert('Refund processed successfully');
      } else {
        alert(`Refund failed: ${refundResult.error}`);
      }
    } catch (error: any) {
      console.error('Refund processing failed:', error);
      alert(`Refund failed: ${error.message}`);
    }
  };

  const updatePaymentStatus = async (paymentId: string, status: string, transactionId?: string) => {
    try {
      const { error } = await supabase
        .from('payments')
        .update({
          status,
          transaction_id: transactionId,
          updated_at: new Date().toISOString(),
        })
        .eq('id', paymentId);

      if (error) throw error;
      refetchPayments();
    } catch (error: any) {
      alert(handleSupabaseError(error));
    }
  };

  if (paymentsLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <InlineSpinner text="Loading payment data..." />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className={`text-3xl font-bold ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Payment Management
            </h1>
            <p className={`mt-2 ${
              actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'
            }`}>
              Manage payments, UPI transactions, and billing for MedHub+
            </p>
          </div>
          {(profile?.role === 'admin' || profile?.role === 'staff') && (
            <Button onClick={() => setShowCreatePayment(true)} className="bg-gradient-to-r from-green-600 to-green-700">
              <Send className="w-4 h-4 mr-2" />
              Create Payment
            </Button>
          )}
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card className={`border ${
          actualTheme === 'dark'
            ? 'bg-gradient-to-br from-green-900/30 to-green-800/30 border-green-700'
            : 'bg-gradient-to-br from-green-50 to-green-100 border-green-200'
        }`}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-medium ${
                  actualTheme === 'dark' ? 'text-green-400' : 'text-green-600'
                }`}>Total Revenue</p>
                <p className={`text-2xl font-bold ${
                  actualTheme === 'dark' ? 'text-green-300' : 'text-green-900'
                }`}>{formatCurrency(stats.totalRevenue)}</p>
              </div>
              <div className={`p-3 rounded-full ${
                actualTheme === 'dark' ? 'bg-green-800/50' : 'bg-green-200'
              }`}>
                <TrendingUp className={`w-6 h-6 ${
                  actualTheme === 'dark' ? 'text-green-400' : 'text-green-700'
                }`} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`border ${
          actualTheme === 'dark'
            ? 'bg-gradient-to-br from-blue-900/30 to-blue-800/30 border-blue-700'
            : 'bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200'
        }`}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-medium ${
                  actualTheme === 'dark' ? 'text-blue-400' : 'text-blue-600'
                }`}>Today's Revenue</p>
                <p className={`text-2xl font-bold ${
                  actualTheme === 'dark' ? 'text-blue-300' : 'text-blue-900'
                }`}>{formatCurrency(stats.todayRevenue)}</p>
              </div>
              <div className={`p-3 rounded-full ${
                actualTheme === 'dark' ? 'bg-blue-800/50' : 'bg-blue-200'
              }`}>
                <ArrowUpRight className={`w-6 h-6 ${
                  actualTheme === 'dark' ? 'text-blue-400' : 'text-blue-700'
                }`} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`border ${
          actualTheme === 'dark'
            ? 'bg-gradient-to-br from-yellow-900/30 to-yellow-800/30 border-yellow-700'
            : 'bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200'
        }`}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-medium ${
                  actualTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'
                }`}>Pending Payments</p>
                <p className={`text-2xl font-bold ${
                  actualTheme === 'dark' ? 'text-yellow-300' : 'text-yellow-900'
                }`}>{stats.pendingPayments}</p>
              </div>
              <div className={`p-3 rounded-full ${
                actualTheme === 'dark' ? 'bg-yellow-800/50' : 'bg-yellow-200'
              }`}>
                <Clock className={`w-6 h-6 ${
                  actualTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-700'
                }`} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`border ${
          actualTheme === 'dark'
            ? 'bg-gradient-to-br from-purple-900/30 to-purple-800/30 border-purple-700'
            : 'bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200'
        }`}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-medium ${
                  actualTheme === 'dark' ? 'text-purple-400' : 'text-purple-600'
                }`}>Monthly Revenue</p>
                <p className={`text-2xl font-bold ${
                  actualTheme === 'dark' ? 'text-purple-300' : 'text-purple-900'
                }`}>{formatCurrency(stats.monthlyRevenue)}</p>
              </div>
              <div className={`p-3 rounded-full ${
                actualTheme === 'dark' ? 'bg-purple-800/50' : 'bg-purple-200'
              }`}>
                <Receipt className={`w-6 h-6 ${
                  actualTheme === 'dark' ? 'text-purple-400' : 'text-purple-700'
                }`} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <nav className="flex space-x-8">
          {[
            { id: 'overview', label: 'Overview', icon: TrendingUp },
            { id: 'transactions', label: 'Transactions', icon: Receipt },
            { id: 'upi', label: 'UPI Payments', icon: Smartphone },
            { id: 'gateways', label: 'Payment Gateways', icon: Shield },
            { id: 'analytics', label: 'Analytics', icon: FileText },
            { id: 'reports', label: 'Reports', icon: Download },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center px-3 py-2 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? actualTheme === 'dark' ? 'border-blue-400 text-blue-400' : 'border-blue-500 text-blue-600'
                  : actualTheme === 'dark' 
                    ? 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="w-4 h-4 mr-2" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'transactions' && (
        <Card>
          <CardHeader>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
              <CardTitle>All Transactions</CardTitle>
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex items-center space-x-2">
                  <Filter className={`w-4 h-4 ${
                    actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                  }`} />
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className={`border rounded-lg px-3 py-2 ${
                      actualTheme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white'
                        : 'border-gray-300 bg-white text-gray-900'
                    }`}
                  >
                    <option value="all">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
                <div className="flex items-center space-x-2">
                  <select
                    value={paymentMethodFilter}
                    onChange={(e) => setPaymentMethodFilter(e.target.value)}
                    className={`border rounded-lg px-3 py-2 ${
                      actualTheme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white'
                        : 'border-gray-300 bg-white text-gray-900'
                    }`}
                  >
                    <option value="all">All Methods</option>
                    <option value="upi">UPI</option>
                    <option value="card">Card</option>
                    <option value="cash">Cash</option>
                    <option value="insurance">Insurance</option>
                  </select>
                </div>
                <div className="relative">
                  <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 ${
                    actualTheme === 'dark' ? 'text-gray-500' : 'text-gray-400'
                  }`} />
                  <input
                    type="text"
                    placeholder="Search transactions..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className={`pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      actualTheme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white placeholder-gray-400'
                        : 'border-gray-300 bg-white text-gray-900 placeholder-gray-500'
                    }`}
                  />
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className={`min-w-full divide-y ${
                actualTheme === 'dark' ? 'divide-gray-700' : 'divide-gray-200'
              }`}>
                <thead className={actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}>
                  <tr>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}>
                      Patient
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}>
                      Amount
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}>
                      Method
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}>
                      Status
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}>
                      Date
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${
                  actualTheme === 'dark' ? 'bg-gray-800 divide-gray-700' : 'bg-white divide-gray-200'
                }`}>
                  {filteredPayments.map((payment) => (
                    <tr key={payment.id} className={actualTheme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`text-sm font-medium ${
                          actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>
                          {getPatientName(payment.patient_id)}
                        </div>
                        <div className={`text-sm ${
                          actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                        }`}>{payment.description}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`text-sm font-bold ${
                          actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>
                          {formatCurrency(payment.amount)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {getPaymentMethodIcon(payment.payment_method)}
                          <span className={`ml-2 text-sm capitalize ${
                            actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-900'
                          }`}>
                            {payment.payment_method}
                          </span>
                        </div>
                        {payment.upi_id && (
                          <div className={`text-xs ${
                            actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                          }`}>{payment.upi_id}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(payment.status)}
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm ${
                        actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-900'
                      }`}>
                        {formatDateTime(payment.created_at)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          {payment.status === 'pending' && (
                            <Button
                              size="sm"
                              variant="success"
                              onClick={() => handleInitiateUPIPayment(payment)}
                            >
                              <QrCode className="w-3 h-3 mr-1" />
                              Pay Now
                            </Button>
                          )}
                          {payment.status === 'completed' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleRefundPayment(payment.id, payment.amount)}
                            >
                              <RefreshCw className="w-3 h-3 mr-1" />
                              Refund
                            </Button>
                          )}
                          <Button size="sm" variant="outline" onClick={() => alert(`Generating receipt for payment ₹${payment.amount}`)}>
                            <Receipt className="w-3 h-3 mr-1" />
                            Receipt
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* UPI Payments Tab */}
      {activeTab === 'upi' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Smartphone className="w-5 h-5 mr-2" />
                UPI Payments Dashboard
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* UPI Payment Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className={`border rounded-lg p-4 ${
                  actualTheme === 'dark'
                    ? 'bg-green-900/30 border-green-700'
                    : 'bg-green-50 border-green-200'
                }`}>
                  <div className={`text-2xl font-bold ${
                    actualTheme === 'dark' ? 'text-green-400' : 'text-green-600'
                  }`}>
                    {upiPayments.filter(p => p.payment_status === 'success').length}
                  </div>
                  <div className={`text-sm ${
                    actualTheme === 'dark' ? 'text-green-300' : 'text-green-800'
                  }`}>Successful UPI Payments</div>
                </div>
                <div className={`border rounded-lg p-4 ${
                  actualTheme === 'dark'
                    ? 'bg-blue-900/30 border-blue-700'
                    : 'bg-blue-50 border-blue-200'
                }`}>
                  <div className={`text-2xl font-bold ${
                    actualTheme === 'dark' ? 'text-blue-400' : 'text-blue-600'
                  }`}>
                    {formatCurrency(upiPayments
                      .filter(p => p.payment_status === 'success')
                      .reduce((sum, p) => sum + (p.payment_request.amount || 0), 0)
                    )}
                  </div>
                  <div className={`text-sm ${
                    actualTheme === 'dark' ? 'text-blue-300' : 'text-blue-800'
                  }`}>UPI Revenue</div>
                </div>
                <div className={`border rounded-lg p-4 ${
                  actualTheme === 'dark'
                    ? 'bg-yellow-900/30 border-yellow-700'
                    : 'bg-yellow-50 border-yellow-200'
                }`}>
                  <div className={`text-2xl font-bold ${
                    actualTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'
                  }`}>
                    {upiPayments.filter(p => p.payment_status === 'pending').length}
                  </div>
                  <div className={`text-sm ${
                    actualTheme === 'dark' ? 'text-yellow-300' : 'text-yellow-800'
                  }`}>Pending UPI Payments</div>
                </div>
                <div className={`border rounded-lg p-4 ${
                  actualTheme === 'dark'
                    ? 'bg-purple-900/30 border-purple-700'
                    : 'bg-purple-50 border-purple-200'
                }`}>
                  <div className={`text-2xl font-bold ${
                    actualTheme === 'dark' ? 'text-purple-400' : 'text-purple-600'
                  }`}>
                    {upiPayments.length > 0 ? Math.round((upiPayments.filter(p => p.payment_status === 'success').length / upiPayments.length) * 100) : 0}%
                  </div>
                  <div className={`text-sm ${
                    actualTheme === 'dark' ? 'text-purple-300' : 'text-purple-800'
                  }`}>Success Rate</div>
                </div>
              </div>

              {/* UPI Apps Integration */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  {
                    name: 'PhonePe',
                    icon: '📱',
                    color: 'purple',
                    supported: true,
                    transactions: payments.filter(p => p.payment_gateway === 'phonepe').length,
                    success_rate: gatewayStats.phonepe.success_rate
                  },
                  {
                    name: 'Google Pay',
                    icon: '🌟',
                    color: 'blue',
                    supported: true,
                    transactions: payments.filter(p => p.payment_gateway === 'googlepay').length,
                    success_rate: 95.2
                  },
                  {
                    name: 'Paytm',
                    icon: '💰',
                    color: 'blue',
                    supported: true,
                    transactions: payments.filter(p => p.payment_gateway === 'paytm').length,
                    success_rate: 92.8
                  },
                ].map((gateway) => (
                  <div
                    key={gateway.name}
                    className={`p-6 border rounded-xl hover:shadow-md transition-shadow ${
                      actualTheme === 'dark' ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <span className="text-2xl">{gateway.icon}</span>
                        <div>
                          <h3 className={`font-semibold ${
                            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>{gateway.name}</h3>
                          <p className={`text-sm ${
                            actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                          }`}>
                            {gateway.transactions} transactions
                          </p>
                          <p className={`text-xs ${
                            actualTheme === 'dark' ? 'text-green-400' : 'text-green-600'
                          }`}>
                            {gateway.success_rate.toFixed(1)}% success rate
                          </p>
                        </div>
                      </div>
                      {gateway.supported && (
                        <Badge variant="success">Active</Badge>
                      )}
                    </div>
                    <Button className="w-full" variant="outline" onClick={() => alert(`Configure ${gateway.name} payment gateway`)}>
                      Configure
                    </Button>
                  </div>
                ))}
              </div>

              <div className={`mt-8 p-6 rounded-xl border ${
                actualTheme === 'dark'
                  ? 'bg-gradient-to-r from-blue-900/30 to-purple-900/30 border-blue-700'
                  : 'bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200'
              }`}>
                <h3 className={`text-lg font-semibold mb-4 flex items-center ${
                  actualTheme === 'dark' ? 'text-blue-300' : 'text-blue-900'
                }`}>
                  <Zap className="w-5 h-5 mr-2" />
                  Advanced UPI Features
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className={`space-y-2 ${
                      actualTheme === 'dark' ? 'text-blue-300' : 'text-blue-800'
                    }`}>
                      <p className="flex items-center"><CheckCircle className="w-4 h-4 mr-2 text-green-500" />Real-time QR code generation</p>
                      <p className="flex items-center"><CheckCircle className="w-4 h-4 mr-2 text-green-500" />Instant payment confirmation</p>
                      <p className="flex items-center"><CheckCircle className="w-4 h-4 mr-2 text-green-500" />Fraud detection & prevention</p>
                      <p className="flex items-center"><CheckCircle className="w-4 h-4 mr-2 text-green-500" />Multi-gateway failover</p>
                    </div>
                  </div>
                  <div>
                    <div className={`space-y-2 ${
                      actualTheme === 'dark' ? 'text-blue-300' : 'text-blue-800'
                    }`}>
                      <p className="flex items-center"><CheckCircle className="w-4 h-4 mr-2 text-green-500" />RBI compliance & security</p>
                      <p className="flex items-center"><CheckCircle className="w-4 h-4 mr-2 text-green-500" />Automatic refund processing</p>
                      <p className="flex items-center"><CheckCircle className="w-4 h-4 mr-2 text-green-500" />Detailed analytics & reporting</p>
                      <p className="flex items-center"><CheckCircle className="w-4 h-4 mr-2 text-green-500" />24/7 transaction monitoring</p>
                    </div>
                  </div>
                </div>
                <Button className="mt-4" variant="premium" onClick={() => alert('Testing UPI payment flow - Demo mode')}>
                  <QrCode className="w-4 h-4 mr-2" />
                  Test UPI Payment Flow
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Recent UPI Transactions */}
          <Card>
            <CardHeader>
              <CardTitle>Recent UPI Transactions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className={`min-w-full divide-y ${
                  actualTheme === 'dark' ? 'divide-gray-700' : 'divide-gray-200'
                }`}>
                  <thead className={actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}>
                    <tr>
                      <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                        actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                      }`}>Payment ID</th>
                      <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                        actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                      }`}>Amount</th>
                      <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                        actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                      }`}>Status</th>
                      <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                        actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                      }`}>Gateway</th>
                      <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                        actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                      }`}>Created</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${
                    actualTheme === 'dark' ? 'bg-gray-800 divide-gray-700' : 'bg-white divide-gray-200'
                  }`}>
                    {upiPayments.slice(0, 10).map((payment) => (
                      <tr key={payment.id} className={actualTheme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-mono ${
                          actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-900'
                        }`}>
                          {payment.id.slice(-12)}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-bold ${
                          actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>
                          {formatCurrency(payment.payment_request.amount)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(payment.payment_status)}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${
                          actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-900'
                        }`}>
                          {payment.gateway_config.gateway_name}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${
                          actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-900'
                        }`}>
                          {formatDateTime(payment.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Payment Gateways Tab */}
      {activeTab === 'gateways' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Shield className="w-5 h-5 mr-2" />
              Payment Gateway Management
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                {
                  name: 'Razorpay',
                  icon: <CardIcon className="w-8 h-8 text-blue-600" />,
                  stats: gatewayStats.razorpay,
                  health: gatewayHealth.get('razorpay'),
                  features: ['UPI', 'Cards', 'Net Banking', 'Wallets', 'EMI']
                },
                {
                  name: 'PhonePe',
                  icon: <Smartphone className="w-8 h-8 text-purple-600" />,
                  stats: gatewayStats.phonepe,
                  health: gatewayHealth.get('phonepe'),
                  features: ['UPI', 'Cards', 'Wallets']
                },
                {
                  name: 'PayU',
                  icon: <Wallet className="w-8 h-8 text-green-600" />,
                  stats: gatewayStats.payu,
                  health: gatewayHealth.get('payu'),
                  features: ['UPI', 'Cards', 'Net Banking', 'EMI']
                },
                {
                  name: 'Cashfree',
                  icon: <DollarSign className="w-8 h-8 text-orange-600" />,
                  stats: gatewayStats.cashfree,
                  health: gatewayHealth.get('cashfree'),
                  features: ['UPI', 'Cards', 'Pay Later']
                }
              ].map((gateway) => (
                <div
                  key={gateway.name}
                  className={`p-6 border rounded-xl hover:shadow-md transition-shadow ${
                    actualTheme === 'dark' ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      {gateway.icon}
                      <div>
                        <h3 className={`font-semibold ${
                          actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>{gateway.name}</h3>
                        <p className={`text-sm ${
                          actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                        }`}>
                          {gateway.stats.transactions} transactions
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className={`w-3 h-3 rounded-full ${
                        gateway.health ? 'bg-green-500' : 'bg-red-500'
                      }`}></div>
                      <span className={`text-sm ${
                        gateway.health 
                          ? actualTheme === 'dark' ? 'text-green-400' : 'text-green-600'
                          : actualTheme === 'dark' ? 'text-red-400' : 'text-red-600'
                      }`}>
                        {gateway.health ? 'Online' : 'Offline'}
                      </span>
                    </div>
                  </div>
                  
                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between text-sm">
                      <span className={actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Revenue:</span>
                      <span className={`font-medium ${
                        actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-900'
                      }`}>{formatCurrency(gateway.stats.amount)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className={actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Success Rate:</span>
                      <span className={`font-medium ${
                        actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-900'
                      }`}>{gateway.stats.success_rate.toFixed(1)}%</span>
                    </div>
                  </div>
                  
                  <div className="mb-4">
                    <div className={`text-xs mb-2 ${
                      actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>Payment Methods:</div>
                    <div className="flex flex-wrap gap-1">
                      {gateway.features.map((feature) => (
                        <Badge key={feature} variant="outline" className="text-xs">
                          {feature}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  
                  <Button className="w-full" variant="outline" onClick={() => alert('Opening gateway configuration panel')}>
                    Configure Gateway
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Create Payment Modal */}
      {showCreatePayment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-2xl mx-4">
            <CardHeader>
              <CardTitle>Create New Payment</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${
                      actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'
                    }`}>
                      Patient *
                    </label>
                    <select
                      value={newPayment.patient_id}
                      onChange={(e) => setNewPayment({ ...newPayment, patient_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select Patient</option>
                      {patients.map((patient) => (
                        <option key={patient.id} value={patient.user_id}>
                          {patient.first_name} {patient.last_name} - {patient.phone}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-1 ${
                      actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'
                    }`}>
                      Amount (₹) *
                    </label>
                    <input
                      type="number"
                      value={newPayment.amount}
                      onChange={(e) => setNewPayment({ ...newPayment, amount: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="0.00"
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${
                      actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'
                    }`}>
                      Payment Method *
                    </label>
                    <select
                      value={newPayment.payment_method}
                      onChange={(e) => setNewPayment({ ...newPayment, payment_method: e.target.value as any })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="upi">UPI</option>
                      <option value="card">Credit/Debit Card</option>
                      <option value="cash">Cash</option>
                      <option value="insurance">Insurance</option>
                    </select>
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-1 ${
                      actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'
                    }`}>
                      Payment Gateway
                    </label>
                    <select
                      value={newPayment.payment_gateway}
                      onChange={(e) => setNewPayment({ ...newPayment, payment_gateway: e.target.value as any })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="razorpay">Razorpay</option>
                      <option value="phonepe">PhonePe</option>
                      <option value="googlepay">Google Pay</option>
                      <option value="paytm">Paytm</option>
                      <option value="manual">Manual</option>
                    </select>
                  </div>
                </div>

                {newPayment.payment_method === 'upi' && (
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${
                      actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'
                    }`}>
                      UPI ID (Optional)
                    </label>
                    <input
                      type="text"
                      value={newPayment.upi_id}
                      onChange={(e) => setNewPayment({ ...newPayment, upi_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="patient@paytm"
                    />
                  </div>
                )}

                <div>
                  <label className={`block text-sm font-medium mb-1 ${
                    actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'
                  }`}>
                    Description *
                  </label>
                  <textarea
                    value={newPayment.description}
                    onChange={(e) => setNewPayment({ ...newPayment, description: e.target.value })}
                    className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      actualTheme === 'dark'
                        ? 'border-gray-600 bg-gray-700 text-white placeholder-gray-400'
                        : 'border-gray-300 bg-white text-gray-900 placeholder-gray-500'
                    }`}
                    rows={3}
                    placeholder="Consultation fee, medicine payment, etc."
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <Button variant="outline" onClick={() => setShowCreatePayment(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreatePayment}>
                  Create Payment
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
      
      {/* UPI Payment Modal */}
      {showUPIPayment && selectedPaymentForUPI && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className={`rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto ${
            actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className={`p-4 border-b flex items-center justify-between ${
              actualTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'
            }`}>
              <h3 className={`text-lg font-semibold ${
                actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Complete Payment</h3>
              <button
                onClick={handleUPIPaymentCancel}
                className={actualTheme === 'dark' ? 'text-gray-500 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'}
              >
                ✕
              </button>
            </div>
            <UPIPaymentGateway
              paymentAmount={selectedPaymentForUPI.amount}
              paymentDescription={selectedPaymentForUPI.description}
              customerName={getPatientName(selectedPaymentForUPI.patient_id)}
              customerEmail={patients.find(p => p.user_id === selectedPaymentForUPI.patient_id)?.email}
              customerPhone={patients.find(p => p.user_id === selectedPaymentForUPI.patient_id)?.phone}
              appointmentId={selectedPaymentForUPI.appointment_id}
              patientId={selectedPaymentForUPI.patient_id}
              onPaymentSuccess={handleUPIPaymentSuccess}
              onPaymentFailure={handleUPIPaymentFailure}
              onPaymentCancel={handleUPIPaymentCancel}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentManagement;