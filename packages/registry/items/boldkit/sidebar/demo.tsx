import { Home, Inbox, Calendar, Settings, Users } from 'lucide-react'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarItem,
  SidebarProvider,
  SidebarSeparator,
  SidebarToggle,
} from '@reg/boldkit/sidebar/sidebar'
import { TooltipProvider } from '@reg/boldkit/tooltip/tooltip'

export default function Demo() {
  return (
    <TooltipProvider>
      <div className="h-[420px] w-[640px] max-w-full overflow-hidden border-3 border-foreground">
        <SidebarProvider className="h-full min-h-0">
          <Sidebar>
            <SidebarHeader>
              <span className="text-lg font-black uppercase">Acme</span>
            </SidebarHeader>
            <SidebarContent>
              <SidebarGroup>
                <SidebarGroupLabel>General</SidebarGroupLabel>
                <SidebarItem variant="active" icon={<Home className="h-4 w-4" />} tooltip="Inicio">Inicio</SidebarItem>
                <SidebarItem icon={<Inbox className="h-4 w-4" />} tooltip="Bandeja">Bandeja de entrada</SidebarItem>
                <SidebarItem icon={<Calendar className="h-4 w-4" />} tooltip="Calendario">Calendario</SidebarItem>
              </SidebarGroup>
              <SidebarSeparator />
              <SidebarGroup>
                <SidebarGroupLabel>Equipo</SidebarGroupLabel>
                <SidebarItem icon={<Users className="h-4 w-4" />} tooltip="Miembros">Miembros</SidebarItem>
              </SidebarGroup>
            </SidebarContent>
            <SidebarFooter>
              <SidebarItem icon={<Settings className="h-4 w-4" />} tooltip="Ajustes">Ajustes</SidebarItem>
            </SidebarFooter>
          </Sidebar>
          <SidebarInset className="p-6">
            <SidebarToggle />
            <h2 className="mt-4 text-2xl font-black">Panel principal</h2>
            <p className="mt-2 text-sm text-muted-foreground">Pulsa el botón para colapsar la barra lateral.</p>
          </SidebarInset>
        </SidebarProvider>
      </div>
    </TooltipProvider>
  )
}
