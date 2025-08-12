import React, { useRef, useEffect } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler,
  RadialLinearScale,
  TimeScale,
  ChartConfiguration,
  ChartData
} from 'chart.js';
import { Line, Bar, Doughnut, Pie, Radar, PolarArea, Scatter, Bubble } from 'react-chartjs-2';
import 'chartjs-adapter-date-fns';
import { format, parseISO } from 'date-fns';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler,
  RadialLinearScale,
  TimeScale
);

// Chart color palettes for healthcare analytics
export const CHART_COLORS = {
  primary: {
    bg: 'rgba(59, 130, 246, 0.2)',
    border: 'rgb(59, 130, 246)',
    hover: 'rgba(59, 130, 246, 0.4)'
  },
  success: {
    bg: 'rgba(34, 197, 94, 0.2)',
    border: 'rgb(34, 197, 94)',
    hover: 'rgba(34, 197, 94, 0.4)'
  },
  warning: {
    bg: 'rgba(251, 191, 36, 0.2)',
    border: 'rgb(251, 191, 36)',
    hover: 'rgba(251, 191, 36, 0.4)'
  },
  danger: {
    bg: 'rgba(239, 68, 68, 0.2)',
    border: 'rgb(239, 68, 68)',
    hover: 'rgba(239, 68, 68, 0.4)'
  },
  info: {
    bg: 'rgba(14, 165, 233, 0.2)',
    border: 'rgb(14, 165, 233)',
    hover: 'rgba(14, 165, 233, 0.4)'
  },
  secondary: {
    bg: 'rgba(107, 114, 128, 0.2)',
    border: 'rgb(107, 114, 128)',
    hover: 'rgba(107, 114, 128, 0.4)'
  },
  gradient: [
    '#667eea',
    '#764ba2',
    '#f093fb',
    '#f5576c',
    '#4facfe',
    '#00f2fe',
    '#a8edea',
    '#fed6e3'
  ],
  healthcare: [
    '#3B82F6', // Blue - Primary
    '#10B981', // Green - Success/Health
    '#F59E0B', // Amber - Warning
    '#EF4444', // Red - Critical
    '#8B5CF6', // Purple - Specialist
    '#06B6D4', // Cyan - Technology
    '#84CC16', // Lime - Growth
    '#F97316'  // Orange - Activity
  ]
};

// Common chart options for healthcare analytics
const getBaseChartOptions = (theme: 'light' | 'dark' = 'light') => ({
  responsive: true,
  maintainAspectRatio: false,
  interaction: {
    intersect: false,
    mode: 'index' as const,
  },
  plugins: {
    legend: {
      position: 'top' as const,
      labels: {
        color: theme === 'dark' ? '#F9FAFB' : '#374151',
        font: {
          size: 12,
          family: "'Inter', sans-serif"
        },
        usePointStyle: true,
        padding: 20
      }
    },
    tooltip: {
      backgroundColor: theme === 'dark' ? '#1F2937' : '#FFFFFF',
      titleColor: theme === 'dark' ? '#F9FAFB' : '#111827',
      bodyColor: theme === 'dark' ? '#D1D5DB' : '#374151',
      borderColor: theme === 'dark' ? '#374151' : '#E5E7EB',
      borderWidth: 1,
      cornerRadius: 8,
      displayColors: true,
      padding: 12,
      titleFont: {
        size: 14,
        weight: 'bold' as const
      },
      bodyFont: {
        size: 13
      }
    }
  },
  scales: {
    x: {
      grid: {
        color: theme === 'dark' ? '#374151' : '#F3F4F6',
        drawBorder: false
      },
      ticks: {
        color: theme === 'dark' ? '#9CA3AF' : '#6B7280',
        font: {
          size: 11
        }
      }
    },
    y: {
      grid: {
        color: theme === 'dark' ? '#374151' : '#F3F4F6',
        drawBorder: false
      },
      ticks: {
        color: theme === 'dark' ? '#9CA3AF' : '#6B7280',
        font: {
          size: 11
        }
      },
      beginAtZero: true
    }
  },
  elements: {
    point: {
      radius: 4,
      hoverRadius: 6,
      borderWidth: 2
    },
    line: {
      borderWidth: 3,
      tension: 0.4
    },
    bar: {
      borderRadius: 4,
      borderSkipped: false
    }
  }
});

