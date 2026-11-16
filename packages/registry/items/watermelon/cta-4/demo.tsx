import { PerformanceOverview, type PeriodData } from '@reg/watermelon/cta-4/cta-4'

const periods: PeriodData[] = [
  {
    id: 'semana',
    label: 'Semana',
    metrics: [
      { id: 'ventas', label: 'Ventas', value: '$12.480.000', changePercent: 8.4, icon: 'finance' },
      { id: 'clientes', label: 'Clientes nuevos', value: '342', changePercent: 12.1, icon: 'users' },
      { id: 'pedidos', label: 'Pedidos', value: '1.208', changePercent: -2.3, icon: 'product' },
      { id: 'conversion', label: 'Conversión', value: '3,8%', changePercent: 0.6, icon: 'chart' },
    ],
    activities: [
      { id: 'a1', title: 'Pago recibido de Comercial Andes', timestamp: 'Hace 12 min', value: '+$1.250.000', isPositive: true },
      { id: 'a2', title: 'Reembolso pedido #4821', timestamp: 'Hace 1 h', value: '-$89.990', isPositive: false },
      { id: 'a3', title: 'Suscripción anual renovada', timestamp: 'Hace 3 h', value: '+$540.000', isPositive: true },
    ],
  },
  {
    id: 'mes',
    label: 'Mes',
    metrics: [
      { id: 'ventas', label: 'Ventas', value: '$48.920.000', changePercent: 14.2, icon: 'finance' },
      { id: 'clientes', label: 'Clientes nuevos', value: '1.416', changePercent: 9.7, icon: 'users' },
      { id: 'pedidos', label: 'Pedidos', value: '5.034', changePercent: 4.1, icon: 'product' },
      { id: 'conversion', label: 'Conversión', value: '4,1%', changePercent: -0.4, icon: 'chart' },
    ],
    activities: [
      { id: 'b1', title: 'Cierre de campaña Cyber', timestamp: 'Hace 2 días', value: '+$8.300.000', isPositive: true },
      { id: 'b2', title: 'Pago a proveedores', timestamp: 'Hace 5 días', value: '-$2.100.000', isPositive: false },
    ],
  },
]

export default function Demo() {
  return (
    <PerformanceOverview
      title='Tu negocio,'
      accentWord='en tiempo real'
      subtitle='Revisa ventas, clientes y actividad reciente en un solo lugar.'
      ctaLabel='Ver reporte completo'
      periods={periods}
      defaultPeriodId='semana'
    />
  )
}
