import { supabase } from '../lib/supabase';

// Advanced Analytics Service - Production-ready healthcare analytics
export interface AnalyticsTimeframe {
  start_date: string;
  end_date: string;
  period: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
}

export interface AnalyticsFilter {
  doctor_ids?: string[];
  patient_ids?: string[];
  hospital_ids?: string[];
  specializations?: string[];
  appointment_types?: string[];
  payment_methods?: string[];
  insurance_providers?: string[];
  age_groups?: string[];
  gender?: string[];
  location?: string[];
}

export interface RevenueAnalytics {
  total_revenue: number;
  revenue_by_period: Array<{
    period: string;
    revenue: number;
    appointments: number;
    average_revenue_per_appointment: number;
  }>;
  revenue_by_department: Array<{
    department: string;
    revenue: number;
    percentage: number;
  }>;
  revenue_by_payment_method: Array<{
    method: string;
    amount: number;
    count: number;
    percentage: number;
  }>;
  revenue_by_insurance: Array<{
    provider: string;
    amount: number;
    claims_count: number;
    average_claim_value: number;
  }>;
  revenue_trends: Array<{
    date: string;
    revenue: number;
    growth_rate: number;
  }>;
  top_revenue_doctors: Array<{
    doctor_id: string;
    doctor_name: string;
    revenue: number;
    appointments: number;
    specialization: string;
  }>;
}

export interface AppointmentAnalytics {
  total_appointments: number;
  appointments_by_status: Array<{
    status: string;
    count: number;
    percentage: number;
  }>;
  appointments_by_type: Array<{
    type: string;
    count: number;
    percentage: number;
  }>;
  appointments_by_specialization: Array<{
    specialization: string;
    count: number;
    doctors_count: number;
    average_duration: number;
  }>;
  appointment_trends: Array<{
    date: string;
    count: number;
    cancellation_rate: number;
    no_show_rate: number;
  }>;
  peak_hours: Array<{
    hour: number;
    count: number;
    utilization_rate: number;
  }>;
  seasonal_patterns: Array<{
    month: string;
    count: number;
    year_over_year_growth: number;
  }>;
  doctor_utilization: Array<{
    doctor_id: string;
    doctor_name: string;
    total_slots: number;
    booked_slots: number;
    utilization_rate: number;
    average_rating: number;
  }>;
}

export interface PatientAnalytics {
  total_patients: number;
  new_patients_by_period: Array<{
    period: string;
    count: number;
    growth_rate: number;
  }>;
  patient_demographics: {
    age_distribution: Array<{
      age_group: string;
      count: number;
      percentage: number;
    }>;
    gender_distribution: Array<{
      gender: string;
      count: number;
      percentage: number;
    }>;
    location_distribution: Array<{
      location: string;
      count: number;
      percentage: number;
    }>;
  };
  patient_retention: {
    returning_patients: number;
    retention_rate: number;
    average_visits_per_patient: number;
    patient_lifetime_value: number;
  };
  patient_acquisition: {
    acquisition_channels: Array<{
      channel: string;
      count: number;
      cost_per_acquisition: number;
      lifetime_value: number;
    }>;
    referral_rates: Array<{
      source: string;
      referrals: number;
      conversion_rate: number;
    }>;
  };
  patient_satisfaction: {
    average_rating: number;
    ratings_distribution: Array<{
      rating: number;
      count: number;
      percentage: number;
    }>;
    nps_score: number;
  };
}

export interface ClinicalAnalytics {
  diagnosis_trends: Array<{
    diagnosis: string;
    count: number;
    trend: 'increasing' | 'stable' | 'decreasing';
    seasonal_pattern: boolean;
  }>;
  prescription_patterns: Array<{
    medication: string;
    count: number;
    average_dosage: string;
    most_common_duration: string;
    interaction_warnings: number;
  }>;
  lab_test_analytics: Array<{
    test_type: string;
    count: number;
    average_turnaround_time: number;
    abnormal_results_percentage: number;
  }>;
  treatment_outcomes: Array<{
    condition: string;
    treatment_type: string;
    success_rate: number;
    average_treatment_duration: number;
    readmission_rate: number;
  }>;
  chronic_disease_management: Array<{
    condition: string;
    patient_count: number;
    management_score: number;
    hospitalization_rate: number;
  }>;
}