// Revenue Trend Chart
interface RevenueTrendChartProps {
  data: Array<{ date: string; revenue: number; growth_rate?: number }>;
  title?: string;
  theme?: 'light' | 'dark';
  height?: number;
}

export const RevenueTrendChart: React.FC<RevenueTrendChartProps> = ({
  data,
  title = 'Revenue Trends',
  theme = 'light',
  height = 400
}) => {
  const chartData: ChartData<'line'> = {
    labels: data.map(item => format(parseISO(item.date), 'MMM dd')),
    datasets: [
      {
        label: 'Revenue (₹)',
        data: data.map(item => item.revenue),
        borderColor: CHART_COLORS.primary.border,
        backgroundColor: CHART_COLORS.primary.bg,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: CHART_COLORS.primary.border,
        pointBorderColor: '#FFFFFF',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6
      }
    ]
  };

  const options: ChartConfiguration<'line'>['options'] = {
    ...getBaseChartOptions(theme),
    plugins: {
      ...getBaseChartOptions(theme).plugins,
      title: {
        display: !!title,
        text: title,
        color: theme === 'dark' ? '#F9FAFB' : '#111827',
        font: {
          size: 16,
          weight: 'bold'
        },
        padding: 20
      }
    },
    scales: {
      ...getBaseChartOptions(theme).scales,
      y: {
        ...getBaseChartOptions(theme).scales?.y,
        ticks: {
          ...getBaseChartOptions(theme).scales?.y?.ticks,
          callback: function(value) {
            return '₹' + Number(value).toLocaleString('en-IN');
          }
        }
      }
    }
  };

  return (
    <div style={{ height }}>
      <Line data={chartData} options={options} />
    </div>
  );
};

// Appointment Status Distribution Chart
interface AppointmentStatusChartProps {
  data: Array<{ status: string; count: number; percentage: number }>;
  title?: string;
  theme?: 'light' | 'dark';
  height?: number;
}

export const AppointmentStatusChart: React.FC<AppointmentStatusChartProps> = ({
  data,
  title = 'Appointment Status Distribution',
  theme = 'light',
  height = 400
}) => {
  const chartData: ChartData<'doughnut'> = {
    labels: data.map(item => item.status.charAt(0).toUpperCase() + item.status.slice(1)),
    datasets: [
      {
        data: data.map(item => item.count),
        backgroundColor: CHART_COLORS.healthcare.slice(0, data.length),
        borderColor: CHART_COLORS.healthcare.slice(0, data.length).map(color => color),
        borderWidth: 2,
        hoverBorderWidth: 3
      }
    ]
  };

  const options: ChartConfiguration<'doughnut'>['options'] = {
    ...getBaseChartOptions(theme),
    plugins: {
      ...getBaseChartOptions(theme).plugins,
      title: {
        display: !!title,
        text: title,
        color: theme === 'dark' ? '#F9FAFB' : '#111827',
        font: {
          size: 16,
          weight: 'bold'
        },
        padding: 20
      },
      tooltip: {
        ...getBaseChartOptions(theme).plugins?.tooltip,
        callbacks: {
          label: function(context) {
            const item = data[context.dataIndex];
            return `${context.label}: ${item.count} (${item.percentage.toFixed(1)}%)`;
          }
        }
      }
    },
    cutout: '60%'
  };

  return (
    <div style={{ height }}>
      <Doughnut data={chartData} options={options} />
    </div>
  );
};

// Patient Demographics Chart
interface PatientDemographicsChartProps {
  ageData: Array<{ age_group: string; count: number; percentage: number }>;
  genderData: Array<{ gender: string; count: number; percentage: number }>;
  title?: string;
  theme?: 'light' | 'dark';
  height?: number;
}

