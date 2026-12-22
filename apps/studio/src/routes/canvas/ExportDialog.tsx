/**
 * Diálogo de exportación: proyecto Vite completo (ZIP), "solo código" (ZIP para pegar en un
 * proyecto existente), comandos (instalar dependencias / `npx shadcn add`) y licencias.
 */
import { useState } from 'react'
import { Check, Copy, Download, FileCode2, FolderArchive, Scale, Terminal } from '@/components/icons'
import { codeOnlyFiles, zipFiles, type ExportResult } from '@puzel/exporter'
import { isRestricted } from '@puzel/exporter/registry-node'
import { downloadBlob, downloadZip } from '@/lib/canvas/export'
import { librariesById } from '@/lib/registry-index'
import { Button, Dialog, toast } from '@/components/ui'
import { CodeView } from '@/components/CodeView'
import { cn } from '@/lib/cn'
import { t as tr, useT } from '@/lib/idioma'

type Tab = 'vite' | 'code' | 'commands' | 'licenses'

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'vite', get label() { return tr('pantalla-lienzo.export.tab_vite') }, icon: <FolderArchive size={14} /> },
  { id: 'code', get label() { return tr('pantalla-lienzo.export.tab_code') }, icon: <FileCode2 size={14} /> },
  { id: 'commands', get label() { return tr('pantalla-lienzo.export.tab_comandos') }, icon: <Terminal size={14} /> },
  { id: 'licenses', get label() { return tr('pantalla-lienzo.export.tab_licencias') }, icon: <Scale size={14} /> },
]

function CopyBlock({ text, label }: { text: string; label: string }) {
  const t = useT()
  const [done, setDone] = useState(false)
  return (
    <div className="relative">
      <pre className="overflow-x-auto rounded-md bg-neutral-950 p-3 pr-12 font-mono text-xs leading-relaxed whitespace-pre text-neutral-100">{text}</pre>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={t('pantalla-lienzo.export.copiar', { etiqueta: label })}
        className="absolute top-1.5 right-1.5 text-neutral-300 hover:bg-white/10 hover:text-white"
        onClick={() => {
          void navigator.clipboard
            ?.writeText(text)
            .then(() => {
              setDone(true)
              setTimeout(() => setDone(false), 1500)
            })
            .catch(() => toast(t('pantalla-lienzo.export.copiar_error')))
        }}
      >
        {done ? <Check /> : <Copy />}
      </Button>
    </div>
  )
}

