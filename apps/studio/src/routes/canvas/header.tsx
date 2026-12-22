/**
 * Acciones de la cabecera del canvas, compartidas por los dos modos (libre y estructura): proyectos, archivo,
 * plantillas, código y exportación, ayuda y el cambio de modo. Leen el estado por contexto (componentes estables).
 */
import { createContext, useContext, type ReactNode } from 'react'
import type { Data } from '@puckeditor/core'
import { ChevronDown, Code2, Download, FileJson, FilePlus2, FolderOpen, LayoutDashboard, LayoutTemplate, LogIn, Smartphone, Trash2, Upload } from '@/components/icons'
import { slugify } from '@puzel/exporter'
import { Button, MenuItem, Popover } from '@/components/ui'
import { CanvasHelpButton } from './CanvasHelpButton'
import { ExportExpoButton } from './ExportExpoButton'
import { useT } from '@/lib/idioma'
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
  const tr = useT()
  const a = useActions()
  if (!a) return null
  return (
    <>
      <CanvasHelpButton />
      <Button size="sm" variant="ghost" onClick={a.openProjects} title={tr('pantalla-lienzo.header.proyectos_guardados')} className="max-w-48">
        <FolderOpen size={14} /> <span className="truncate">{a.projectName}</span>
      </Button>
      <Popover
        label={tr('pantalla-lienzo.comun.archivo')}
        trigger={({ toggle, props }) => (
          <Button size="sm" variant="ghost" onClick={toggle} data-tour="file" {...props}>
            {tr('pantalla-lienzo.comun.archivo')} <ChevronDown size={12} />
          </Button>
        )}
      >
        {(close) => (
          <>
            <MenuItem icon={<FolderOpen />} onClick={() => (close(), a.openProjects())}>
              {tr('pantalla-lienzo.header.proyectos_menu')}
            </MenuItem>
            <MenuItem icon={<FilePlus2 />} onClick={() => (close(), a.newBlank())}>
              {tr('pantalla-lienzo.header.nuevo_en_blanco')}
            </MenuItem>
            <MenuItem icon={<Upload />} onClick={() => (close(), a.importJson())}>
              {tr('pantalla-lienzo.header.importar_json')}
            </MenuItem>
            <MenuItem icon={<FileJson />} onClick={() => (close(), a.exportJson())}>
              {tr('pantalla-lienzo.header.descargar_json')}
            </MenuItem>
            <MenuItem icon={<Trash2 />} danger onClick={() => (close(), onClear())}>
              {tr('pantalla-lienzo.comun.vaciar_canvas')}
            </MenuItem>
          </>
        )}
      </Popover>
      <Popover
        label={tr('pantalla-lienzo.header.plantillas')}
        className="w-80"
        trigger={({ toggle, props }) => (
          <Button size="sm" variant="ghost" onClick={toggle} data-tour="templates" {...props}>
            <LayoutTemplate size={14} /> {tr('pantalla-lienzo.header.plantillas')} <ChevronDown size={12} />
          </Button>
        )}
      >
        {(close) => (
          <>
            <p className="px-2.5 pt-1.5 pb-1 text-[11px] text-muted-foreground">{tr('pantalla-lienzo.header.plantillas_nota')}</p>
            {TEMPLATES.map((t) => (
              <MenuItem key={t.id} icon={TEMPLATE_ICONS[t.icon]} hint={t.viewport === 'phone' ? tr('pantalla-lienzo.header.movil') : undefined} onClick={() => (close(), a.fromTemplate(t))}>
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
          <Code2 size={14} /> {tr('pantalla-lienzo.comun.codigo')}
        </Button>
        <ExportExpoButton getData={a.getData} projectName={slugify(a.projectName)} />
        <Button size="sm" variant="primary" onClick={a.prepareExport} disabled={a.busy} data-testid="canvas-export">
          <Download size={14} /> {a.busy ? tr('pantalla-lienzo.comun.preparando') : tr('pantalla-lienzo.comun.exportar')}
        </Button>
      </div>
    </>
  )
}