export const PatientDemographicsChart: React.FC<PatientDemographicsChartProps> = ({
  ageData,
  genderData,
  title = 'Patient Demographics',
  theme = 'light',
  height = 400
}) => {
  const chartData: ChartData<'bar'> = {
    labels: ageData.map(item => item.age_group),
    datasets: [
      {
        label: 'Male Patients',
        data: ageData.map(ageGroup => {
          const maleData = genderData.find(g => g.gender === 'male');
          return ageGroup.count * (maleData?.percentage || 0) / 100;
        }),
        backgroundColor: CHART_COLORS.primary.bg,
        borderColor: CHART_COLORS.primary.border,
        borderWidth: 1
      },
      {
        label: 'Female Patients',
        data: ageData.map(ageGroup => {
          const femaleData = genderData.find(g => g.gender === 'female');
          return ageGroup.count * (femaleData?.percentage || 0) / 100;
        }),
        backgroundColor: CHART_COLORS.success.bg,
        borderColor: CHART_COLORS.success.border,
        borderWidth: 1
      }
    ]
  };

  const options: ChartConfiguration<'bar'>['options'] = {
    ...getBaseChartOptions(theme),
    plugins: {
      ...getBaseChartOptions(theme).plugins,
      title: {
        display: !!title,
        text: title,
        color: theme === 'dark' ? '#F9FAFB' : '#111827',
        font: {
          size: 16,
          weight: 'bold'
        },
        padding: 20
      }
    },
    scales: {
      ...getBaseChartOptions(theme).scales,
      x: {
        ...getBaseChartOptions(theme).scales?.x,
        stacked: true
      },
      y: {
        ...getBaseChartOptions(theme).scales?.y,
        stacked: true
      }
    }
  };

  return (
    <div style={{ height }}>
      <Bar data={chartData} options={options} />
    </div>
  );
};

// Doctor Performance Radar Chart
interface DoctorPerformanceChartProps {
  data: Array<{
    doctor_name: string;
    metrics: {
      patient_satisfaction: number;
      appointment_completion: number;
      revenue_generation: number;
      consultation_quality: number;
      punctuality: number;
    };
  }>;
  selectedDoctor?: string;
  title?: string;
  theme?: 'light' | 'dark';
  height?: number;
}

export const DoctorPerformanceChart: React.FC<DoctorPerformanceChartProps> = ({
  data,
  selectedDoctor,
  title = 'Doctor Performance Metrics',
  theme = 'light',
  height = 400
}) => {
  const selectedData = data.find(d => d.doctor_name === selectedDoctor) || data[0];
  
  if (!selectedData) {
    return <div>No data available</div>;
  }

  const chartData: ChartData<'radar'> = {
    labels: [
      'Patient Satisfaction',
      'Appointment Completion',
      'Revenue Generation',
      'Consultation Quality',
      'Punctuality'
    ],
    datasets: [
      {
        label: selectedData.doctor_name,
        data: [
          selectedData.metrics.patient_satisfaction,
          selectedData.metrics.appointment_completion,
          selectedData.metrics.revenue_generation,
          selectedData.metrics.consultation_quality,
          selectedData.metrics.punctuality
        ],
        backgroundColor: CHART_COLORS.primary.bg,
        borderColor: CHART_COLORS.primary.border,
        borderWidth: 2,
        pointBackgroundColor: CHART_COLORS.primary.border,
        pointBorderColor: '#FFFFFF',
        pointBorderWidth: 2,
        pointRadius: 4
      }
    ]
  };

  const options: ChartConfiguration<'radar'>['options'] = {
    ...getBaseChartOptions(theme),
    plugins: {
      ...getBaseChartOptions(theme).plugins,
      title: {
        display: !!title,
        text: title,
        color: theme === 'dark' ? '#F9FAFB' : '#111827',
        font: {
          size: 16,
          weight: 'bold'
        },
        padding: 20
      }
    },
    scales: {
      r: {
        beginAtZero: true,
        max: 100,
        grid: {
          color: theme === 'dark' ? '#374151' : '#F3F4F6'
        },
        angleLines: {
          color: theme === 'dark' ? '#374151' : '#F3F4F6'
        },
        ticks: {
          color: theme === 'dark' ? '#9CA3AF' : '#6B7280',
          font: {
            size: 10
          },
          stepSize: 20
        },
        pointLabels: {
          color: theme === 'dark' ? '#F9FAFB' : '#374151',
          font: {
            size: 12
          }
        }
      }
    }
  };

  return (
    <div style={{ height }}>
      <Radar data={chartData} options={options} />
    </div>
  );
};

