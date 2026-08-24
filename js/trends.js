/**
 * WeatherSense AI - Historical Trends & Analytics
 * Integrates Chart.js for 14-day temperature, rainfall accumulation, and atmospheric dynamics.
 */

import { store } from './weatherState.js';

export class WeatherTrendsController {
  constructor() {
    this.tempChart = null;
    this.precipChart = null;
  }

  renderCharts() {
    if (typeof Chart === 'undefined') {
      console.warn('Chart.js not loaded');
      return;
    }

    const weatherData = store.weatherData;
    const daily = weatherData?.weather?.daily;
    if (!daily || !daily.time) return;

    const labels = daily.time.map(t => {
      const d = new Date(t);
      return d.toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric' });
    });

    const maxTemps = daily.temperature_2m_max || [];
    const minTemps = daily.temperature_2m_min || [];
    const precipSum = daily.precipitation_sum || [];

    const isDark = store.theme === 'dark';
    const textColor = isDark ? '#cbd5e1' : '#475569';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';

    // 1. Temperature Chart
    const tempCanvas = document.getElementById('tempTrendChart');
    if (tempCanvas) {
      if (this.tempChart) this.tempChart.destroy();

      this.tempChart = new Chart(tempCanvas, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'High Temp (°C)',
              data: maxTemps,
              borderColor: '#f97316',
              backgroundColor: 'rgba(249, 115, 22, 0.12)',
              fill: true,
              tension: 0.35,
              borderWidth: 2.5,
              pointRadius: 4,
              pointHoverRadius: 6
            },
            {
              label: 'Low Temp (°C)',
              data: minTemps,
              borderColor: '#3b82f6',
              backgroundColor: 'rgba(59, 130, 246, 0.08)',
              fill: true,
              tension: 0.35,
              borderWidth: 2.5,
              pointRadius: 4,
              pointHoverRadius: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              labels: { color: textColor, font: { family: 'Inter', size: 12, weight: 600 } }
            },
            tooltip: {
              padding: 10,
              titleFont: { family: 'Inter', weight: 700 },
              bodyFont: { family: 'Inter' }
            }
          },
          scales: {
            x: {
              grid: { color: gridColor },
              ticks: { color: textColor, font: { family: 'Inter', size: 11 } }
            },
            y: {
              grid: { color: gridColor },
              ticks: { color: textColor, font: { family: 'Inter', size: 11 } }
            }
          }
        }
      });
    }

    // 2. Precipitation Chart
    const precipCanvas = document.getElementById('precipTrendChart');
    if (precipCanvas) {
      if (this.precipChart) this.precipChart.destroy();

      this.precipChart = new Chart(precipCanvas, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: 'Precipitation (mm)',
              data: precipSum,
              backgroundColor: 'rgba(18, 96, 217, 0.75)',
              hoverBackgroundColor: '#1260d9',
              borderRadius: 6,
              borderSkipped: false
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              labels: { color: textColor, font: { family: 'Inter', size: 12, weight: 600 } }
            }
          },
          scales: {
            x: {
              grid: { color: gridColor },
              ticks: { color: textColor, font: { family: 'Inter', size: 11 } }
            },
            y: {
              grid: { color: gridColor },
              ticks: { color: textColor, font: { family: 'Inter', size: 11 } }
            }
          }
        }
      });
    }
  }
}
