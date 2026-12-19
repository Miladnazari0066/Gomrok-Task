import React from 'react';
import {
  BarChart,
  Bar,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fa } from '../utils/jalali';

interface DashboardPalletsChartProps {
  data: Array<{
    label: string;
    entryPallets: number;
    exitPallets: number;
  }>;
  isDark: boolean;
}

export const DashboardPalletsChart: React.FC<DashboardPalletsChartProps> = ({ data, isDark }) => (
  <div className="h-[260px] w-full" dir="ltr">
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} barGap={6}>
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          stroke={isDark ? 'rgba(255,255,255,0.08)' : '#E5ECE8'}
        />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 11, fill: isDark ? '#9DB0A5' : '#5A6B62' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: isDark ? '#9DB0A5' : '#5A6B62' }}
          axisLine={false}
          tickLine={false}
          width={36}
        />
        <Tooltip
          cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(16,185,129,0.06)' }}
          contentStyle={{
            backgroundColor: isDark ? '#17201C' : '#FFFFFF',
            borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#DCE5E0',
            borderRadius: '14px',
            fontSize: '12px',
            color: isDark ? '#EEF3F0' : '#17201B',
            direction: 'rtl',
          }}
          formatter={(value: unknown, name: unknown) => [
            `${fa(Number(value) || 0)} پالت`,
            name === 'entryPallets' ? 'ورود' : 'خروج',
          ]}
        />
        <Bar
          dataKey="entryPallets"
          fill={isDark ? '#64748B' : '#1F2723'}
          radius={[8, 8, 2, 2]}
          maxBarSize={32}
        />
        <Bar
          dataKey="exitPallets"
          fill={isDark ? '#34D399' : '#10B981'}
          radius={[8, 8, 2, 2]}
          maxBarSize={32}
        />
      </BarChart>
    </ResponsiveContainer>
  </div>
);