// Revenue by Department Chart
interface RevenueDepartmentChartProps {
  data: Array<{ department: string; revenue: number; percentage: number }>;
  title?: string;
  theme?: 'light' | 'dark';
  height?: number;
  chartType?: 'bar' | 'pie';
}

export const RevenueDepartmentChart: React.FC<RevenueDepartmentChartProps> = ({
  data,
  title = 'Revenue by Department',
  theme = 'light',
  height = 400,
  chartType = 'bar'
}) => {
  const chartData: ChartData<'bar' | 'pie'> = {
    labels: data.map(item => item.department),
    datasets: [
      {
        label: chartType === 'bar' ? 'Revenue (₹)' : undefined,
        data: data.map(item => item.revenue),
        backgroundColor: CHART_COLORS.healthcare.slice(0, data.length),
        borderColor: CHART_COLORS.healthcare.slice(0, data.length),
        borderWidth: chartType === 'bar' ? 1 : 2
      }
    ]
  };

  const baseOptions = getBaseChartOptions(theme);
  const options: ChartConfiguration<'bar' | 'pie'>['options'] = {
    ...baseOptions,
    plugins: {
      ...baseOptions.plugins,
      title: {
        display: !!title,
        text: title,
        color: theme === 'dark' ? '#F9FAFB' : '#111827',
        font: {
          size: 16,
          weight: 'bold'
        },
        padding: 20
      },
      tooltip: {
        ...baseOptions.plugins?.tooltip,
        callbacks: {
          label: function(context) {
            const item = data[context.dataIndex];
            return `${context.label}: ₹${item.revenue.toLocaleString('en-IN')} (${item.percentage.toFixed(1)}%)`;
          }
        }
      }
    },
    ...(chartType === 'bar' && {
      scales: {
        ...baseOptions.scales,
        y: {
          ...baseOptions.scales?.y,
          ticks: {
            ...baseOptions.scales?.y?.ticks,
            callback: function(value) {
              return '₹' + Number(value).toLocaleString('en-IN');
            }
          }
        }
      }
    })
  };

  return (
    <div style={{ height }}>
      {chartType === 'bar' ? (
        <Bar data={chartData as ChartData<'bar'>} options={options as ChartConfiguration<'bar'>['options']} />
      ) : (
        <Pie data={chartData as ChartData<'pie'>} options={options as ChartConfiguration<'pie'>['options']} />
      )}
    </div>
  );
};

// Appointment Trends with Forecasting Chart
interface AppointmentTrendsChartProps {
  historicalData: Array<{ date: string; appointments: number; cancellations: number }>;
  forecastData?: Array<{ date: string; predicted_appointments: number; confidence_interval: [number, number] }>;
  title?: string;
  theme?: 'light' | 'dark';
  height?: number;
}