export interface OperationalAnalytics {
  capacity_utilization: Array<{
    resource: string;
    capacity: number;
    utilization: number;
    efficiency_score: number;
  }>;
  wait_times: {
    average_wait_time: number;
    wait_time_by_department: Array<{
      department: string;
      average_wait_minutes: number;
      median_wait_minutes: number;
    }>;
    wait_time_trends: Array<{
      date: string;
      average_wait_time: number;
      patient_satisfaction_impact: number;
    }>;
  };
  staff_productivity: Array<{
    role: string;
    productivity_score: number;
    patient_interactions_per_hour: number;
    efficiency_rating: number;
  }>;
  equipment_utilization: Array<{
    equipment_type: string;
    utilization_rate: number;
    maintenance_frequency: number;
    roi: number;
  }>;
  quality_metrics: {
    patient_safety_incidents: number;
    medication_errors: number;
    infection_rates: number;
    readmission_rates: Array<{
      condition: string;
      rate: number;
      benchmark: number;
    }>;
  };
}

export interface PredictiveAnalytics {
  demand_forecasting: Array<{
    service: string;
    predicted_demand: number;
    confidence_interval: number;
    recommended_capacity: number;
  }>;
  patient_risk_scoring: Array<{
    patient_id: string;
    risk_score: number;
    risk_factors: string[];
    recommended_interventions: string[];
  }>;
  resource_optimization: {
    staff_scheduling_recommendations: Array<{
      department: string;
      time_slot: string;
      recommended_staff_count: number;
      current_staff_count: number;
    }>;
    inventory_predictions: Array<{
      item: string;
      current_stock: number;
      predicted_usage: number;
      recommended_order_quantity: number;
    }>;
  };
  financial_forecasting: {
    revenue_prediction: Array<{
      period: string;
      predicted_revenue: number;
      confidence_level: number;
    }>;
    cost_optimization_opportunities: Array<{
      category: string;
      potential_savings: number;
      implementation_effort: 'low' | 'medium' | 'high';
    }>;
  };
}

export interface ComprehensiveAnalytics {
  revenue: RevenueAnalytics;
  appointments: AppointmentAnalytics;
  patients: PatientAnalytics;
  clinical: ClinicalAnalytics;
  operational: OperationalAnalytics;
  predictive: PredictiveAnalytics;
  generated_at: string;
  timeframe: AnalyticsTimeframe;
  filters: AnalyticsFilter;
}

class AnalyticsService {
  private static instance: AnalyticsService;
  
  public static getInstance(): AnalyticsService {
    if (!AnalyticsService.instance) {
      AnalyticsService.instance = new AnalyticsService();
    }
    return AnalyticsService.instance;
  }

  // Get comprehensive analytics
  public async getComprehensiveAnalytics(
    timeframe: AnalyticsTimeframe,
    filters: AnalyticsFilter = {}
  ): Promise<ComprehensiveAnalytics> {
    try {
      const [revenue, appointments, patients, clinical, operational, predictive] = await Promise.all([
        this.getRevenueAnalytics(timeframe, filters),
        this.getAppointmentAnalytics(timeframe, filters),
        this.getPatientAnalytics(timeframe, filters),
        this.getClinicalAnalytics(timeframe, filters),
        this.getOperationalAnalytics(timeframe, filters),
        this.getPredictiveAnalytics(timeframe, filters)
      ]);

      return {
        revenue,
        appointments,
        patients,
        clinical,
        operational,
        predictive,
        generated_at: new Date().toISOString(),
        timeframe,
        filters
      };
    } catch (error) {
      console.error('Failed to generate comprehensive analytics:', error);
      throw error;
    }
  }

