import {
  SentimentChart,
  type SentimentTopic,
  StarRating,
  getCsat,
  getRatingSummary,
} from '@reg/dashboardblocks/feedback/feedback'

const topics: SentimentTopic[] = [
  { label: 'Atención al cliente', negative: 18, neutral: 34, positive: 142 },
  { label: 'Facilidad de uso', negative: 26, neutral: 41, positive: 118 },
  { label: 'Rendimiento', negative: 47, neutral: 29, positive: 64 },
  { label: 'Precio', negative: 72, neutral: 38, positive: 41 },
  { label: 'Integraciones', negative: 21, neutral: 25, positive: 37 },
]

// Número de valoraciones de 1 a 5 estrellas.
const ratings = [14, 22, 61, 188, 315]

export default function Demo() {
  const summary = getRatingSummary(ratings)
  const csat = getCsat(ratings)
  return (
    <div className='flex w-full max-w-3xl flex-col gap-6 p-6'>
      <div className='flex flex-wrap items-center gap-6'>
        <div className='flex flex-col gap-1'>
          <span className='text-4xl font-light tabular-nums'>
            {summary.average.toLocaleString('es-ES', { maximumFractionDigits: 1 })}
          </span>
          <StarRating value={summary.average} />
          <span className='text-muted-foreground text-xs'>
            {summary.total.toLocaleString('es-ES')} valoraciones
          </span>
        </div>
        <div className='flex flex-col gap-1'>
          <span className='text-muted-foreground text-xs'>CSAT</span>
          <span className='text-2xl font-medium tabular-nums'>{Math.round(csat * 100)} %</span>
        </div>
      </div>
      <div className='flex flex-col gap-2'>
        <h3 className='text-sm font-medium'>Sentimiento por tema</h3>
        <SentimentChart label='Sentimiento por tema' topics={topics} />
      </div>
    </div>
  )
}
