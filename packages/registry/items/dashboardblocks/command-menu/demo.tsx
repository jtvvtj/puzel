import {
  FileTextIcon,
  LayoutDashboardIcon,
  PlusIcon,
  SettingsIcon,
  UserIcon,
  UsersIcon,
} from 'lucide-react'
import { useCallback, useState } from 'react'

import {
  CommandMenu,
  type CommandMenuGroup,
  CommandMenuTrigger,
  useCommandMenuShortcut,
} from '@reg/dashboardblocks/command-menu/command-menu'

const groups: CommandMenuGroup[] = [
  {
    heading: 'Páginas',
    items: [
      { icon: <LayoutDashboardIcon />, id: 'panel', label: 'Panel', shortcut: 'G P' },
      { icon: <UsersIcon />, id: 'clientes', label: 'Clientes', shortcut: 'G C' },
      { icon: <FileTextIcon />, id: 'facturas', label: 'Facturas', shortcut: 'G F' },
      { icon: <SettingsIcon />, id: 'ajustes', label: 'Ajustes', keywords: ['configuración'] },
    ],
  },
  {
    heading: 'Acciones',
    items: [
      {
        description: 'Crea una factura en borrador',
        icon: <PlusIcon />,
        id: 'nueva-factura',
        label: 'Nueva factura',
        shortcut: '⌘N',
      },
      {
        description: 'Envía una invitación por email',
        icon: <PlusIcon />,
        id: 'invitar',
        label: 'Invitar a un compañero',
      },
    ],
  },
  {
    heading: 'Clientes recientes',
    items: [
      {
        description: 'Madrid · Plan Empresa',
        icon: <UserIcon />,
        id: 'cliente-1',
        label: 'Construcciones Ibéricas S.L.',
        meta: '12.480,00 €',
      },
      {
        description: 'Valencia · Plan Pro',
        icon: <UserIcon />,
        id: 'cliente-2',
        label: 'Laura Martínez',
        meta: '1.250,00 €',
      },
    ],
  },
]

export default function Demo() {
  const [open, setOpen] = useState(true)
  const openMenu = useCallback(() => setOpen(true), [])
  useCommandMenuShortcut(openMenu)

  return (
    <div className='flex w-full max-w-3xl flex-col items-center gap-4 p-6'>
      <CommandMenuTrigger onClick={openMenu} placeholder='Buscar…' />
      <CommandMenu
        emptyMessage='No hay resultados.'
        groups={groups}
        onNavigate={() => {}}
        onOpenChange={setOpen}
        open={open}
        placeholder='Busca páginas, acciones o clientes'
        title='Buscar'
      />
    </div>
  )
}
