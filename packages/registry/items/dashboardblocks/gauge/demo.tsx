import {
  Gauge,
  type GaugeBand,
  GaugeLegend,
  GaugeTargetKey,
  GaugeToneLabel,
  GaugeValue,
  gaugeToneConfig,
  getGaugeBand,
} from '@reg/dashboardblocks/gauge/gauge'

const bands: GaugeBand[] = [
  { from: 0, label: 'Crítico', to: 50, tone: 'critical' },
  { from: 50, label: 'Mejorable', to: 75, tone: 'caution' },
  { from: 75, label: 'Saludable', to: 100, tone: 'positive' },
]

const score = 82
const cpu = 64

export default function Demo() {
  const band = getGaugeBand(score, bands)
  return (
    <div className='flex w-full max-w-3xl flex-col gap-6 p-6'>
      <div className='grid gap-8 sm:grid-cols-2'>
        <div className='flex flex-col items-center gap-3'>
          <span className='text-sm font-medium'>Salud de la cuenta</span>
          <Gauge
            bands={bands}
            className='w-full max-w-60'
            colorByBand
            label='Salud de la cuenta'
            target={90}
            value={score}
            valueText={`${score} de 100`}
          >
            <GaugeValue className='text-4xl'>{score}</GaugeValue>
          </Gauge>
          {band && <GaugeToneLabel label={band.label} tone={band.tone} />}
        </div>
        <div className='flex flex-col items-center gap-3'>
          <span className='text-sm font-medium'>Uso de CPU</span>
          <Gauge
            className='w-full max-w-60'
            indicator='marker'
            label='Uso de CPU'
            sweep={270}
            value={cpu}
            valueText={`${cpu} %`}
          >
            <GaugeValue className='text-3xl'>{cpu} %</GaugeValue>
          </Gauge>
          <span className={`text-xs ${gaugeToneConfig.caution.text}`}>Carga moderada</span>
        </div>
      </div>
      <div className='flex flex-wrap items-center justify-between gap-3 border-t pt-4'>
        <GaugeLegend bands={bands} />
        <GaugeTargetKey label='Objetivo' />
      </div>
    </div>
  )
}
