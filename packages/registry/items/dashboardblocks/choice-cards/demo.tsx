import { useState } from 'react'
import { BuildingIcon, RocketIcon, UserIcon } from 'lucide-react'

import {
  ChoiceCards,
  type ChoiceCardOption,
} from '@reg/dashboardblocks/choice-cards/choice-cards'

const planes: ChoiceCardOption[] = [
  {
    value: 'personal',
    title: 'Personal',
    icon: <UserIcon />,
    aside: '0 €/mes',
    description: 'Para proyectos propios. Hasta 3 paneles.',
  },
  {
    value: 'equipo',
    title: 'Equipo',
    icon: <RocketIcon />,
    badge: 'Popular',
    aside: '29 €/mes',
    description: 'Paneles ilimitados y hasta 10 miembros.',
  },
  {
    value: 'empresa',
    title: 'Empresa',
    icon: <BuildingIcon />,
    aside: 'A medida',
    description: 'SSO, auditoría y soporte dedicado.',
    disabled: true,
  },
]

const avisos: ChoiceCardOption[] = [
  { value: 'email', title: 'Correo electrónico', description: 'Resumen diario a las 9:00.' },
  { value: 'slack', title: 'Slack', description: 'Alertas críticas en #operaciones.' },
  { value: 'sms', title: 'SMS', description: 'Solo incidencias fuera de horario.' },
]

export default function Demo() {
  const [plan, setPlan] = useState('equipo')
  const [canales, setCanales] = useState<string[]>(['email'])
  return (
    <div className='flex w-full max-w-3xl flex-col gap-6 p-6'>
      <div className='flex flex-col gap-2'>
        <span id='plan-label' className='text-sm font-medium'>
          Plan
        </span>
        <ChoiceCards
          aria-labelledby='plan-label'
          className='@container sm:grid-cols-3'
          options={planes}
          value={plan}
          onValueChange={setPlan}
        />
      </div>
      <div className='flex flex-col gap-2'>
        <span id='avisos-label' className='text-sm font-medium'>
          Canales de aviso
        </span>
        <ChoiceCards
          aria-labelledby='avisos-label'
          type='checkbox'
          options={avisos}
          value={canales}
          onValueChange={setCanales}
        />
      </div>
    </div>
  )
}
