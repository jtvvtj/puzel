import { Chart } from './chart-2'

const VENTAS = [
  { mes: 'Ene', tienda: 4200, online: 2400 },
  { mes: 'Feb', tienda: 3800, online: 2900 },
  { mes: 'Mar', tienda: 4600, online: 3400 },
  { mes: 'Abr', tienda: 4100, online: 3900 },
  { mes: 'May', tienda: 5200, online: 4300 },
  { mes: 'Jun', tienda: 5600, online: 4800 },
]

export default function ChartDemo() {
  return (
    <div className="w-full max-w-2xl p-4">
      <Chart
        id="ventas-semestre"
        type="bar"
        title="Ventas del semestre"
        description="Tienda física versus canal online (miles de pesos)"
        data={VENTAS}
        xKey="mes"
        series={[
          { key: 'tienda', label: 'Tienda' },
          { key: 'online', label: 'Online' },
        ]}
        showLegend
      />
    </div>
  )
}