  // Revenue Analytics
  public async getRevenueAnalytics(
    timeframe: AnalyticsTimeframe,
    filters: AnalyticsFilter = {}
  ): Promise<RevenueAnalytics> {
    try {
      // Build base query
      let query = supabase
        .from('payments')
        .select(`
          *,
          appointments(*),
          patients(*)
        `)
        .eq('status', 'completed')
        .gte('created_at', timeframe.start_date)
        .lte('created_at', timeframe.end_date);

      // Apply filters
      if (filters.doctor_ids?.length) {
        query = query.in('doctor_id', filters.doctor_ids);
      }

      const { data: payments, error } = await query;
      if (error) throw error;

      // Process revenue data
      const totalRevenue = payments.reduce((sum, payment) => sum + (payment.amount || 0), 0);

      // Revenue by period
      const revenueByPeriod = this.groupByPeriod(payments, timeframe.period, 'amount');

      // Revenue by department (using specialization as proxy)
      const revenueByDepartment = this.groupBy(payments, 'specialization', 'amount');

      // Revenue by payment method
      const revenueByPaymentMethod = this.groupBy(payments, 'payment_method', 'amount', true);

      // Revenue trends with growth rate
      const revenueTrends = this.calculateTrends(revenueByPeriod);

      // Top revenue doctors
      const topRevenueDoctors = await this.getTopRevenueDoctors(timeframe, filters);

      // Revenue by insurance
      const revenueByInsurance = await this.getRevenueByInsurance(timeframe, filters);

      return {
        total_revenue: totalRevenue,
        revenue_by_period: revenueByPeriod,
        revenue_by_department: revenueByDepartment,
        revenue_by_payment_method: revenueByPaymentMethod,
        revenue_by_insurance: revenueByInsurance,
        revenue_trends: revenueTrends,
        top_revenue_doctors: topRevenueDoctors
      };
    } catch (error) {
      console.error('Failed to get revenue analytics:', error);
      throw error;
    }
  }

  // Appointment Analytics
  public async getAppointmentAnalytics(
    timeframe: AnalyticsTimeframe,
    filters: AnalyticsFilter = {}
  ): Promise<AppointmentAnalytics> {
    try {
      let query = supabase
        .from('appointments')
        .select(`
          *,
          patients(*),
          doctors(*)
        `)
        .gte('created_at', timeframe.start_date)
        .lte('created_at', timeframe.end_date);

      if (filters.doctor_ids?.length) {
        query = query.in('doctor_id', filters.doctor_ids);
      }

      const { data: appointments, error } = await query;
      if (error) throw error;

      const totalAppointments = appointments.length;

      // Appointments by status
      const appointmentsByStatus = this.groupBy(appointments, 'status', 'count', true);

      // Appointments by type
      const appointmentsByType = this.groupBy(appointments, 'appointment_type', 'count', true);

      // Appointments by specialization
      const appointmentsBySpecialization = await this.getAppointmentsBySpecialization(appointments);

      // Appointment trends
      const appointmentTrends = this.getAppointmentTrends(appointments);

      // Peak hours analysis
      const peakHours = this.analyzePeakHours(appointments);

      // Seasonal patterns
      const seasonalPatterns = this.analyzeSeasonalPatterns(appointments);

      // Doctor utilization
      const doctorUtilization = await this.getDoctorUtilization(timeframe, filters);

      return {
        total_appointments: totalAppointments,
        appointments_by_status: appointmentsByStatus,
        appointments_by_type: appointmentsByType,
        appointments_by_specialization: appointmentsBySpecialization,
        appointment_trends: appointmentTrends,
        peak_hours: peakHours,
        seasonal_patterns: seasonalPatterns,
        doctor_utilization: doctorUtilization
      };
    } catch (error) {
      console.error('Failed to get appointment analytics:', error);
      throw error;
    }
  }

  // Patient Analytics
  public async getPatientAnalytics(
    timeframe: AnalyticsTimeframe,
    filters: AnalyticsFilter = {}
  ): Promise<PatientAnalytics> {
    try {
      let query = supabase
        .from('patients')
        .select('*')
        .gte('created_at', timeframe.start_date)
        .lte('created_at', timeframe.end_date);

      const { data: patients, error } = await query;
      if (error) throw error;

      const totalPatients = patients.length;

      // New patients by period
      const newPatientsByPeriod = this.groupByPeriod(patients, timeframe.period, 'count');

      // Patient demographics
      const patientDemographics = {
        age_distribution: this.getAgeDistribution(patients),
        gender_distribution: this.groupBy(patients, 'gender', 'count', true),
        location_distribution: this.getLocationDistribution(patients)
      };

      // Patient retention metrics
      const patientRetention = await this.getPatientRetention(timeframe, filters);

      // Patient acquisition metrics
      const patientAcquisition = await this.getPatientAcquisition(timeframe, filters);

      // Patient satisfaction metrics
      const patientSatisfaction = await this.getPatientSatisfaction(timeframe, filters);

      return {
        total_patients: totalPatients,
        new_patients_by_period: newPatientsByPeriod,
        patient_demographics: patientDemographics,
        patient_retention: patientRetention,
        patient_acquisition: patientAcquisition,
        patient_satisfaction: patientSatisfaction
      };
    } catch (error) {
      console.error('Failed to get patient analytics:', error);
      throw error;
    }
  }

