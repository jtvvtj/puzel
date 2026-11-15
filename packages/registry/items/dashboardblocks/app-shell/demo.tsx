import { useState } from 'react'
import {
  ChartColumnIcon,
  CreditCardIcon,
  InboxIcon,
  LayoutDashboardIcon,
  LifeBuoyIcon,
  SettingsIcon,
  SparklesIcon,
  UserIcon,
  UsersIcon,
} from 'lucide-react'

import {
  AppBrand,
  AppBreadcrumbs,
  AppHeader,
  AppNav,
  NotificationsButton,
  PlanUsage,
  SearchButton,
  SidebarUserMenu,
  type AppTheme,
  type AppUser,
  type NavSection,
} from '@reg/dashboardblocks/app-shell/app-shell'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
} from '@reg/shadcn/sidebar/sidebar'

const pathname = '/analitica/ingresos'

const sections: NavSection[] = [
  {
    items: [
      { title: 'Inicio', href: '/', icon: <LayoutDashboardIcon /> },
      { title: 'Bandeja', href: '/bandeja', icon: <InboxIcon />, badge: 4 },
      {
        title: 'Analítica',
        icon: <ChartColumnIcon />,
        items: [
          { title: 'Ingresos', href: '/analitica/ingresos' },
          { title: 'Retención', href: '/analitica/retencion' },
          { title: 'Embudos', href: '/analitica/embudos', badge: 'Nuevo' },
        ],
      },
      { title: 'Clientes', href: '/clientes', icon: <UsersIcon /> },
    ],
  },
  {
    label: 'Cuenta',
    items: [
      { title: 'Facturación', href: '/facturacion', icon: <CreditCardIcon /> },
      { title: 'Ajustes', href: '/ajustes', icon: <SettingsIcon /> },
    ],
  },
]

const user: AppUser = { name: 'Lucía Romero', email: 'lucia@acme.es' }

export default function Demo() {
  const [theme, setTheme] = useState<AppTheme>('system')
  return (
    <SidebarProvider className='h-[440px] min-h-0 overflow-hidden rounded-xl border'>
      <Sidebar collapsible='none' className='border-r'>
        <SidebarHeader>
          <AppBrand
            href='/'
            name='Acme Analítica'
            description='Plan Equipo'
            logo={<SparklesIcon />}
          />
        </SidebarHeader>
        <SidebarContent>
          <AppNav pathname={pathname} sections={sections} />
        </SidebarContent>
        <SidebarFooter>
          <PlanUsage
            title='Consultas este mes'
            used={8240}
            limit={10000}
            unit='consultas'
            note='Se reinicia el 1 de abril'
            action={{ href: '/facturacion', label: 'Mejorar plan' }}
          />
          <SidebarUserMenu
            user={user}
            links={[
              { href: '/perfil', icon: <UserIcon />, label: 'Perfil' },
              { href: '/soporte', icon: <LifeBuoyIcon />, label: 'Soporte' },
            ]}
            theme={{ value: theme, onValueChange: setTheme }}
            onSignOut={() => {}}
          />
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className='min-w-0 overflow-auto'>
        <AppHeader>
          <AppBreadcrumbs
            items={[{ label: 'Analítica', href: '/analitica' }, { label: 'Ingresos' }]}
          />
          <div className='ml-auto flex items-center gap-2'>
            <SearchButton placeholder='Buscar' onOpen={() => {}} />
            <NotificationsButton count={3} onClick={() => {}} />
          </div>
        </AppHeader>
        <div className='flex flex-col gap-4 p-6'>
          <h1 className='text-xl font-semibold'>Ingresos</h1>
          <div className='grid gap-4 sm:grid-cols-3'>
            {[
              ['Ingresos de marzo', '184.250 €'],
              ['Ticket medio', '63 €'],
              ['Clientes nuevos', '412'],
            ].map(([label, value]) => (
              <div key={label} className='bg-card flex flex-col gap-1 rounded-xl border p-4'>
                <span className='text-muted-foreground text-sm'>{label}</span>
                <span className='text-2xl font-semibold tabular-nums'>{value}</span>
              </div>
            ))}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
