import React from 'react'

type MinimalStatsProps = {
  value1?: string
  label1?: string
  value2?: string
  label2?: string
  value3?: string
  label3?: string
  value4?: string
  label4?: string
}

export const MinimalStats = ({
  value1 = '1.2M+',
  label1 = 'Usuarios activos',
  value2 = '99.9%',
  label2 = 'Disponibilidad',
  value3 = '42ms',
  label3 = 'Tiempo de respuesta',
  value4 = '250+',
  label4 = 'Nodos globales',
}: MinimalStatsProps) => {
  const stats = [
    { label: label1, value: value1 },
    { label: label2, value: value2 },
    { label: label3, value: value3 },
    { label: label4, value: value4 },
  ]
  return (
    <section className="bg-white min-h-screen flex flex-col justify-center font-manrope">
      <div className="max-w-7xl mx-auto px-5">
        <div className="flex justify-between">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col gap-1 border-l border-zinc-200 px-6 py-2 hover:bg-zinc-200"
            >
              <p className="text-3xl font-bold tracking-tight text-zinc-900 ">
                {stat.value}
              </p>
              <p className="text-xs font-medium text-zinc-500 uppercase tracking-widest">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
