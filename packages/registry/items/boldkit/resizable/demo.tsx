import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@reg/boldkit/resizable/resizable'

export default function Demo() {
  return (
    <ResizablePanelGroup orientation="horizontal" className="h-[260px] w-[480px] max-w-full border-3 border-foreground shadow-[6px_6px_0px_hsl(var(--shadow-color))]">
      <ResizablePanel defaultSize="35%">
        <div className="flex h-full items-center justify-center bg-secondary p-4 font-black uppercase">Carpetas</div>
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel defaultSize="65%">
        <ResizablePanelGroup orientation="vertical">
          <ResizablePanel defaultSize="60%">
            <div className="flex h-full items-center justify-center p-4 font-black uppercase">Editor</div>
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize="40%">
            <div className="flex h-full items-center justify-center bg-accent p-4 font-black uppercase">Terminal</div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </ResizablePanel>
    </ResizablePanelGroup>
  )
}