/** Checkbox compartido por los diálogos de export (Vite y Expo). */
export function ExcludeRestrictedToggle({ checked, disabled, onChange }: { checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  const t = useT()
  return (
    <label className="flex cursor-pointer items-start gap-2 text-xs">
      <input
        type="checkbox"
        className="mt-0.5"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        data-testid="export-exclude-restricted"
      />
      <span>
        {t('pantalla-lienzo.export.excluir_restringidos')}
        <span className="block text-muted-foreground">{t('pantalla-lienzo.export.excluir_detalle')}</span>
      </span>
    </label>
  )
}

export function ExportDialog({
  result,
  onClose,
  excludeRestricted = false,
  onExcludeRestrictedChange,
  busy = false,
}: {
  result: ExportResult | null
  onClose: () => void
  excludeRestricted?: boolean
  onExcludeRestrictedChange?: (v: boolean) => void
  busy?: boolean
}) {
  const t = useT()
  const [tab, setTab] = useState<Tab>('vite')
  const restricted = result ? result.items.filter((i) => isRestricted(i, librariesById.get(i.library)?.licenseKind)) : []
  const codeFiles = result ? codeOnlyFiles(result) : {}

  const downloadCode = async () => {
    if (!result) return
    const bytes = await zipFiles(codeFiles, `${result.name}-codigo`)
    downloadBlob(new Blob([bytes as BlobPart], { type: 'application/zip' }), `${result.name}-codigo.zip`)
    toast(t('pantalla-lienzo.export.zip_codigo'))
  }

  return (
    <Dialog
      open={result !== null}
      onClose={onClose}
      title={t('pantalla-lienzo.comun.exportar')}
      description={t('pantalla-lienzo.export.descripcion')}
      className="max-w-3xl"
      footer={
        result && (
          <>
            <Button variant="ghost" onClick={onClose}>
              {t('pantalla-lienzo.comun.cerrar')}
            </Button>
            {tab === 'code' ? (
              <Button variant="primary" disabled={busy} onClick={() => void downloadCode()}>
                <Download size={14} /> {t('pantalla-lienzo.export.descargar_codigo', { nombre: result.name })}
              </Button>
            ) : (
              <Button variant="primary" disabled={busy} data-testid="export-download-zip" onClick={() => void downloadZip(result).then(() => toast(t('pantalla-lienzo.export.zip_descargado')))}>
                <Download size={14} /> {t('pantalla-lienzo.export.descargar_zip', { nombre: result.name })}
              </Button>
            )}
          </>
        )
      }
    >
      {result && (
        <div className="space-y-3 px-5 pb-3 text-sm">
          <div role="tablist" aria-label={t('pantalla-lienzo.export.formato_aria')} className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn('inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium', tab === t.id ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground')}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </div>

          {onExcludeRestrictedChange && <ExcludeRestrictedToggle checked={excludeRestricted} disabled={busy} onChange={onExcludeRestrictedChange} />}

          {result.excluded.length > 0 && (
            <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs" data-testid="export-excluded">
              {t('pantalla-lienzo.export.excluidos', { n: result.excluded.length, ids: result.excluded.map((r) => r.id).join(', ') })}{' '}
              <code>src/page.tsx</code>.
            </p>
          )}

          {restricted.length > 0 && (
            <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs">
              {t('pantalla-lienzo.export.incluye_privados', { n: restricted.length, ids: restricted.map((r) => r.id).join(', ') })}
            </p>
          )}

          {tab === 'vite' && (
            <>
              <p>
                {t('pantalla-lienzo.export.resumen', {
                  archivos: Object.keys(result.files).length,
                  componentes: result.items.length,
                  librerias: result.libraries.length,
                  dependencias: Object.keys(result.dependencies).length,
                })}
              </p>
              <CopyBlock label={t('pantalla-lienzo.export.etiqueta_comandos')} text={`cd ${result.name}\n${result.commands.slice(0, 2).map((c) => c.command).join('\n')}`} />
              <details className="text-xs">
                <summary className="cursor-pointer">{t('pantalla-lienzo.export.archivos_zip')}</summary>
                <ul className="mt-1 max-h-48 overflow-y-auto font-mono">
                  {Object.keys(result.files).map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </details>
            </>
          )}

          {tab === 'code' && (
            <>
              <p>
                {t('pantalla-lienzo.export.codigo_solo')} <code>src/page.tsx</code>
                {t('pantalla-lienzo.export.codigo_componentes')} <code>lib/</code>
                {t('pantalla-lienzo.export.codigo_css')} <code>THIRD_PARTY_NOTICES.md</code>
                {t('pantalla-lienzo.export.codigo_alias')} <code>@/</code> → <code>src/</code>.
              </p>
              <CopyBlock label={t('pantalla-lienzo.export.etiqueta_instalacion')} text={result.installCommand} />
              <CodeView code={result.page} maxHeight={320} />
            </>
          )}

          {tab === 'commands' && (
            <>
              <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('pantalla-lienzo.export.dependencias_npm')}</h3>
              <CopyBlock label={t('pantalla-lienzo.export.etiqueta_instalacion')} text={result.installCommand} />
              <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('pantalla-lienzo.export.cli_shadcn')}</h3>
              {result.shadcnCommands.length ? (
                <>
                  <p className="text-xs text-muted-foreground">{t('pantalla-lienzo.export.alternativa_shadcn')}</p>
                  <CopyBlock label={t('pantalla-lienzo.export.etiqueta_comandos_shadcn')} text={result.shadcnCommands.join('\n')} />
                </>
              ) : (
                <p className="text-xs text-muted-foreground">{t('pantalla-lienzo.export.sin_shadcn')}</p>
              )}
            </>
          )}

          {tab === 'licenses' && (
            <>
              <ul className="space-y-1 text-xs">
                {result.libraries.length === 0 && <li>{t('pantalla-lienzo.export.solo_primitivas')}</li>}
                {result.libraries.map((l) => (
                  <li key={l.library}>
                    <strong>{l.title}</strong> · {l.license} ({l.licenseKind}) · {l.items.length} {t('pantalla-lienzo.comun.componente_cuenta')}
                  </li>
                ))}
              </ul>
              <pre className="max-h-72 overflow-auto rounded-md border bg-muted/40 p-3 font-mono text-[11px] whitespace-pre-wrap">{result.files['THIRD_PARTY_NOTICES.md']}</pre>
            </>
          )}

          {result.warnings.length > 0 && (
            <details className="text-xs">
              <summary className="cursor-pointer">{t('pantalla-lienzo.comun.avisos', { n: result.warnings.length })}</summary>
              <ul className="mt-1 list-disc pl-5">
                {result.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </Dialog>
  )
}
