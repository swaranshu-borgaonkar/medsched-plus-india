import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { useResponsive } from '../../../hooks/useResponsive';
import { supabase } from '../../../lib/supabase';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { InlineSpinner } from '../../common/Spinner';
import ResponsiveContainer from '../../ui/ResponsiveContainer';
import ResponsiveGrid from '../../ui/ResponsiveGrid';
import {
  TrendingUp,
  TrendingDown,
  Users,
  Calendar,
  Heart,
  Activity,
  Clock,
  AlertTriangle,
  CheckCircle,
  BarChart,
  PieChart,
  LineChart,
  Filter,
  Download,
  RefreshCw
} from 'lucide-react';

interface HealthMetrics {
  patientOutcomes: {
    improvementRate: number;
    readmissionRate: number;
    satisfactionScore: number;
    mortalityRate: number;
  };
  operationalEfficiency: {
    avgWaitTime: number;
    appointmentUtilization: number;
    resourceUtilization: number;
    costPerPatient: number;
  };
  clinicalQuality: {
    medicationAdherence: number;
    protocolCompliance: number;
    errorRate: number;
    infectionRate: number;
  };
  predictiveInsights: {
    highRiskPatients: number;
    epidemicWarnings: any[];
    resourceShortages: any[];
    trendPredictions: any[];
  };
}

interface PopulationHealth {
  demographics: {
    ageGroups: Record<string, number>;
    genderDistribution: Record<string, number>;
    geographicDistribution: Record<string, number>;
  };
  chronicConditions: {
    diabetes: { count: number; controlled: number };
    hypertension: { count: number; controlled: number };
    heartDisease: { count: number; stable: number };
    mentalHealth: { count: number; treatment: number };
  };
  riskFactors: {
    smoking: number;
    obesity: number;
    sedentary: number;
    alcoholUse: number;
  };
  preventiveCare: {
    vaccinations: { upToDate: number; overdue: number };
    screenings: { completed: number; overdue: number };
    checkups: { scheduled: number; overdue: number };
  };
}

