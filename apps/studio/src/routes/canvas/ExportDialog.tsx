/**
 * Diálogo de exportación: proyecto Vite completo (ZIP), "solo código" (ZIP para pegar en un
 * proyecto existente), comandos (instalar dependencias / `npx shadcn add`) y licencias.
 */
import { useState } from 'react'
import { Check, Copy, Download, FileCode2, FolderArchive, Scale, Terminal } from '@/components/icons'
import { codeOnlyFiles, zipFiles, type ExportResult } from '@tgh/exporter'
import { isRestricted } from '@tgh/exporter/registry-node'
import { downloadBlob, downloadZip } from '@/lib/canvas/export'
import { librariesById } from '@/lib/registry-index'
import { Button, Dialog, toast } from '@/components/ui'
import { CodeView } from '@/components/CodeView'
import { cn } from '@/lib/cn'

type Tab = 'vite' | 'code' | 'commands' | 'licenses'

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'vite', label: 'Proyecto Vite', icon: <FolderArchive size={14} /> },
  { id: 'code', label: 'Solo código', icon: <FileCode2 size={14} /> },
  { id: 'commands', label: 'Comandos', icon: <Terminal size={14} /> },
  { id: 'licenses', label: 'Licencias', icon: <Scale size={14} /> },
]

function CopyBlock({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false)
  return (
    <div className="relative">
      <pre className="overflow-x-auto rounded-md bg-neutral-950 p-3 pr-12 font-mono text-xs leading-relaxed whitespace-pre text-neutral-100">{text}</pre>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={`Copiar ${label}`}
        className="absolute top-1.5 right-1.5 text-neutral-300 hover:bg-white/10 hover:text-white"
        onClick={() => {
          void navigator.clipboard
            ?.writeText(text)
            .then(() => {
              setDone(true)
              setTimeout(() => setDone(false), 1500)
            })
            .catch(() => toast('No se pudo copiar'))
        }}
      >
        {done ? <Check /> : <Copy />}
      </Button>
    </div>
  )
}

/** Checkbox compartido por los diálogos de export (Vite y Expo). */
export function ExcludeRestrictedToggle({ checked, disabled, onChange }: { checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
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
        Excluir componentes con licencia restringida
        <span className="block text-muted-foreground">Se reemplazan por un comentario en el código y no se copian, ni suman dependencias ni avisos de licencia.</span>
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
  const [tab, setTab] = useState<Tab>('vite')
  const restricted = result ? result.items.filter((i) => isRestricted(i, librariesById.get(i.library)?.licenseKind)) : []
  const codeFiles = result ? codeOnlyFiles(result) : {}

  const downloadCode = async () => {
    if (!result) return
    const bytes = await zipFiles(codeFiles, `${result.name}-codigo`)
    downloadBlob(new Blob([bytes as BlobPart], { type: 'application/zip' }), `${result.name}-codigo.zip`)
    toast('ZIP de código descargado')
  }

  return (
    <Dialog
      open={result !== null}
      onClose={onClose}
      title="Exportar"
      description="Proyecto Vite + React 19 + TypeScript + Tailwind v4, o solo el código para pegarlo en tu proyecto."
      className="max-w-3xl"
      footer={
        result && (
          <>
            <Button variant="ghost" onClick={onClose}>
              Cerrar
            </Button>
            {tab === 'code' ? (
              <Button variant="primary" disabled={busy} onClick={() => void downloadCode()}>
                <Download size={14} /> Descargar {result.name}-codigo.zip
              </Button>
            ) : (
              <Button variant="primary" disabled={busy} data-testid="export-download-zip" onClick={() => void downloadZip(result).then(() => toast('ZIP descargado'))}>
                <Download size={14} /> Descargar {result.name}.zip
              </Button>
            )}
          </>
        )
      }
    >
      {result && (
        <div className="space-y-3 px-5 pb-3 text-sm">
          <div role="tablist" aria-label="Formato de exportación" className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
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
              Se excluyeron {result.excluded.length} componente(s) con licencia restringida o que dependen de uno: {result.excluded.map((r) => r.id).join(', ')}. Quedan como comentario en{' '}
              <code>src/page.tsx</code>.
            </p>
          )}

          {restricted.length > 0 && (
            <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs">
              Incluye {restricted.length} componente(s) de uso privado (licencia restringida: {restricted.map((r) => r.id).join(', ')}). No publiques ni redistribuyas ese código.
            </p>
          )}

          {tab === 'vite' && (
            <>
              <p>
                {Object.keys(result.files).length} archivos · {result.items.length} componentes de {result.libraries.length} librerías · {Object.keys(result.dependencies).length} dependencias.
              </p>
              <CopyBlock label="comandos" text={`cd ${result.name}\n${result.commands.slice(0, 2).map((c) => c.command).join('\n')}`} />
              <details className="text-xs">
                <summary className="cursor-pointer">Archivos del ZIP</summary>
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
                Solo <code>src/page.tsx</code>, los componentes, <code>lib/</code>, un CSS con el tema y <code>THIRD_PARTY_NOTICES.md</code>. Necesitas Tailwind v4 y el alias <code>@/</code> → <code>src/</code>.
              </p>
              <CopyBlock label="instalación" text={result.installCommand} />
              <CodeView code={result.page} maxHeight={320} />
            </>
          )}

          {tab === 'commands' && (
            <>
              <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Dependencias npm</h3>
              <CopyBlock label="instalación" text={result.installCommand} />
              <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Con el CLI de shadcn</h3>
              {result.shadcnCommands.length ? (
                <>
                  <p className="text-xs text-muted-foreground">Alternativa a copiar el código: trae cada componente desde su registry original (los imports de page.tsx pueden necesitar ajuste).</p>
                  <CopyBlock label="comandos shadcn" text={result.shadcnCommands.join('\n')} />
                </>
              ) : (
                <p className="text-xs text-muted-foreground">Ningún componente de esta vista viene de un registry shadcn (solo primitivas o librerías sin CLI): usa el ZIP.</p>
              )}
            </>
          )}

          {tab === 'licenses' && (
            <>
              <ul className="space-y-1 text-xs">
                {result.libraries.length === 0 && <li>Solo primitivas propias: no hay código de terceros.</li>}
                {result.libraries.map((l) => (
                  <li key={l.library}>
                    <strong>{l.title}</strong> · {l.license} ({l.licenseKind}) · {l.items.length} componente(s)
                  </li>
                ))}
              </ul>
              <pre className="max-h-72 overflow-auto rounded-md border bg-muted/40 p-3 font-mono text-[11px] whitespace-pre-wrap">{result.files['THIRD_PARTY_NOTICES.md']}</pre>
            </>
          )}

          {result.warnings.length > 0 && (
            <details className="text-xs">
              <summary className="cursor-pointer">{result.warnings.length} aviso(s)</summary>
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
