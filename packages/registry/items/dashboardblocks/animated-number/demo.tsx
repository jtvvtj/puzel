import { AnimatedNumber } from '@reg/dashboardblocks/animated-number/animated-number'

const eur = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
})

const percent = new Intl.NumberFormat('es-ES', {
  style: 'percent',
  maximumFractionDigits: 1,
})

export default function Demo() {
  return (
    <div className='grid w-full max-w-3xl gap-4 p-6 sm:grid-cols-3'>
      <div className='bg-card flex flex-col gap-1 rounded-xl border p-4'>
        <span className='text-muted-foreground text-sm'>Ingresos del mes</span>
        <AnimatedNumber
          value={184250}
          duration={1400}
          formatter={(value) => eur.format(value)}
          className='text-2xl font-semibold tabular-nums'
        />
      </div>
      <div className='bg-card flex flex-col gap-1 rounded-xl border p-4'>
        <span className='text-muted-foreground text-sm'>Usuarios activos</span>
        <AnimatedNumber
          value={12873}
          easing='spring'
          formatter={(value) => Math.round(value).toLocaleString('es-ES')}
          className='text-2xl font-semibold tabular-nums'
        />
      </div>
      <div className='bg-card flex flex-col gap-1 rounded-xl border p-4'>
        <span className='text-muted-foreground text-sm'>Conversión</span>
        <AnimatedNumber
          value={0.0428}
          delay={200}
          easing='easeInOut'
          formatter={(value) => percent.format(value)}
          className='text-2xl font-semibold tabular-nums'
        />
      </div>
    </div>
  )
}
