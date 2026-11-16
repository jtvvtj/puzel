import { useState } from 'react'

import {
  ConnectionRow,
  CopyButton,
  RoleMenu,
  SettingsRow,
  maskSecret,
  type ConnectionStatus,
  type Role,
} from '@reg/dashboardblocks/settings/settings'
import { Button } from '@reg/shadcn/button/button'

const connections: {
  name: string
  initials: string
  status: ConnectionStatus
  description: string
  action: string
}[] = [
  {
    name: 'Stripe',
    initials: 'St',
    status: 'connected',
    description: 'Sincroniza pagos y suscripciones cada 15 minutos.',
    action: 'Desconectar',
  },
  {
    name: 'HubSpot',
    initials: 'Hu',
    status: 'error',
    description: 'El token caducó el 12 de marzo. Vuelve a conectar para reanudar la sincronización.',
    action: 'Reconectar',
  },
  {
    name: 'Google Analytics',
    initials: 'GA',
    status: 'paused',
    description: 'Importación en pausa desde el 2 de marzo.',
    action: 'Reanudar',
  },
  {
    name: 'Slack',
    initials: 'Sl',
    status: 'disconnected',
    description: 'Recibe alertas del panel en un canal de tu equipo.',
    action: 'Conectar',
  },
]

const apiKey = 'clave_de_ejemplo_0000000000000000'

export default function Demo() {
  const [role, setRole] = useState<Role>('member')

  return (
    <div className='@container flex w-full max-w-3xl flex-col gap-6 p-6'>
      <div className='divide-border flex flex-col divide-y'>
        {connections.map((connection) => (
          <ConnectionRow
            key={connection.name}
            name={connection.name}
            status={connection.status}
            description={connection.description}
            logo={
              <span className='bg-muted flex size-9 shrink-0 items-center justify-center rounded-md text-xs font-semibold'>
                {connection.initials}
              </span>
            }
            actions={
              <Button variant='outline' size='sm'>
                {connection.action}
              </Button>
            }
          />
        ))}
      </div>
      <div className='flex flex-col gap-5'>
        <SettingsRow
          id='rol-lucia'
          label='Lucía Fernández'
          description='lucia.fernandez@acme.es'
        >
          <RoleMenu
            label='Rol de Lucía Fernández'
            value={role}
            onValueChange={setRole}
          />
        </SettingsRow>
        <SettingsRow
          id='clave-api'
          label='Clave de API'
          description='Úsala para autenticar las peticiones desde tu servidor.'
        >
          <code className='bg-muted rounded px-2 py-1 font-mono text-xs'>
            {maskSecret(apiKey)}
          </code>
          <CopyButton label='Copiar clave de API' value={apiKey} />
        </SettingsRow>
      </div>
    </div>
  )
}
