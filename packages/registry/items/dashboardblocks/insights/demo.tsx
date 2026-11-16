import {
  InsightDrivers,
  InsightLabel,
  InsightText,
  getChangeTone,
  type InsightDriver,
  type InsightSegment,
} from '@reg/dashboardblocks/insights/insights'

const drivers: InsightDriver[] = [
  { label: 'Plan Pro', value: '+812', tone: 'positive' },
  { label: 'Tráfico orgánico', value: '+24 %', tone: 'positive' },
  { label: 'Bajas', value: '−14 %', tone: getChangeTone(-14, 'down') },
]

const texto: InsightSegment[] = [
  'Las altas crecieron un ',
  { text: '18,4 %', tone: 'positive' },
  ' respecto a febrero, hasta ',
  { text: '4.392 cuentas' },
  '. El coste de adquisición bajó a ',
  { text: '42 €', tone: 'positive' },
  '.',
]

const anomalia: InsightSegment[] = [
  'El reembolso medio se disparó a ',
  { text: '1.240 €', tone: 'negative' },
  ' el 12 de marzo, el triple de lo habitual.',
]

export default function Demo() {
  return (
    <div className='flex w-full max-w-3xl flex-col gap-4 p-6'>
      <article className='bg-card flex flex-col gap-2 rounded-xl border p-4'>
        <InsightLabel kind='positive' label='Positivo' />
        <InsightText segments={texto} />
        <InsightDrivers drivers={drivers} label='Por qué' />
      </article>
      <article className='bg-card flex flex-col gap-2 rounded-xl border p-4'>
        <InsightLabel kind='anomaly' label='Anomalía' />
        <InsightText segments={anomalia} />
        <InsightDrivers
          label='Por qué'
          drivers={[
            { label: 'Pedidos devueltos', value: '+37', tone: 'negative' },
            { label: 'Región', value: 'Cataluña' },
          ]}
        />
      </article>
    </div>
  )
}