export const AppointmentTrendsChart: React.FC<AppointmentTrendsChartProps> = ({
  historicalData,
  forecastData = [],
  title = 'Appointment Trends & Forecast',
  theme = 'light',
  height = 400
}) => {
  const allDates = [
    ...historicalData.map(item => item.date),
    ...forecastData.map(item => item.date)
  ];

  const chartData: ChartData<'line'> = {
    labels: allDates.map(date => format(parseISO(date), 'MMM dd')),
    datasets: [
      {
        label: 'Historical Appointments',
        data: [
          ...historicalData.map(item => item.appointments),
          ...Array(forecastData.length).fill(null)
        ],
        borderColor: CHART_COLORS.primary.border,
        backgroundColor: CHART_COLORS.primary.bg,
        fill: false,
        tension: 0.4,
        pointRadius: 3
      },
      {
        label: 'Cancellations',
        data: [
          ...historicalData.map(item => item.cancellations),
          ...Array(forecastData.length).fill(null)
        ],
        borderColor: CHART_COLORS.danger.border,
        backgroundColor: CHART_COLORS.danger.bg,
        fill: false,
        tension: 0.4,
        pointRadius: 3
      },
      ...(forecastData.length > 0 ? [{
        label: 'Predicted Appointments',
        data: [
          ...Array(historicalData.length).fill(null),
          ...forecastData.map(item => item.predicted_appointments)
        ],
        borderColor: CHART_COLORS.warning.border,
        backgroundColor: CHART_COLORS.warning.bg,
        borderDash: [5, 5],
        fill: false,
        tension: 0.4,
        pointRadius: 3
      }] : [])
    ]
  };

  const options: ChartConfiguration<'line'>['options'] = {
    ...getBaseChartOptions(theme),
    plugins: {
      ...getBaseChartOptions(theme).plugins,
      title: {
        display: !!title,
        text: title,
        color: theme === 'dark' ? '#F9FAFB' : '#111827',
        font: {
          size: 16,
          weight: 'bold'
        },
        padding: 20
      },
      annotation: forecastData.length > 0 ? {
        annotations: {
          line1: {
            type: 'line',
            xMin: historicalData.length - 1,
            xMax: historicalData.length - 1,
            borderColor: theme === 'dark' ? '#6B7280' : '#9CA3AF',
            borderWidth: 2,
            borderDash: [2, 2],
            label: {
              content: 'Forecast',
              enabled: true,
              position: 'top'
            }
          }
        }
      } : undefined
    }
  };

  return (
    <div style={{ height }}>
      <Line data={chartData} options={options} />
    </div>
  );
};

// Heatmap Chart Component (custom implementation)
interface HeatmapChartProps {
  data: Array<{ x: string; y: string; value: number }>;
  title?: string;
  theme?: 'light' | 'dark';
  height?: number;
}

export const HeatmapChart: React.FC<HeatmapChartProps> = ({
  data,
  title = 'Activity Heatmap',
  theme = 'light',
  height = 400
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current || !data.length) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Custom heatmap implementation
    const cellWidth = canvas.width / Math.max(...data.map(d => parseInt(d.x))) || 20;
    const cellHeight = canvas.height / Math.max(...data.map(d => parseInt(d.y))) || 20;
    const maxValue = Math.max(...data.map(d => d.value));

    data.forEach(point => {
      const intensity = point.value / maxValue;
      const alpha = Math.min(intensity * 0.8 + 0.2, 1);
      
      ctx.fillStyle = `rgba(59, 130, 246, ${alpha})`;
      ctx.fillRect(
        parseInt(point.x) * cellWidth,
        parseInt(point.y) * cellHeight,
        cellWidth,
        cellHeight
      );
    });
  }, [data]);

  return (
    <div style={{ height }} className="relative">
      {title && (
        <h3 className={`text-lg font-semibold mb-4 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
          {title}
        </h3>
      )}
      <canvas 
        ref={canvasRef}
        width={800}
        height={600}
        className="w-full h-full border border-gray-200 rounded-lg"
      />
    </div>
  );
};

// Export all chart components
export {
  RevenueTrendChart,
  AppointmentStatusChart,
  PatientDemographicsChart,
  DoctorPerformanceChart,
  RevenueDepartmentChart,
  AppointmentTrendsChart,
  HeatmapChart
};

// Chart utilities
export const chartUtils = {
  generateGradient: (ctx: CanvasRenderingContext2D, color1: string, color2: string) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, color1);
    gradient.addColorStop(1, color2);
    return gradient;
  },
  
  formatCurrency: (value: number) => {
    return '₹' + value.toLocaleString('en-IN');
  },
  
  formatPercentage: (value: number) => {
    return value.toFixed(1) + '%';
  },
  
  getColorByValue: (value: number, max: number, colorScale = CHART_COLORS.healthcare) => {
    const index = Math.floor((value / max) * (colorScale.length - 1));
    return colorScale[Math.min(index, colorScale.length - 1)];
  }
};