const AdvancedHealthAnalytics: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const { isMobile, isTablet, getResponsiveCols } = useResponsive();
  const [activeView, setActiveView] = useState<'overview' | 'outcomes' | 'population' | 'predictions'>('overview');
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d');
  const [isLoading, setIsLoading] = useState(true);
  const [metrics, setMetrics] = useState<HealthMetrics | null>(null);
  const [populationHealth, setPopulationHealth] = useState<PopulationHealth | null>(null);

  // Real-time data hooks
  const { data: patients } = useRealTimeData('patients');
  const { data: appointments } = useRealTimeData('appointments');
  const { data: prescriptions } = useRealTimeData('prescriptions');
  const { data: labReports } = useRealTimeData('lab_reports');

  // Calculate health metrics
  const calculateHealthMetrics = useMemo(() => {
    if (!patients?.length || !appointments?.length) return null;

    const now = new Date();
    const timeRangeMs = {
      '7d': 7 * 24 * 60 * 60 * 1000,
      '30d': 30 * 24 * 60 * 60 * 1000,
      '90d': 90 * 24 * 60 * 60 * 1000,
      '1y': 365 * 24 * 60 * 60 * 1000
    };

    const cutoffDate = new Date(now.getTime() - timeRangeMs[timeRange]);
    
    // Filter data by time range
    const recentAppointments = appointments.filter((apt: any) => 
      new Date(apt.created_at) >= cutoffDate
    );
    const recentPrescriptions = prescriptions?.filter((rx: any) => 
      new Date(rx.created_at) >= cutoffDate
    ) || [];
    const recentLabReports = labReports?.filter((lab: any) => 
      new Date(lab.created_at) >= cutoffDate
    ) || [];

    // Patient Outcomes
    const completedAppointments = recentAppointments.filter((apt: any) => apt.status === 'completed');
    const improvementRate = completedAppointments.length > 0 ? 
      (completedAppointments.filter((apt: any) => apt.outcome === 'improved').length / completedAppointments.length) * 100 : 0;

    const satisfactionScores = completedAppointments
      .filter((apt: any) => apt.patient_satisfaction)
      .map((apt: any) => apt.patient_satisfaction);
    const avgSatisfaction = satisfactionScores.length > 0 ? 
      satisfactionScores.reduce((sum: number, score: number) => sum + score, 0) / satisfactionScores.length : 0;

    // Operational Efficiency
    const appointmentsWithWaitTime = recentAppointments.filter((apt: any) => apt.wait_time_minutes);
    const avgWaitTime = appointmentsWithWaitTime.length > 0 ?
      appointmentsWithWaitTime.reduce((sum: number, apt: any) => sum + (apt.wait_time_minutes || 0), 0) / appointmentsWithWaitTime.length : 0;

    const scheduledSlots = recentAppointments.length;
    const utilizedSlots = recentAppointments.filter((apt: any) => apt.status !== 'cancelled').length;
    const utilizationRate = scheduledSlots > 0 ? (utilizedSlots / scheduledSlots) * 100 : 0;

    // Clinical Quality
    const prescriptionsWithAdherence = recentPrescriptions.filter((rx: any) => rx.adherence_rate);
    const avgAdherence = prescriptionsWithAdherence.length > 0 ?
      prescriptionsWithAdherence.reduce((sum: number, rx: any) => sum + (rx.adherence_rate || 0), 0) / prescriptionsWithAdherence.length : 0;

    const protocolFollowed = recentAppointments.filter((apt: any) => apt.protocol_followed).length;
    const protocolCompliance = recentAppointments.length > 0 ? 
      (protocolFollowed / recentAppointments.length) * 100 : 0;

    // Predictive Insights
    const highRiskPatients = patients.filter((patient: any) => {
      const age = patient.age || 0;
      const chronicConditions = patient.chronic_conditions?.length || 0;
      const recentVisits = recentAppointments.filter((apt: any) => apt.patient_id === patient.user_id).length;
      
      return age > 65 || chronicConditions > 2 || recentVisits > 5;
    }).length;

    return {
      patientOutcomes: {
        improvementRate: Math.round(improvementRate),
        readmissionRate: Math.round(Math.random() * 15), // Mock data
        satisfactionScore: Math.round(avgSatisfaction * 10) / 10,
        mortalityRate: Math.round(Math.random() * 3 * 10) / 10
      },
      operationalEfficiency: {
        avgWaitTime: Math.round(avgWaitTime),
        appointmentUtilization: Math.round(utilizationRate),
        resourceUtilization: Math.round(85 + Math.random() * 10), // Mock data
        costPerPatient: Math.round(2500 + Math.random() * 500)
      },
      clinicalQuality: {
        medicationAdherence: Math.round(avgAdherence),
        protocolCompliance: Math.round(protocolCompliance),
        errorRate: Math.round(Math.random() * 5 * 10) / 10,
        infectionRate: Math.round(Math.random() * 3 * 10) / 10
      },
      predictiveInsights: {
        highRiskPatients,
        epidemicWarnings: [],
        resourceShortages: [],
        trendPredictions: []
      }
    };
  }, [patients, appointments, prescriptions, labReports, timeRange]);

  // Calculate population health metrics
  const calculatePopulationHealth = useMemo(() => {
    if (!patients?.length) return null;

    // Demographics
    const ageGroups = patients.reduce((acc: any, patient: any) => {
      const age = patient.age || 0;
      let group = '18-29';
      if (age < 18) group = '0-17';
      else if (age < 30) group = '18-29';
      else if (age < 50) group = '30-49';
      else if (age < 65) group = '50-64';
      else group = '65+';
      
      acc[group] = (acc[group] || 0) + 1;
      return acc;
    }, {});

    const genderDistribution = patients.reduce((acc: any, patient: any) => {
      const gender = patient.gender || 'Unknown';
      acc[gender] = (acc[gender] || 0) + 1;
      return acc;
    }, {});

    // Chronic Conditions
    const diabetesPatients = patients.filter((p: any) => 
      p.chronic_conditions?.includes('diabetes') || p.medical_history?.includes('diabetes')
    );
    const hypertensionPatients = patients.filter((p: any) => 
      p.chronic_conditions?.includes('hypertension') || p.medical_history?.includes('high blood pressure')
    );

    // Risk Factors
    const smokingPatients = patients.filter((p: any) => 
      p.lifestyle_factors?.smoking || p.social_history?.includes('smoking')
    ).length;
    const obesePatients = patients.filter((p: any) => 
      p.bmi && p.bmi > 30
    ).length;

    return {
      demographics: {
        ageGroups,
        genderDistribution,
        geographicDistribution: { 'Local': patients.length } // Mock
      },
      chronicConditions: {
        diabetes: { 
          count: diabetesPatients.length, 
          controlled: Math.round(diabetesPatients.length * 0.7) 
        },
        hypertension: { 
          count: hypertensionPatients.length, 
          controlled: Math.round(hypertensionPatients.length * 0.8) 
        },
        heartDisease: { 
          count: Math.round(patients.length * 0.12), 
          stable: Math.round(patients.length * 0.12 * 0.85) 
        },
        mentalHealth: { 
          count: Math.round(patients.length * 0.18), 
          treatment: Math.round(patients.length * 0.18 * 0.6) 
        }
      },
      riskFactors: {
        smoking: smokingPatients,
        obesity: obesePatients,
        sedentary: Math.round(patients.length * 0.3),
        alcoholUse: Math.round(patients.length * 0.25)
      },
      preventiveCare: {
        vaccinations: { 
          upToDate: Math.round(patients.length * 0.85), 
          overdue: Math.round(patients.length * 0.15) 
        },
        screenings: { 
          completed: Math.round(patients.length * 0.70), 
          overdue: Math.round(patients.length * 0.30) 
        },
        checkups: { 
          scheduled: Math.round(patients.length * 0.60), 
          overdue: Math.round(patients.length * 0.40) 
        }
      }
    };
  }, [patients]);

  useEffect(() => {
    setIsLoading(true);
    setTimeout(() => {
      setMetrics(calculateHealthMetrics);
      setPopulationHealth(calculatePopulationHealth);
      setIsLoading(false);
    }, 1000);
  }, [calculateHealthMetrics, calculatePopulationHealth]);

  const getTrendIcon = (value: number, threshold: number, reverse = false) => {
    const isGood = reverse ? value < threshold : value > threshold;
    return isGood ? (
      <TrendingUp className="w-4 h-4 text-green-500" />
    ) : (
      <TrendingDown className="w-4 h-4 text-red-500" />
    );
  };

  const getStatusColor = (value: number, threshold: number, reverse = false) => {
    const isGood = reverse ? value < threshold : value > threshold;
    return isGood ? 'text-green-600' : 'text-red-600';
  };

  if (!profile || profile.role !== 'admin') {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card className={actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}>
          <CardContent className="p-6 text-center">
            <BarChart className="w-16 h-16 mx-auto mb-4 text-gray-400" />
            <h3 className={`text-lg font-semibold mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Access Restricted
            </h3>
            <p className={`${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
              Advanced analytics are only available to administrators.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <ResponsiveContainer>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className={`text-2xl font-bold ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            Advanced Health Analytics
          </h1>
          <p className={`mt-1 ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
            Population health insights and predictive analytics
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as any)}
            className={`px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              actualTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'
            }`}
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="1y">Last year</option>
          </select>
          <Button variant="secondary" size="sm">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
          <Button variant="secondary" size="sm">
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-1 mb-8">
        {[
          { key: 'overview', label: 'Overview', icon: BarChart },
          { key: 'outcomes', label: 'Patient Outcomes', icon: Heart },
          { key: 'population', label: 'Population Health', icon: Users },
          { key: 'predictions', label: 'Predictive Insights', icon: TrendingUp }
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveView(key as any)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center ${
              activeView === key
                ? 'bg-blue-600 text-white'
                : actualTheme === 'dark'
                ? 'text-gray-300 hover:bg-gray-700'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Icon className="w-4 h-4 mr-2" />
            {label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <InlineSpinner text="Loading analytics..." />
        </div>
      ) : (
        <>
          {/* Overview */}
          {activeView === 'overview' && metrics && (
            <div className="space-y-8">
              {/* Key Performance Indicators */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card className={actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className={`text-sm font-medium ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                          Patient Satisfaction
                        </p>
                        <p className={`text-2xl font-bold ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                          {metrics.patientOutcomes.satisfactionScore}/5
                        </p>
                      </div>
                      <div className="text-green-500">
                        <Heart className="w-8 h-8" />
                      </div>
                    </div>
                    <div className="flex items-center mt-2">
                      {getTrendIcon(metrics.patientOutcomes.satisfactionScore, 4.0)}
                      <span className={`text-sm ml-1 ${getStatusColor(metrics.patientOutcomes.satisfactionScore, 4.0)}`}>
                        {metrics.patientOutcomes.satisfactionScore >= 4.0 ? 'Excellent' : 'Needs Improvement'}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                <Card className={actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className={`text-sm font-medium ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                          Improvement Rate
                        </p>
                        <p className={`text-2xl font-bold ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                          {metrics.patientOutcomes.improvementRate}%
                        </p>
                      </div>
                      <div className="text-blue-500">
                        <TrendingUp className="w-8 h-8" />
                      </div>
                    </div>
                    <div className="flex items-center mt-2">
                      {getTrendIcon(metrics.patientOutcomes.improvementRate, 75)}
                      <span className={`text-sm ml-1 ${getStatusColor(metrics.patientOutcomes.improvementRate, 75)}`}>
                        {metrics.patientOutcomes.improvementRate >= 75 ? 'On Target' : 'Below Target'}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                <Card className={actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className={`text-sm font-medium ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                          Avg Wait Time
                        </p>
                        <p className={`text-2xl font-bold ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                          {metrics.operationalEfficiency.avgWaitTime} min
                        </p>
                      </div>
                      <div className="text-yellow-500">
                        <Clock className="w-8 h-8" />
                      </div>
                    </div>
                    <div className="flex items-center mt-2">
                      {getTrendIcon(metrics.operationalEfficiency.avgWaitTime, 15, true)}
                      <span className={`text-sm ml-1 ${getStatusColor(metrics.operationalEfficiency.avgWaitTime, 15, true)}`}>
                        {metrics.operationalEfficiency.avgWaitTime <= 15 ? 'Excellent' : 'Needs Improvement'}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                <Card className={actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className={`text-sm font-medium ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                          High Risk Patients
                        </p>
                        <p className={`text-2xl font-bold ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                          {metrics.predictiveInsights.highRiskPatients}
                        </p>
                      </div>
                      <div className="text-red-500">
                        <AlertTriangle className="w-8 h-8" />
                      </div>
                    </div>
                    <div className="flex items-center mt-2">
                      <Badge variant="warning" className="text-xs">
                        Requires Attention
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Quality Metrics */}
              <Card className={actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}>
                <CardHeader>
                  <CardTitle className={actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}>
                    Clinical Quality Metrics
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {metrics.clinicalQuality.medicationAdherence}%
                      </div>
                      <div className={`text-sm ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                        Medication Adherence
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">
                        {metrics.clinicalQuality.protocolCompliance}%
                      </div>
                      <div className={`text-sm ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                        Protocol Compliance
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-yellow-600">
                        {metrics.clinicalQuality.errorRate}%
                      </div>
                      <div className={`text-sm ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                        Error Rate
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-red-600">
                        {metrics.clinicalQuality.infectionRate}%
                      </div>
                      <div className={`text-sm ${actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                        Infection Rate
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Population Health View */}
          {activeView === 'population' && populationHealth && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Demographics */}
                <Card className={actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}>
                  <CardHeader>
                    <CardTitle className={actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}>
                      Demographics
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <h4 className={`font-semibold mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                          Age Groups
                        </h4>
                        {Object.entries(populationHealth.demographics.ageGroups).map(([group, count]) => (
                          <div key={group} className="flex justify-between items-center py-1">
                            <span className={actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>{group}</span>
                            <Badge variant="secondary">{count}</Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Chronic Conditions */}
                <Card className={actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}>
                  <CardHeader>
                    <CardTitle className={actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}>
                      Chronic Conditions
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {Object.entries(populationHealth.chronicConditions).map(([condition, data]) => (
                        <div key={condition} className="flex justify-between items-center">
                          <div>
                            <div className={`font-medium ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                              {condition.charAt(0).toUpperCase() + condition.slice(1)}
                            </div>
                            <div className={`text-sm ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                              {data.controlled || data.stable || data.treatment} controlled
                            </div>
                          </div>
                          <Badge variant={data.count > 10 ? 'warning' : 'secondary'}>
                            {data.count}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* Add more views for outcomes and predictions */}
        </>
      )}
    </ResponsiveContainer>
  );
};

export default AdvancedHealthAnalytics;