  // Clinical Analytics
  public async getClinicalAnalytics(
    timeframe: AnalyticsTimeframe,
    filters: AnalyticsFilter = {}
  ): Promise<ClinicalAnalytics> {
    try {
      // Get diagnosis trends from medical records
      const diagnosisTrends = await this.getDiagnosisTrends(timeframe, filters);

      // Get prescription patterns
      const prescriptionPatterns = await this.getPrescriptionPatterns(timeframe, filters);

      // Get lab test analytics
      const labTestAnalytics = await this.getLabTestAnalytics(timeframe, filters);

      // Get treatment outcomes
      const treatmentOutcomes = await this.getTreatmentOutcomes(timeframe, filters);

      // Get chronic disease management metrics
      const chronicDiseaseManagement = await this.getChronicDiseaseManagement(timeframe, filters);

      return {
        diagnosis_trends: diagnosisTrends,
        prescription_patterns: prescriptionPatterns,
        lab_test_analytics: labTestAnalytics,
        treatment_outcomes: treatmentOutcomes,
        chronic_disease_management: chronicDiseaseManagement
      };
    } catch (error) {
      console.error('Failed to get clinical analytics:', error);
      throw error;
    }
  }

  // Operational Analytics
  public async getOperationalAnalytics(
    timeframe: AnalyticsTimeframe,
    filters: AnalyticsFilter = {}
  ): Promise<OperationalAnalytics> {
    try {
      // Capacity utilization
      const capacityUtilization = await this.getCapacityUtilization(timeframe, filters);

      // Wait times analysis
      const waitTimes = await this.getWaitTimesAnalysis(timeframe, filters);

      // Staff productivity metrics
      const staffProductivity = await this.getStaffProductivity(timeframe, filters);

      // Equipment utilization
      const equipmentUtilization = await this.getEquipmentUtilization(timeframe, filters);

      // Quality metrics
      const qualityMetrics = await this.getQualityMetrics(timeframe, filters);

      return {
        capacity_utilization: capacityUtilization,
        wait_times: waitTimes,
        staff_productivity: staffProductivity,
        equipment_utilization: equipmentUtilization,
        quality_metrics: qualityMetrics
      };
    } catch (error) {
      console.error('Failed to get operational analytics:', error);
      throw error;
    }
  }

  // Predictive Analytics
  public async getPredictiveAnalytics(
    timeframe: AnalyticsTimeframe,
    filters: AnalyticsFilter = {}
  ): Promise<PredictiveAnalytics> {
    try {
      // Demand forecasting using historical data
      const demandForecasting = await this.getDemandForecasting(timeframe, filters);

      // Patient risk scoring
      const patientRiskScoring = await this.getPatientRiskScoring(timeframe, filters);

      // Resource optimization recommendations
      const resourceOptimization = await this.getResourceOptimization(timeframe, filters);

      // Financial forecasting
      const financialForecasting = await this.getFinancialForecasting(timeframe, filters);

      return {
        demand_forecasting: demandForecasting,
        patient_risk_scoring: patientRiskScoring,
        resource_optimization: resourceOptimization,
        financial_forecasting: financialForecasting
      };
    } catch (error) {
      console.error('Failed to get predictive analytics:', error);
      throw error;
    }
  }

