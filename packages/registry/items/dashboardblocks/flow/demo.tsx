import {
  FlowChart,
  type FlowLink,
  type FlowNode,
  FlowPathSteps,
} from '@reg/dashboardblocks/flow/flow'

const nodes: FlowNode[] = [
  { id: 'google', label: 'Google' },
  { id: 'directo', label: 'Directo' },
  { id: 'newsletter', label: 'Newsletter' },
  { id: 'precios', label: 'Precios' },
  { id: 'blog', label: 'Blog' },
  { id: 'salida-1', kind: 'exit', label: 'Abandono' },
  { id: 'registro', label: 'Registro' },
  { id: 'salida-2', kind: 'exit', label: 'Abandono' },
]

const links: FlowLink[] = [
  { source: 'google', target: 'precios', value: 4200 },
  { source: 'google', target: 'blog', value: 2600 },
  { source: 'google', target: 'salida-1', value: 1800 },
  { source: 'directo', target: 'precios', value: 3100 },
  { source: 'directo', target: 'salida-1', value: 900 },
  { source: 'newsletter', target: 'blog', value: 1500 },
  { source: 'newsletter', target: 'precios', value: 700 },
  { source: 'precios', target: 'registro', value: 3400 },
  { source: 'precios', target: 'salida-2', value: 4600 },
  { source: 'blog', target: 'registro', value: 900 },
  { source: 'blog', target: 'salida-2', value: 3200 },
]

export default function Demo() {
  return (
    <div className='flex w-full max-w-3xl flex-col gap-4 p-6'>
      <div>
        <h3 className='text-sm font-medium'>Recorrido hasta el registro</h3>
        <p className='text-muted-foreground text-xs'>Sesiones de marzo de 2026</p>
      </div>
      <FlowChart
        emphasis='registro'
        height={300}
        label='Recorrido hasta el registro'
        links={links}
        minWidth='36rem'
        nodes={nodes}
      />
      <div className='flex flex-col gap-1'>
        <span className='text-muted-foreground text-xs'>Camino más frecuente</span>
        <FlowPathSteps
          steps={[{ label: 'Google' }, { label: 'Precios' }, { label: 'Registro' }]}
        />
      </div>
    </div>
  )
}
