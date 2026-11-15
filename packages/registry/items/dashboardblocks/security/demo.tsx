import {
  AuditSeverityLabel,
  CheckResultLabel,
  DeviceIcon,
  getSecurityScore,
  type AuditSeverity,
  type CheckResult,
  type DeviceKind,
} from '@reg/dashboardblocks/security/security'

const eventos: { id: string; severity: AuditSeverity; label: string; text: string }[] = [
  { id: 'e1', severity: 'critical', label: 'Crítico', text: 'Inicio de sesión desde un país no habitual' },
  { id: 'e2', severity: 'warning', label: 'Aviso', text: 'Clave de API sin rotar en 180 días' },
  { id: 'e3', severity: 'info', label: 'Info', text: 'Lucía Romero cambió su contraseña' },
]

const comprobaciones: { id: string; result: CheckResult; label: string; text: string; weight?: number }[] = [
  { id: 'c1', result: 'pass', label: 'Correcto', text: 'Autenticación en dos pasos obligatoria', weight: 3 },
  { id: 'c2', result: 'warn', label: 'Revisar', text: 'Política de contraseñas', weight: 2 },
  { id: 'c3', result: 'fail', label: 'Fallando', text: 'Registro de auditoría exportado' },
]

const sesiones: { id: string; kind: DeviceKind; name: string; where: string }[] = [
  { id: 's1', kind: 'desktop', name: 'Chrome en macOS', where: 'Madrid · sesión actual' },
  { id: 's2', kind: 'mobile', name: 'Safari en iPhone', where: 'Valencia · hace 2 días' },
]

export default function Demo() {
  const score = getSecurityScore(comprobaciones)
  return (
    <div className='flex w-full max-w-3xl flex-col gap-4 p-6 text-sm'>
      <section className='bg-card flex flex-col gap-2 rounded-xl border p-4'>
        <h3 className='font-medium'>Registro de auditoría</h3>
        {eventos.map((evento) => (
          <div key={evento.id} className='flex items-center gap-3'>
            <AuditSeverityLabel severity={evento.severity} label={evento.label} />
            <span>{evento.text}</span>
          </div>
        ))}
      </section>
      <section className='bg-card flex flex-col gap-2 rounded-xl border p-4'>
        <div className='flex items-baseline justify-between'>
          <h3 className='font-medium'>Comprobaciones</h3>
          <span className='text-muted-foreground tabular-nums'>Puntuación: {score}/100</span>
        </div>
        {comprobaciones.map((check) => (
          <div key={check.id} className='flex items-center justify-between gap-3'>
            <span>{check.text}</span>
            <CheckResultLabel result={check.result} label={check.label} />
          </div>
        ))}
      </section>
      <section className='bg-card flex flex-col gap-2 rounded-xl border p-4'>
        <h3 className='font-medium'>Sesiones activas</h3>
        {sesiones.map((sesion) => (
          <div key={sesion.id} className='flex items-center gap-3'>
            <DeviceIcon kind={sesion.kind} />
            <span className='font-medium'>{sesion.name}</span>
            <span className='text-muted-foreground'>{sesion.where}</span>
          </div>
        ))}
      </section>
    </div>
  )
}
