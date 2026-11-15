import { BarChart3, FolderKanban, Home, Inbox, Settings, Users } from "lucide-react";
import { useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@reg/cnippet/sidebar/sidebar";

const principal = [
  { label: "Inicio", icon: Home },
  { label: "Bandeja", icon: Inbox, badge: "12" },
  { label: "Proyectos", icon: FolderKanban },
  { label: "Reportes", icon: BarChart3 },
];

export default function SidebarDemo() {
  const [activo, setActivo] = useState("Inicio");
  return (
    <div className="h-[300px] w-full max-w-2xl overflow-hidden rounded-xl border">
      <SidebarProvider className="h-full min-h-0">
        <Sidebar collapsible="none" className="border-e">
          <SidebarHeader>
            <span className="px-2 py-1 font-semibold">Acme Studio</span>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Principal</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {principal.map((item) => (
                    <SidebarMenuItem key={item.label}>
                      <SidebarMenuButton isActive={activo === item.label} onClick={() => setActivo(item.label)}>
                        <item.icon />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                      {item.badge ? <SidebarMenuBadge>{item.badge}</SidebarMenuBadge> : null}
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={() => setActivo("Equipo")} isActive={activo === "Equipo"}>
                  <Users />
                  <span>Equipo</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={() => setActivo("Ajustes")} isActive={activo === "Ajustes"}>
                  <Settings />
                  <span>Ajustes</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset className="p-6">
          <h2 className="font-semibold text-lg">{activo}</h2>
          <p className="mt-1 text-muted-foreground text-sm">Contenido de la sección «{activo}».</p>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
