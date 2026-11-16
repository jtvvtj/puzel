import { FunnelChart } from '@reg/boldkit/funnel-chart/funnel-chart'

const data = [
  { name: 'Visitas', value: 12000 },
  { name: 'Registros', value: 5400 },
  { name: 'Prueba gratuita', value: 2100 },
  { name: 'Clientes', value: 760 },
]

export default function Demo() {
  return (
    <div className="w-[420px]">
      <FunnelChart data={data} height={300} ariaLabel="Embudo de conversión" />
    </div>
  )
}
