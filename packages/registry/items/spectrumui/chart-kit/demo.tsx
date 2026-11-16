'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis } from 'recharts';

import { ChartFrame, ChartLegend, ChartTooltipContent, MONTHLY_TRAFFIC, SERIES } from '@reg/spectrumui/chart-kit/chart-kit';

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const data = MONTHLY_TRAFFIC.map((row, i) => ({ ...row, month: MESES[i] ?? row.month }));

export default function ChartKitDemo() {
  return (
    <div className="w-full max-w-xl">
      <ChartFrame className="flex flex-col">
        <ChartLegend
          items={[
            { label: 'Escritorio', color: SERIES.desktop.color },
            { label: 'Móvil', color: SERIES.mobile.color },
          ]}
        />
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.15} />
            <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: 'currentColor', fontSize: 11 }} />
            <Tooltip cursor={{ fill: 'currentColor', fillOpacity: 0.06 }} content={<ChartTooltipContent />} />
            <Bar dataKey="desktop" name="Escritorio" fill={SERIES.desktop.color} radius={[4, 4, 0, 0]} />
            <Bar dataKey="mobile" name="Móvil" fill={SERIES.mobile.color} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartFrame>
    </div>
  );
}
