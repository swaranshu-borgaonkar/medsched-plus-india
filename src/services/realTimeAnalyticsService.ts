import { supabase } from '../lib/supabase';
import { analyticsService } from './analyticsService';

// Real-time Analytics Service - Live data streaming for charts
export interface RealTimeMetric {
  id: string;
  metric_name: string;
  metric_value: number;
  metric_type: 'counter' | 'gauge' | 'histogram' | 'summary';
  tags: Record<string, string>;
  timestamp: string;
  source: string;
}

export interface AnalyticsEvent {
  event_id: string;
  event_type: 'appointment_created' | 'appointment_completed' | 'payment_received' | 'patient_registered' | 'lab_result_uploaded' | 'prescription_issued';
  event_data: any;
  user_id?: string;
  entity_id: string;
  entity_type: string;
  timestamp: string;
  metadata: Record<string, any>;
}

export interface StreamingData {
  revenue_stream: number[];
  appointment_stream: number[];
  patient_stream: number[];
  utilization_stream: number[];
  satisfaction_stream: number[];
  timestamps: string[];
}

export interface AlertThreshold {
  metric_name: string;
  threshold_value: number;
  comparison: 'greater_than' | 'less_than' | 'equals' | 'not_equals';
  severity: 'low' | 'medium' | 'high' | 'critical';
  notification_channels: ('email' | 'sms' | 'push' | 'dashboard')[];
  enabled: boolean;
}

export interface AnalyticsAlert {
  alert_id: string;
  metric_name: string;
  current_value: number;
  threshold_value: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  triggered_at: string;
  acknowledged: boolean;
  resolved: boolean;
}

class RealTimeAnalyticsService {
  private static instance: RealTimeAnalyticsService;
  private ws: WebSocket | null = null;
  private subscriptions: Map<string, Set<(data: any) => void>> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private streamingData: StreamingData = {
    revenue_stream: [],
    appointment_stream: [],
    patient_stream: [],
    utilization_stream: [],
    satisfaction_stream: [],
    timestamps: []
  };
  private alertThresholds: AlertThreshold[] = [];
  private activeAlerts: AnalyticsAlert[] = [];
  
  public static getInstance(): RealTimeAnalyticsService {
    if (!RealTimeAnalyticsService.instance) {
      RealTimeAnalyticsService.instance = new RealTimeAnalyticsService();
    }
    return RealTimeAnalyticsService.instance;
  }

  constructor() {
    this.initializeWebSocket();
    this.setupSupabaseSubscriptions();
    this.loadAlertThresholds();
  }