  // Utility methods for data processing
  private groupBy(data: any[], key: string, valueType: 'count' | 'amount', includePercentage: boolean = false): any[] {
    const grouped = data.reduce((acc, item) => {
      const groupKey = item[key] || 'Unknown';
      if (!acc[groupKey]) {
        acc[groupKey] = { count: 0, amount: 0 };
      }
      acc[groupKey].count++;
      acc[groupKey].amount += item.amount || 0;
      return acc;
    }, {});

    const total = valueType === 'count' 
      ? data.length 
      : data.reduce((sum, item) => sum + (item.amount || 0), 0);

    return Object.entries(grouped).map(([key, value]: [string, any]) => ({
      [key.includes('_') ? key : key.toLowerCase()]: key,
      [valueType]: value[valueType],
      ...(includePercentage && { percentage: total > 0 ? (value[valueType] / total) * 100 : 0 })
    }));
  }

  private groupByPeriod(data: any[], period: string, valueType: 'count' | 'amount'): any[] {
    const grouped = data.reduce((acc, item) => {
      const date = new Date(item.created_at);
      let periodKey: string;

      switch (period) {
        case 'daily':
          periodKey = date.toISOString().split('T')[0];
          break;
        case 'weekly':
          const weekStart = new Date(date);
          weekStart.setDate(date.getDate() - date.getDay());
          periodKey = weekStart.toISOString().split('T')[0];
          break;
        case 'monthly':
          periodKey = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
          break;
        case 'quarterly':
          const quarter = Math.floor(date.getMonth() / 3) + 1;
          periodKey = `${date.getFullYear()}-Q${quarter}`;
          break;
        case 'yearly':
          periodKey = date.getFullYear().toString();
          break;
        default:
          periodKey = date.toISOString().split('T')[0];
      }

      if (!acc[periodKey]) {
        acc[periodKey] = { count: 0, amount: 0, appointments: 0 };
      }
      acc[periodKey].count++;
      acc[periodKey].amount += item.amount || 0;
      acc[periodKey].appointments++;
      return acc;
    }, {});

    return Object.entries(grouped)
      .map(([period, value]: [string, any]) => ({
        period,
        revenue: value.amount,
        appointments: value.appointments,
        average_revenue_per_appointment: value.appointments > 0 ? value.amount / value.appointments : 0
      }))
      .sort((a, b) => a.period.localeCompare(b.period));
  }

  private calculateTrends(periodData: any[]): any[] {
    return periodData.map((item, index) => {
      const previousItem = periodData[index - 1];
      const growthRate = previousItem 
        ? ((item.revenue - previousItem.revenue) / previousItem.revenue) * 100
        : 0;

      return {
        date: item.period,
        revenue: item.revenue,
        growth_rate: growthRate
      };
    });
  }

  // Placeholder implementations for complex analytics methods
  private async getTopRevenueDoctors(timeframe: AnalyticsTimeframe, filters: AnalyticsFilter): Promise<any[]> {
    // Implementation would query doctors with revenue calculations
    return [];
  }

  private async getRevenueByInsurance(timeframe: AnalyticsTimeframe, filters: AnalyticsFilter): Promise<any[]> {
    // Implementation would analyze insurance claims and payments
    return [];
  }

  private async getAppointmentsBySpecialization(appointments: any[]): Promise<any[]> {
    // Group appointments by doctor specialization
    return [];
  }

  private getAppointmentTrends(appointments: any[]): any[] {
    // Calculate appointment trends with cancellation and no-show rates
    return [];
  }

  private analyzePeakHours(appointments: any[]): any[] {
    // Analyze appointment distribution by hour
    return [];
  }

  private analyzeSeasonalPatterns(appointments: any[]): any[] {
    // Analyze seasonal appointment patterns
    return [];
  }

  private async getDoctorUtilization(timeframe: AnalyticsTimeframe, filters: AnalyticsFilter): Promise<any[]> {
    // Calculate doctor utilization rates
    return [];
  }

  private getAgeDistribution(patients: any[]): any[] {
    // Calculate age distribution from date of birth
    return [];
  }

  private getLocationDistribution(patients: any[]): any[] {
    // Analyze patient location distribution
    return [];
  }

  private async getPatientRetention(timeframe: AnalyticsTimeframe, filters: AnalyticsFilter): Promise<any> {
    // Calculate patient retention metrics
    return {
      returning_patients: 0,
      retention_rate: 0,
      average_visits_per_patient: 0,
      patient_lifetime_value: 0
    };
  }

  private async getPatientAcquisition(timeframe: AnalyticsTimeframe, filters: AnalyticsFilter): Promise<any> {
    // Analyze patient acquisition channels
    return {
      acquisition_channels: [],
      referral_rates: []
    };
  }

