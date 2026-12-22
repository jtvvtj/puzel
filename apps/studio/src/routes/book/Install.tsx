/**
 * Pasos de instalación del detalle de un componente:
 *  1. CLI de shadcn cuando la fuente publica un registry-item (o es shadcn/ui oficial).
 *  2. Dependencias npm con el gestor elegido (pnpm/npm/yarn/bun, recordado por navegador).
 *  3. Componentes del registry de los que depende (enlaces a su ficha).
 *  4. Archivos a copiar + utilidad `cn` + CSS de Tailwind/aislado si lo trae.
 */
import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { FileCode2, Package, Puzzle, Terminal, Wand2 } from '@/components/icons'
import type { ManifestEntry } from '@puzel/registry/schema'
import { indexById as itemsById } from '@/lib/registry-index'
import { cn } from '@/lib/cn'
import { CopyButton } from '@/components/CodeView'
import { installCommand, libTitle, PMS, readPref, shadcnCommand, writePref, type PackageManager } from '@/components/book/catalog'
import { useT } from '@/lib/idioma'

const CN_SNIPPET = `import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}`

export function InstallSteps({ item }: { item: ManifestEntry }) {
  const t = useT()
  const [pm, setPmState] = useState<PackageManager>(() => {
    const v = readPref<PackageManager>('puzel-pm', 'pnpm')
    return PMS.includes(v) ? v : 'pnpm'
  })
  const setPm = (v: PackageManager) => (setPmState(v), writePref('puzel-pm', v))

  const usesCn = item.dependencies.includes('clsx') || item.dependencies.includes('tailwind-merge')
  const deps = [...new Set([...item.dependencies, ...(usesCn ? ['clsx', 'tailwind-merge'] : [])])].filter((d) => d !== 'react' && d !== 'react-dom')
  const depCmd = installCommand(pm, deps)
  const cli = shadcnCommand(pm, item)
  const regDeps = item.registryDependencies.map((id) => itemsById.get(id) ?? id)
  const copyFiles = [...item.files, ...(item.css ? [item.css] : []), ...(item.tailwindCss ? [item.tailwindCss] : [])]

  let step = 0
  return (
    <section aria-labelledby="install-title" className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
        <h2 id="install-title" className="flex items-center gap-2 text-sm font-semibold">
          <Terminal className="size-4 text-muted-foreground" /> {t('piezas.instalar.titulo')}
        </h2>
        <div role="radiogroup" aria-label={t('piezas.instalar.gestor_paquetes')} className="ml-auto flex rounded-lg border bg-muted/50 p-0.5">
          {PMS.map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={pm === p}
              onClick={() => setPm(p)}
              className={cn(
                'h-6 rounded-md px-2 font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                pm === p && 'bg-background font-medium text-foreground shadow-xs',
              )}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <ol className="flex flex-col gap-5 p-4">
        {cli && (
          <Step n={++step} icon={<Wand2 />} title={t('piezas.instalar.cli_shadcn')}>
            <p>{t('piezas.instalar.cli_texto')}</p>
            <Command text={cli} />
            <p className="text-xs">{t('piezas.instalar.cli_manual')}</p>
          </Step>
        )}

        <Step n={++step} icon={<Package />} title={t('piezas.instalar.instalar_dependencias')}>
          {depCmd ? (
            <Command text={depCmd} />
          ) : (
            <p>{t('piezas.instalar.sin_deps_antes')}{item.runtime === 'react-native' ? ' Native' : ''}{t('piezas.instalar.sin_deps_fin')}</p>
          )}
          {item.runtime === 'react-native' && <p className="text-xs">{t('piezas.instalar.react_native_nota')}</p>}
        </Step>

        {regDeps.length > 0 && (
          <Step n={++step} icon={<Puzzle />} title={t('piezas.instalar.agregar_dependencias')}>
            <ul className="flex flex-wrap gap-1.5">
              {regDeps.map((d) =>
                typeof d === 'string' ? (
                  <li key={d}>
                    <code className="rounded-md border bg-muted/50 px-2 py-0.5 font-mono text-xs">{d}</code>
                  </li>
                ) : (
                  <li key={d.id}>
                    <Link
                      to="/book/$lib/$name"
                      params={{ lib: d.library, name: d.name }}
                      className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-0.5 text-xs font-medium hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      {d.title} <span className="text-muted-foreground">· {libTitle(d.library)}</span>
                    </Link>
                  </li>
                ),
              )}
            </ul>
          </Step>
        )}

        <Step n={++step} icon={<FileCode2 />} title={t('piezas.instalar.copiar_codigo')}>
          <p>
            {t('piezas.instalar.pega')} {copyFiles.length === 1 ? t('piezas.instalar.el_archivo') : t('piezas.instalar.los_archivos')}{' '}
            {copyFiles.map((f, k) => (
              <span key={f}>
                {k > 0 && (k === copyFiles.length - 1 ? t('piezas.instalar.y') : t('piezas.instalar.coma'))}
                <code className="rounded bg-muted px-1 py-px font-mono text-xs text-foreground">{f}</code>
              </span>
            ))}{' '}
            {t('piezas.instalar.en')} <code className="rounded bg-muted px-1 py-px font-mono text-xs text-foreground">components/</code>{t('piezas.instalar.pestana_codigo_cambia_imports')}{' '}
            <code className="rounded bg-muted px-1 py-px font-mono text-xs text-foreground">@reg/lib/utils</code>{t('piezas.instalar.por_tu_ruta')}
            <code className="rounded bg-muted px-1 py-px font-mono text-xs text-foreground">@/lib/utils</code>.
          </p>
          {item.tailwindCss && (
            <p className="text-xs">
              <code className="font-mono">{item.tailwindCss}</code>{t('piezas.instalar.trae')}<code className="font-mono">@theme</code>/<code className="font-mono">@keyframes</code>{t('piezas.instalar.importa_css')}<code className="font-mono">@import 'tailwindcss'</code>{t('piezas.instalar.despues_de')}
            </p>
          )}
          {item.css && (
            <p className="text-xs">
              <code className="font-mono">{item.css}</code>{t('piezas.instalar.css_propio')}
            </p>
          )}
          {usesCn && (
            <details className="group rounded-lg border bg-background">
              <summary className="cursor-pointer list-none px-3 py-2 text-xs font-medium select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                <span className="mr-1 inline-block transition-transform group-open:rotate-90">›</span> {t('piezas.instalar.utilidad')} <code className="font-mono">cn()</code> (lib/utils.ts)
              </summary>
              <div className="relative border-t">
                <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed">{CN_SNIPPET}</pre>
                <CopyButton text={CN_SNIPPET} className="absolute top-2 right-2" />
              </div>
            </details>
          )}
        </Step>
      </ol>
    </section>
  )
}

function Step({ n, icon, title, children }: { n: number; icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <li className="relative flex gap-3">
      <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full border bg-background text-[11px] font-semibold tabular-nums">
        {n}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="flex items-center gap-1.5 text-[13px] font-semibold [&_svg]:size-3.5 [&_svg]:text-muted-foreground">
          {icon}
          {title}
        </h3>
        <div className="mt-1.5 flex flex-col gap-2 text-[13px] leading-relaxed text-pretty text-muted-foreground">{children}</div>
      </div>
    </li>
  )
}

function Command({ text }: { text: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-lg border bg-muted/40 py-1.5 pr-1.5 pl-3">
      <span aria-hidden className="font-mono text-xs text-muted-foreground select-none">
        $
      </span>
      <code className="min-w-0 flex-1 overflow-x-auto font-mono text-xs whitespace-nowrap text-foreground">{text}</code>
      <CopyButton text={text} className="h-7 shrink-0" />
    </div>
  )
}
