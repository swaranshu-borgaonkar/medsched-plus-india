# Chart.js Analytics Dependencies

## Required NPM Packages

To enable the comprehensive Chart.js analytics system, install the following packages:

```bash
npm install chart.js react-chartjs-2 chartjs-adapter-date-fns date-fns
```

### Package Details:

1. **chart.js** (^4.4.0)
   - Core Chart.js library for creating responsive charts
   - Provides all chart types: Line, Bar, Doughnut, Pie, Radar, etc.

2. **react-chartjs-2** (^5.2.0)
   - React wrapper for Chart.js
   - Provides React components for all chart types

3. **chartjs-adapter-date-fns** (^3.0.0)
   - Date adapter for Chart.js time scales
   - Enables time-based x-axis formatting

4. **date-fns** (^2.30.0)
   - Modern JavaScript date utility library
   - Used for date formatting and manipulation in charts

## Optional Dependencies for Enhanced Features:

```bash
npm install jspdf html2canvas xlsx file-saver
```

1. **jspdf** - PDF export functionality
2. **html2canvas** - Convert DOM elements to canvas for PDF export
3. **xlsx** - Excel export functionality
4. **file-saver** - File download utilities

## Chart.js Plugins (Optional):

```bash
npm install chartjs-plugin-annotation chartjs-plugin-datalabels
```

1. **chartjs-plugin-annotation** - Add annotations, lines, and boxes to charts
2. **chartjs-plugin-datalabels** - Display data labels on chart elements

## Installation Command:

```bash
# Essential packages
npm install chart.js react-chartjs-2 chartjs-adapter-date-fns date-fns

# Optional export functionality
npm install jspdf html2canvas xlsx file-saver

# Optional chart plugins
npm install chartjs-plugin-annotation chartjs-plugin-datalabels
```

## Usage:

After installation, the analytics dashboard will provide:

- **Real-time Revenue Trends** - Line charts with growth rates
- **Appointment Status Distribution** - Doughnut charts with percentages
- **Patient Demographics** - Stacked bar charts by age/gender
- **Doctor Performance** - Radar charts with multiple metrics
- **Department Revenue** - Bar and pie charts
- **Appointment Trends** - Time-series with forecasting
- **Operational Heatmaps** - Custom canvas-based visualizations

## Features Enabled:

✅ **Interactive Charts** - Hover effects, tooltips, legends
✅ **Responsive Design** - Charts adapt to container size
✅ **Theme Support** - Light/dark mode for all charts
✅ **Real-time Updates** - Charts update with live data
✅ **Export Functionality** - PDF, Excel, CSV export
✅ **Healthcare-specific** - Medical color schemes and styling
✅ **Accessibility** - Screen reader friendly charts
✅ **Performance Optimized** - Efficient rendering for large datasets

## Chart Types Implemented:

1. **Line Charts** - Revenue trends, appointment forecasting
2. **Bar Charts** - Patient demographics, department comparison
3. **Doughnut Charts** - Status distribution, payment methods
4. **Pie Charts** - Revenue breakdown, appointment types
5. **Radar Charts** - Doctor performance metrics
6. **Heatmaps** - Activity patterns, utilization rates
7. **Time-series** - Historical trends with predictions

All charts include healthcare-specific features like HIPAA-compliant styling, medical color palettes, and clinical data formatting.