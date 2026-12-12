/**
 * Acciones de la cabecera del canvas, compartidas por los dos modos (libre y estructura): proyectos, archivo,
 * plantillas, código y exportación, ayuda y el cambio de modo. Leen el estado por contexto (componentes estables).
 */
import { createContext, useContext, type ReactNode } from 'react'
import type { Data } from '@puckeditor/core'
import { ChevronDown, Code2, Download, FileJson, FilePlus2, FolderOpen, LayoutDashboard, LayoutTemplate, LogIn, Smartphone, Trash2, Upload } from '@/components/icons'
import { slugify } from '@tgh/exporter'
import { Button, MenuItem, Popover } from '@/components/ui'
import { CanvasHelpButton } from './CanvasHelpButton'
import { ExportExpoButton } from './ExportExpoButton'
import { TEMPLATES, type PageTemplate } from './templates'

export type CanvasMode = 'free' | 'structure'

export type Actions = {
  projectName: string
  busy: boolean
  mode: CanvasMode
  /** hay un diseño libre guardado al que se puede volver */
  hasFree: boolean
  getData: () => Data
  openProjects: () => void
  newBlank: () => void
  fromTemplate: (t: PageTemplate) => void
  importJson: () => void
  exportJson: () => void
  showCode: () => void
  prepareExport: () => void
  onViewport: (width: number | '100%') => void
  switchMode: (to: CanvasMode) => void
}
export const ActionsContext = createContext<Actions | null>(null)
export const useActions = () => useContext(ActionsContext)

const TEMPLATE_ICONS: Record<PageTemplate['icon'], ReactNode> = {
  'layout-template': <LayoutTemplate />,
  'layout-dashboard': <LayoutDashboard />,
  'log-in': <LogIn />,
  smartphone: <Smartphone />,
}

/** Menús y botones comunes. `onClear` vacía el canvas del modo actual. */
export function HeaderMenus({ onClear }: { onClear: () => void }) {
  const a = useActions()
  if (!a) return null
  return (
    <>
      <CanvasHelpButton />
      <Button size="sm" variant="ghost" onClick={a.openProjects} title="Proyectos guardados" className="max-w-48">
        <FolderOpen size={14} /> <span className="truncate">{a.projectName}</span>
      </Button>
      <Popover
        label="Archivo"
        trigger={({ toggle, props }) => (
          <Button size="sm" variant="ghost" onClick={toggle} data-tour="file" {...props}>
            Archivo <ChevronDown size={12} />
          </Button>
        )}
      >
        {(close) => (
          <>
            <MenuItem icon={<FolderOpen />} onClick={() => (close(), a.openProjects())}>
              Proyectos…
            </MenuItem>
            <MenuItem icon={<FilePlus2 />} onClick={() => (close(), a.newBlank())}>
              Nuevo en blanco
            </MenuItem>
            <MenuItem icon={<Upload />} onClick={() => (close(), a.importJson())}>
              Importar JSON…
            </MenuItem>
            <MenuItem icon={<FileJson />} onClick={() => (close(), a.exportJson())}>
              Descargar JSON
            </MenuItem>
            <MenuItem icon={<Trash2 />} danger onClick={() => (close(), onClear())}>
              Vaciar canvas
            </MenuItem>
          </>
        )}
      </Popover>
      <Popover
        label="Plantillas"
        className="w-80"
        trigger={({ toggle, props }) => (
          <Button size="sm" variant="ghost" onClick={toggle} data-tour="templates" {...props}>
            <LayoutTemplate size={14} /> Plantillas <ChevronDown size={12} />
          </Button>
        )}
      >
        {(close) => (
          <>
            <p className="px-2.5 pt-1.5 pb-1 text-[11px] text-muted-foreground">Se abre como proyecto nuevo (no pisa el actual).</p>
            {TEMPLATES.map((t) => (
              <MenuItem key={t.id} icon={TEMPLATE_ICONS[t.icon]} hint={t.viewport === 'phone' ? 'móvil' : undefined} onClick={() => (close(), a.fromTemplate(t))}>
                <span className="flex flex-col items-start text-left">
                  <span>{t.name}</span>
                  <span className="text-[11px] font-normal text-muted-foreground">{t.description}</span>
                </span>
              </MenuItem>
            ))}
          </>
        )}
      </Popover>
      <div data-tour="export" className="flex items-center gap-1.5">
        <Button size="sm" variant="outline" onClick={a.showCode}>
          <Code2 size={14} /> Código
        </Button>
        <ExportExpoButton getData={a.getData} projectName={slugify(a.projectName)} />
        <Button size="sm" variant="primary" onClick={a.prepareExport} disabled={a.busy} data-testid="canvas-export">
          <Download size={14} /> {a.busy ? 'Preparando…' : 'Exportar'}
        </Button>
      </div>
    </>
  )
}
