'use client';

import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { Radar } from 'react-chartjs-2';
import type { DimensionResult } from '@/types/evaluation';

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

interface RadarChartProps {
  dimensions: Pick<DimensionResult, 'key' | 'name' | 'score'>[];
}

export default function RadarChart({ dimensions }: RadarChartProps) {
  const data = {
    labels: dimensions.map(d => d.name),
    datasets: [
      {
        label: '可读性',
        data: dimensions.map(d => d.score),
        backgroundColor: 'rgba(88, 166, 255, 0.15)',
        borderColor: 'rgba(88, 166, 255, 0.8)',
        borderWidth: 2,
        pointBackgroundColor: dimensions.map(d => {
          if (d.score >= 90) return '#4ADE80';
          if (d.score >= 75) return '#60A5FA';
          if (d.score >= 60) return '#FACC15';
          if (d.score >= 40) return '#FB923C';
          return '#EF4444';
        }),
        pointBorderColor: 'transparent',
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
  };

  const options = {
    scales: {
      r: {
        beginAtZero: true,
        max: 100,
        min: 0,
        ticks: {
          stepSize: 20,
          display: true,
          backdropColor: 'transparent',
          color: '#6E7681',
          font: { size: 10 },
        },
        grid: {
          color: 'rgba(255, 255, 255, 0.06)',
        },
        angleLines: {
          color: 'rgba(255, 255, 255, 0.06)',
        },
        pointLabels: {
          color: '#E6EDF3',
          font: { size: 12, family: 'Inter, sans-serif' },
        },
      },
    },
    plugins: {
      legend: { display: false },
    },
    maintainAspectRatio: true,
  };

  return (
    <div className="p-4 bg-surface-raised rounded-xl border border-white/[0.06] animate-fade-in">
      <Radar data={data} options={options} />
    </div>
  );
}
