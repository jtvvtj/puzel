import { SidebarInset, SidebarProvider, SidebarTrigger } from "@reg/shadcn/sidebar/sidebar";
import { AppSidebar } from "@reg/8bitcn/sidebar/sidebar";

export default function SidebarDemo() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-12 items-center gap-2 px-4">
          <SidebarTrigger />
          <span className="retro text-xs">Panel del jugador</span>
        </header>
        <div className="p-4 text-sm text-muted-foreground">Selecciona una sección en la barra lateral.</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
