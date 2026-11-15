import {
  DeployHistory,
  DeployStatusLabel,
  DoraLabel,
  formatDuration,
  getDoraLevels,
  shortSha,
  type DeployStatus,
  type DoraInput,
} from '@reg/dashboardblocks/deployments/deployments'

const pattern: DeployStatus[] = [
  'success', 'success', 'failed', 'success', 'success', 'rolled-back', 'success',
  'success', 'success', 'success', 'failed', 'success', 'success', 'success',
  'success', 'success', 'success', 'success', 'running', 'queued',
]
const runs = pattern.map((status, index) => ({ id: `run-${index + 1}`, status }))

const recientes: { sha: string; branch: string; author: string; seconds: number; status: DeployStatus }[] = [
  { sha: 'a91f3c2e7b', branch: 'main', author: 'Lucía Romero', seconds: 0, status: 'queued' },
  { sha: '4be0d17f22', branch: 'main', author: 'Javier Ortega', seconds: 148, status: 'running' },
  { sha: 'c7d29a0e51', branch: 'main', author: 'Marta Gil', seconds: 212, status: 'success' },
  { sha: '0f6b8e33a9', branch: 'hotfix/pagos', author: 'Javier Ortega', seconds: 95, status: 'failed' },
]

const etiquetas: Record<DeployStatus, string> = {
  success: 'Listo',
  failed: 'Fallido',
  running: 'Compilando',
  queued: 'En cola',
  'rolled-back': 'Revertido',
}

const dora: DoraInput = {
  changeFailureRate: 0.08,
  deploysPerDay: 3.2,
  leadTimeHours: 30,
  restoreHours: 0.6,
}

const doraNombres: Record<keyof DoraInput, string> = {
  deploysPerDay: 'Frecuencia de despliegue',
  leadTimeHours: 'Tiempo de entrega',
  changeFailureRate: 'Tasa de fallos',
  restoreHours: 'Tiempo de recuperación',
}

export default function Demo() {
  const levels = getDoraLevels(dora)
  return (
    <div className='flex w-full max-w-3xl flex-col gap-4 p-6 text-sm'>
      <section className='bg-card flex flex-col gap-2 rounded-xl border p-4'>
        <div className='flex items-baseline justify-between'>
          <h3 className='font-medium'>Últimos 20 despliegues</h3>
          <span className='text-muted-foreground text-xs'>Más antiguo → más reciente</span>
        </div>
        <DeployHistory runs={runs} />
      </section>
      <section className='bg-card divide-y rounded-xl border'>
        {recientes.map((deploy) => (
          <div key={deploy.sha} className='flex items-center gap-3 px-4 py-2.5'>
            <DeployStatusLabel status={deploy.status} className='w-28'>
              {etiquetas[deploy.status]}
            </DeployStatusLabel>
            <code className='font-mono text-xs'>{shortSha(deploy.sha)}</code>
            <span className='text-muted-foreground'>{deploy.branch}</span>
            <span className='min-w-0 flex-1 truncate'>{deploy.author}</span>
            <span className='text-muted-foreground tabular-nums'>
              {deploy.status === 'queued' ? '—' : formatDuration(deploy.seconds)}
            </span>
          </div>
        ))}
      </section>
      <section className='bg-card grid gap-3 rounded-xl border p-4 sm:grid-cols-2'>
        {(Object.keys(doraNombres) as (keyof DoraInput)[]).map((key) => (
          <div key={key} className='flex items-center justify-between gap-2'>
            <span>{doraNombres[key]}</span>
            <DoraLabel level={levels[key]} />
          </div>
        ))}
      </section>
    </div>
  )
}