  // Initialize WebSocket connection for real-time data
  private initializeWebSocket(): void {
    try {
      const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8080/analytics';
      this.ws = new WebSocket(wsUrl);
      
      this.ws.onopen = () => {
        console.log('Real-time analytics WebSocket connected');
        this.reconnectAttempts = 0;
        this.sendMessage({ type: 'subscribe', channels: ['metrics', 'events', 'alerts'] });
      };
      
      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleWebSocketMessage(data);
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };
      
      this.ws.onclose = () => {
        console.log('Real-time analytics WebSocket disconnected');
        this.handleReconnection();
      };
      
      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
      };
    } catch (error) {
      console.error('Failed to initialize WebSocket:', error);
      // Fallback to polling if WebSocket fails
      this.setupPollingFallback();
    }
  }

  // Setup Supabase real-time subscriptions as fallback
  private setupSupabaseSubscriptions(): void {
    // Subscribe to payments for revenue updates
    supabase
      .channel('payments_realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'payments' }, (payload) => {
        this.handlePaymentEvent(payload.new);
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'payments' }, (payload) => {
        this.handlePaymentEvent(payload.new);
      })
      .subscribe();

    // Subscribe to appointments
    supabase
      .channel('appointments_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, (payload) => {
        this.handleAppointmentEvent(payload.new || payload.old, payload.eventType);
      })
      .subscribe();

    // Subscribe to patients
    supabase
      .channel('patients_realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'patients' }, (payload) => {
        this.handlePatientEvent(payload.new);
      })
      .subscribe();
  }

  // Handle WebSocket messages
  private handleWebSocketMessage(data: any): void {
    switch (data.type) {
      case 'metric_update':
        this.handleMetricUpdate(data.payload);
        break;
      case 'event':
        this.handleAnalyticsEvent(data.payload);
        break;
      case 'alert':
        this.handleAlert(data.payload);
        break;
      case 'streaming_data':
        this.handleStreamingData(data.payload);
        break;
      default:
        console.log('Unknown WebSocket message type:', data.type);
    }
  }

  // Handle metric updates
  private handleMetricUpdate(metric: RealTimeMetric): void {
    // Update streaming data
    this.updateStreamingData(metric);
    
    // Check alert thresholds
    this.checkAlertThresholds(metric);
    
    // Notify subscribers
    const subscribers = this.subscriptions.get(`metric:${metric.metric_name}`);
    if (subscribers) {
      subscribers.forEach(callback => callback(metric));
    }
    
    // Update global subscribers
    const globalSubscribers = this.subscriptions.get('metrics');
    if (globalSubscribers) {
      globalSubscribers.forEach(callback => callback(metric));
    }
  }

  // Handle analytics events
  private handleAnalyticsEvent(event: AnalyticsEvent): void {
    // Log event to database
    this.logAnalyticsEvent(event);
    
    // Update relevant metrics based on event type
    this.updateMetricsFromEvent(event);
    
    // Notify event subscribers
    const subscribers = this.subscriptions.get(`event:${event.event_type}`);
    if (subscribers) {
      subscribers.forEach(callback => callback(event));
    }
  }

  // Handle alerts
  private handleAlert(alert: AnalyticsAlert): void {
    // Add to active alerts
    this.activeAlerts.push(alert);
    
    // Store in database
    this.storeAlert(alert);
    
    // Notify alert subscribers
    const subscribers = this.subscriptions.get('alerts');
    if (subscribers) {
      subscribers.forEach(callback => callback(alert));
    }
    
    // Send notifications based on severity
    this.sendAlertNotifications(alert);
  }

  // Handle streaming data updates
  private handleStreamingData(data: StreamingData): void {
    this.streamingData = { ...this.streamingData, ...data };
    
    // Limit array sizes for performance
    const maxDataPoints = 100;
    Object.keys(this.streamingData).forEach(key => {
      if (Array.isArray(this.streamingData[key as keyof StreamingData]) && 
          this.streamingData[key as keyof StreamingData].length > maxDataPoints) {
        (this.streamingData[key as keyof StreamingData] as any[]).shift();
      }
    });
    
    // Notify streaming data subscribers
    const subscribers = this.subscriptions.get('streaming_data');
    if (subscribers) {
      subscribers.forEach(callback => callback(this.streamingData));
    }
  }

  // Subscribe to real-time updates
  public subscribe(channel: string, callback: (data: any) => void): () => void {
    if (!this.subscriptions.has(channel)) {
      this.subscriptions.set(channel, new Set());
    }
    
    this.subscriptions.get(channel)!.add(callback);
    
    // Return unsubscribe function
    return () => {
      const subscribers = this.subscriptions.get(channel);
      if (subscribers) {
        subscribers.delete(callback);
        if (subscribers.size === 0) {
          this.subscriptions.delete(channel);
        }
      }
    };
  }

  // Get current streaming data
  public getStreamingData(): StreamingData {
    return { ...this.streamingData };
  }

  // Get active alerts
  public getActiveAlerts(): AnalyticsAlert[] {
    return [...this.activeAlerts.filter(alert => !alert.resolved)];
  }

  // Acknowledge alert
  public async acknowledgeAlert(alertId: string): Promise<void> {
    const alert = this.activeAlerts.find(a => a.alert_id === alertId);
    if (alert) {
      alert.acknowledged = true;
      
      // Update in database
      await supabase
        .from('analytics_alerts')
        .update({ acknowledged: true, acknowledged_at: new Date().toISOString() })
        .eq('alert_id', alertId);
    }
  }

  // Resolve alert
  public async resolveAlert(alertId: string): Promise<void> {
    const alert = this.activeAlerts.find(a => a.alert_id === alertId);
    if (alert) {
      alert.resolved = true;
      
      // Update in database
      await supabase
        .from('analytics_alerts')
        .update({ resolved: true, resolved_at: new Date().toISOString() })
        .eq('alert_id', alertId);
    }
  }

  // Set alert thresholds
  public async setAlertThreshold(threshold: Omit<AlertThreshold, 'id'>): Promise<void> {
    const newThreshold: AlertThreshold = {
      ...threshold
    };
    
    this.alertThresholds.push(newThreshold);
    
    // Store in database
    await supabase
      .from('alert_thresholds')
      .insert([newThreshold]);
  }

  // Get real-time dashboard data
  public async getDashboardData(): Promise<any> {
    try {
      // Get latest metrics from the last 5 minutes
      const { data: metrics, error } = await supabase
        .from('real_time_metrics')
        .select('*')
        .gte('timestamp', new Date(Date.now() - 5 * 60 * 1000).toISOString())
        .order('timestamp', { ascending: false });

      if (error) throw error;

      // Process metrics for dashboard
      const dashboardData = this.processDashboardMetrics(metrics || []);
      
      return {
        ...dashboardData,
        streaming_data: this.streamingData,
        active_alerts: this.getActiveAlerts(),
        last_updated: new Date().toISOString()
      };
    } catch (error) {
      console.error('Failed to get dashboard data:', error);
      throw error;
    }
  }

  // Push metric update
  public async pushMetric(metric: Omit<RealTimeMetric, 'id' | 'timestamp'>): Promise<void> {
    const fullMetric: RealTimeMetric = {
      id: this.generateId(),
      timestamp: new Date().toISOString(),
      ...metric
    };
    
    // Store in database
    await supabase
      .from('real_time_metrics')
      .insert([fullMetric]);
    
    // Send via WebSocket if connected
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendMessage({
        type: 'metric_update',
        payload: fullMetric
      });
    }
    
    // Process locally
    this.handleMetricUpdate(fullMetric);
  }

  // Push analytics event
  public async pushEvent(event: Omit<AnalyticsEvent, 'event_id' | 'timestamp'>): Promise<void> {
    const fullEvent: AnalyticsEvent = {
      event_id: this.generateId(),
      timestamp: new Date().toISOString(),
      ...event
    };
    
    // Store in database
    await supabase
      .from('analytics_events')
      .insert([fullEvent]);
    
    // Send via WebSocket if connected
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendMessage({
        type: 'event',
        payload: fullEvent
      });
    }
    
    // Process locally
    this.handleAnalyticsEvent(fullEvent);
  }

  // Private helper methods
  private handlePaymentEvent(payment: any): void {
    if (payment.status === 'completed') {
      this.pushMetric({
        metric_name: 'revenue',
        metric_value: payment.amount,
        metric_type: 'counter',
        tags: {
          payment_method: payment.payment_method,
          gateway: payment.payment_gateway
        },
        source: 'supabase_trigger'
      });
    }
  }

  private handleAppointmentEvent(appointment: any, eventType: string): void {
    this.pushEvent({
      event_type: eventType === 'INSERT' ? 'appointment_created' : 'appointment_completed',
      event_data: appointment,
      entity_id: appointment.id,
      entity_type: 'appointment',
      metadata: {
        status: appointment.status,
        type: appointment.appointment_type
      }
    });
  }

  private handlePatientEvent(patient: any): void {
    this.pushEvent({
      event_type: 'patient_registered',
      event_data: patient,
      entity_id: patient.id,
      entity_type: 'patient',
      metadata: {
        registration_source: 'web_app'
      }
    });
  }

  private updateStreamingData(metric: RealTimeMetric): void {
    const timestamp = metric.timestamp;
    
    // Add timestamp if not already present
    if (!this.streamingData.timestamps.includes(timestamp)) {
      this.streamingData.timestamps.push(timestamp);
    }
    
    // Update relevant streams based on metric name
    switch (metric.metric_name) {
      case 'revenue':
        this.streamingData.revenue_stream.push(metric.metric_value);
        break;
      case 'appointments':
        this.streamingData.appointment_stream.push(metric.metric_value);
        break;
      case 'patients':
        this.streamingData.patient_stream.push(metric.metric_value);
        break;
      case 'utilization':
        this.streamingData.utilization_stream.push(metric.metric_value);
        break;
      case 'satisfaction':
        this.streamingData.satisfaction_stream.push(metric.metric_value);
        break;
    }
  }

  private checkAlertThresholds(metric: RealTimeMetric): void {
    const relevantThresholds = this.alertThresholds.filter(
      threshold => threshold.metric_name === metric.metric_name && threshold.enabled
    );
    
    relevantThresholds.forEach(threshold => {
      let shouldAlert = false;
      
      switch (threshold.comparison) {
        case 'greater_than':
          shouldAlert = metric.metric_value > threshold.threshold_value;
          break;
        case 'less_than':
          shouldAlert = metric.metric_value < threshold.threshold_value;
          break;
        case 'equals':
          shouldAlert = metric.metric_value === threshold.threshold_value;
          break;
        case 'not_equals':
          shouldAlert = metric.metric_value !== threshold.threshold_value;
          break;
      }
      
      if (shouldAlert) {
        const alert: AnalyticsAlert = {
          alert_id: this.generateId(),
          metric_name: metric.metric_name,
          current_value: metric.metric_value,
          threshold_value: threshold.threshold_value,
          severity: threshold.severity,
          message: this.generateAlertMessage(metric, threshold),
          triggered_at: new Date().toISOString(),
          acknowledged: false,
          resolved: false
        };
        
        this.handleAlert(alert);
      }
    });
  }

  private generateAlertMessage(metric: RealTimeMetric, threshold: AlertThreshold): string {
    const comparison = threshold.comparison.replace('_', ' ');
    return `${metric.metric_name} (${metric.metric_value}) is ${comparison} threshold (${threshold.threshold_value})`;
  }

  private async logAnalyticsEvent(event: AnalyticsEvent): Promise<void> {
    try {
      await supabase
        .from('analytics_events')
        .insert([event]);
    } catch (error) {
      console.error('Failed to log analytics event:', error);
    }
  }

  private updateMetricsFromEvent(event: AnalyticsEvent): void {
    // Update relevant metrics based on event type
    switch (event.event_type) {
      case 'appointment_created':
        this.pushMetric({
          metric_name: 'appointments',
          metric_value: 1,
          metric_type: 'counter',
          tags: { event_type: 'created' },
          source: 'event_processor'
        });
        break;
      case 'payment_received':
        // Revenue metric already handled in payment event
        break;
      case 'patient_registered':
        this.pushMetric({
          metric_name: 'patients',
          metric_value: 1,
          metric_type: 'counter',
          tags: { event_type: 'registered' },
          source: 'event_processor'
        });
        break;
    }
  }

  private async storeAlert(alert: AnalyticsAlert): Promise<void> {
    try {
      await supabase
        .from('analytics_alerts')
        .insert([alert]);
    } catch (error) {
      console.error('Failed to store alert:', error);
    }
  }

  private sendAlertNotifications(alert: AnalyticsAlert): void {
    // Find relevant threshold for notification channels
    const threshold = this.alertThresholds.find(t => t.metric_name === alert.metric_name);
    
    if (threshold) {
      threshold.notification_channels.forEach(channel => {
        switch (channel) {
          case 'dashboard':
            // Already handled by adding to activeAlerts
            break;
          case 'email':
            // Implement email notification
            this.sendEmailAlert(alert);
            break;
          case 'sms':
            // Implement SMS notification
            this.sendSMSAlert(alert);
            break;
          case 'push':
            // Implement push notification
            this.sendPushAlert(alert);
            break;
        }
      });
    }
  }

  private sendEmailAlert(alert: AnalyticsAlert): void {
    // Implement email notification logic
    console.log('Sending email alert:', alert);
  }

  private sendSMSAlert(alert: AnalyticsAlert): void {
    // Implement SMS notification logic
    console.log('Sending SMS alert:', alert);
  }

  private sendPushAlert(alert: AnalyticsAlert): void {
    // Implement push notification logic
    console.log('Sending push alert:', alert);
  }

  private processDashboardMetrics(metrics: RealTimeMetric[]): any {
    // Process metrics for dashboard display
    const processed = {
      total_revenue: 0,
      total_appointments: 0,
      total_patients: 0,
      avg_utilization: 0,
      avg_satisfaction: 0
    };
    
    metrics.forEach(metric => {
      switch (metric.metric_name) {
        case 'revenue':
          processed.total_revenue += metric.metric_value;
          break;
        case 'appointments':
          processed.total_appointments += metric.metric_value;
          break;
        case 'patients':
          processed.total_patients += metric.metric_value;
          break;
        case 'utilization':
          // Average calculation would need more sophisticated logic
          break;
        case 'satisfaction':
          // Average calculation would need more sophisticated logic
          break;
      }
    });
    
    return processed;
  }

  private async loadAlertThresholds(): Promise<void> {
    try {
      const { data: thresholds, error } = await supabase
        .from('alert_thresholds')
        .select('*')
        .eq('enabled', true);
      
      if (error) throw error;
      
      this.alertThresholds = thresholds || [];
    } catch (error) {
      console.error('Failed to load alert thresholds:', error);
    }
  }

  private handleReconnection(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = Math.pow(2, this.reconnectAttempts) * 1000; // Exponential backoff
      
      setTimeout(() => {
        console.log(`Attempting to reconnect WebSocket (attempt ${this.reconnectAttempts})`);
        this.initializeWebSocket();
      }, delay);
    } else {
      console.log('Max reconnection attempts reached, falling back to polling');
      this.setupPollingFallback();
    }
  }

  private setupPollingFallback(): void {
    // Poll for updates every 30 seconds as fallback
    setInterval(async () => {
      try {
        const dashboardData = await this.getDashboardData();
        
        // Notify subscribers with polling data
        const subscribers = this.subscriptions.get('polling_update');
        if (subscribers) {
          subscribers.forEach(callback => callback(dashboardData));
        }
      } catch (error) {
        console.error('Polling update failed:', error);
      }
    }, 30000);
  }

  private sendMessage(message: any): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
  }

  // Cleanup method
  public disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    
    this.subscriptions.clear();
    this.activeAlerts = [];
    this.streamingData = {
      revenue_stream: [],
      appointment_stream: [],
      patient_stream: [],
      utilization_stream: [],
      satisfaction_stream: [],
      timestamps: []
    };
  }
}

// Export singleton instance
export const realTimeAnalyticsService = RealTimeAnalyticsService.getInstance();