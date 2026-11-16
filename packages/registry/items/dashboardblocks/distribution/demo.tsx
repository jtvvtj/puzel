import {
  BoxPlot,
  type BoxPlotRow,
  DistributionKey,
  Histogram,
  binValues,
  getNiceTicks,
} from '@reg/dashboardblocks/distribution/distribution'

const rows: BoxPlotRow[] = [
  { count: 412, label: 'Soporte', low: 4, q1: 12, median: 21, q3: 38, high: 72, mean: 27 },
  { count: 268, label: 'Ventas', low: 2, q1: 6, median: 11, q3: 19, high: 41, mean: 14 },
  { count: 155, label: 'Facturación', low: 8, q1: 18, median: 30, q3: 52, high: 96, mean: 36 },
  { count: 93, label: 'Técnico', low: 15, q1: 34, median: 55, q3: 88, high: 140, mean: 63 },
]

const times = [
  120, 145, 160, 180, 190, 210, 215, 230, 240, 250, 255, 260, 270, 280, 290, 300, 310, 320,
  330, 340, 350, 360, 380, 400, 420, 450, 480, 520, 560, 610, 680, 760, 890,
]
const edges = [0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000]
const bins = binValues(times, edges)

export default function Demo() {
  return (
    <div className='flex w-full max-w-3xl flex-col gap-8 p-6'>
      <section className='flex flex-col gap-3'>
        <div>
          <h3 className='text-sm font-medium'>Tiempo de primera respuesta por equipo</h3>
          <p className='text-muted-foreground text-xs'>Minutos, últimos 30 días</p>
        </div>
        <BoxPlot
          aria-label='Tiempo de primera respuesta por equipo'
          domain={[0, 150]}
          format={(value) => `${Math.round(value)} min`}
          rows={rows}
          ticks={getNiceTicks(0, 150, 4)}
          unit='tickets'
          whiskerLabel='Percentil 5–95'
        />
        <div className='text-muted-foreground flex flex-wrap gap-4 text-xs'>
          <span className='flex items-center gap-1.5'>
            <DistributionKey shape='box' /> Rango intercuartílico
          </span>
          <span className='flex items-center gap-1.5'>
            <DistributionKey shape='median' /> Mediana
          </span>
          <span className='flex items-center gap-1.5'>
            <DistributionKey shape='whisker' /> Percentil 5–95
          </span>
        </div>
      </section>
      <section className='flex flex-col gap-3'>
        <div>
          <h3 className='text-sm font-medium'>Latencia de la API</h3>
          <p className='text-muted-foreground text-xs'>Milisegundos por petición</p>
        </div>
        <Histogram
          aria-label='Latencia de la API'
          bins={bins}
          compare={[0, 4, 8, 7, 5, 3, 2, 2, 1, 1]}
          compareLabel='Semana anterior'
          formatEdge={(value) => `${value} ms`}
          label='Esta semana'
          markers={[{ label: 'p50', value: 300 }]}
          threshold={{ label: 'SLO', value: 600 }}
          tickEvery={2}
          unit='peticiones'
        />
      </section>
    </div>
  )
}