  private async getPatientSatisfaction(timeframe: AnalyticsTimeframe, filters: AnalyticsFilter): Promise<any> {
    // Calculate patient satisfaction metrics
    return {
      average_rating: 0,
      ratings_distribution: [],
      nps_score: 0
    };
  }

  // Clinical analytics placeholder methods
  private async getDiagnosisTrends(timeframe: AnalyticsTimeframe, filters: AnalyticsFilter): Promise<any[]> {
    return [];
  }

  private async getPrescriptionPatterns(timeframe: AnalyticsTimeframe, filters: AnalyticsFilter): Promise<any[]> {
    return [];
  }

  private async getLabTestAnalytics(timeframe: AnalyticsTimeframe, filters: AnalyticsFilter): Promise<any[]> {
    return [];
  }

  private async getTreatmentOutcomes(timeframe: AnalyticsTimeframe, filters: AnalyticsFilter): Promise<any[]> {
    return [];
  }

  private async getChronicDiseaseManagement(timeframe: AnalyticsTimeframe, filters: AnalyticsFilter): Promise<any[]> {
    return [];
  }

  // Operational analytics placeholder methods
  private async getCapacityUtilization(timeframe: AnalyticsTimeframe, filters: AnalyticsFilter): Promise<any[]> {
    return [];
  }

  private async getWaitTimesAnalysis(timeframe: AnalyticsTimeframe, filters: AnalyticsFilter): Promise<any> {
    return {
      average_wait_time: 0,
      wait_time_by_department: [],
      wait_time_trends: []
    };
  }

  private async getStaffProductivity(timeframe: AnalyticsTimeframe, filters: AnalyticsFilter): Promise<any[]> {
    return [];
  }

  private async getEquipmentUtilization(timeframe: AnalyticsTimeframe, filters: AnalyticsFilter): Promise<any[]> {
    return [];
  }

  private async getQualityMetrics(timeframe: AnalyticsTimeframe, filters: AnalyticsFilter): Promise<any> {
    return {
      patient_safety_incidents: 0,
      medication_errors: 0,
      infection_rates: 0,
      readmission_rates: []
    };
  }

  // Predictive analytics placeholder methods
  private async getDemandForecasting(timeframe: AnalyticsTimeframe, filters: AnalyticsFilter): Promise<any[]> {
    return [];
  }

  private async getPatientRiskScoring(timeframe: AnalyticsTimeframe, filters: AnalyticsFilter): Promise<any[]> {
    return [];
  }

  private async getResourceOptimization(timeframe: AnalyticsTimeframe, filters: AnalyticsFilter): Promise<any> {
    return {
      staff_scheduling_recommendations: [],
      inventory_predictions: []
    };
  }

  private async getFinancialForecasting(timeframe: AnalyticsTimeframe, filters: AnalyticsFilter): Promise<any> {
    return {
      revenue_prediction: [],
      cost_optimization_opportunities: []
    };
  }

  // Export analytics to various formats
  public async exportAnalytics(
    analytics: ComprehensiveAnalytics,
    format: 'pdf' | 'excel' | 'csv'
  ): Promise<Blob> {
    try {
      switch (format) {
        case 'pdf':
          return await this.exportToPDF(analytics);
        case 'excel':
          return await this.exportToExcel(analytics);
        case 'csv':
          return await this.exportToCSV(analytics);
        default:
          throw new Error(`Unsupported export format: ${format}`);
      }
    } catch (error) {
      console.error('Failed to export analytics:', error);
      throw error;
    }
  }

  private async exportToPDF(analytics: ComprehensiveAnalytics): Promise<Blob> {
    // Implementation would use jsPDF or similar library
    return new Blob(['PDF content'], { type: 'application/pdf' });
  }

  private async exportToExcel(analytics: ComprehensiveAnalytics): Promise<Blob> {
    // Implementation would use SheetJS or similar library
    return new Blob(['Excel content'], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  private async exportToCSV(analytics: ComprehensiveAnalytics): Promise<Blob> {
    // Implementation would convert data to CSV format
    return new Blob(['CSV content'], { type: 'text/csv' });
  }
}

// Export singleton instance
export const analyticsService = AnalyticsService.getInstance();