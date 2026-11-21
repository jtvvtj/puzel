/**
 * Botón "Exportar Expo": arma un proyecto Expo (React Native) con los componentes móviles del canvas
 * y lo descarga en ZIP. Los bloques solo-web se omiten (quedan comentados en App.tsx).
 */
import { useState } from 'react'
import { Smartphone } from '@/components/icons'
import { exportExpoProject, zipFiles, type ExpoExportResult, type PuckData } from '@tgh/exporter'
import { loadSource, manifest } from '@/lib/registry-full'
import { Button, Dialog, toast } from '@/components/ui'
import { useExcludeRestricted } from '@/lib/canvas/export'
import { ExcludeRestrictedToggle } from './ExportDialog'

const REG = '../../../../../packages/registry/'
const libSources = import.meta.glob<string>('../../../../../packages/registry/lib/*', { query: '?raw', import: 'default' })
const licenses = import.meta.glob<string>('../../../../../packages/registry/items/*/LICENSE', { query: '?raw', import: 'default' })

type ManifestArg = Parameters<typeof exportExpoProject>[0]['manifest']

function download(bytes: Uint8Array, filename: string) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/zip' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function ExportExpoButton({ getData, projectName = 'mi-app' }: { getData: () => unknown; projectName?: string }) {
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<ExpoExportResult | null>(null)
  const [excludeRestricted, setExcludeRestricted] = useExcludeRestricted()

  const prepare = async (exclude = excludeRestricted) => {
    setBusy(true)
    try {
      setResult(
        await exportExpoProject({
          data: getData() as PuckData,
          manifest: manifest as unknown as ManifestArg,
          loadSource,
          loadLibSource: async (path) => (await libSources[`${REG}lib/${path}`]?.()) ?? null,
          loadLicense: async (library) => (await licenses[`${REG}items/${library}/LICENSE`]?.()) ?? null,
          projectName,
          excludeRestricted: exclude,
        }),
      )
    } catch (e) {
      toast(`No se pudo exportar a Expo: ${(e as Error).message}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => void prepare()} disabled={busy} title="Exportar los componentes móviles como proyecto Expo">
        <Smartphone size={14} /> {busy ? 'Preparando…' : 'Exportar Expo'}
      </Button>
      <Dialog
        open={result !== null}
        onClose={() => setResult(null)}
        title="Exportar app Expo"
        description="Proyecto Expo (React Native) con los componentes móviles del canvas."
        className="max-w-2xl"
        footer={
          result && (
            <>
              <Button variant="ghost" onClick={() => setResult(null)}>
                Cerrar
              </Button>
              <Button
                variant="primary"
                disabled={busy}
                onClick={() =>
                  void zipFiles(result.files, result.name).then((bytes) => {
                    download(bytes, `${result.name}-expo.zip`)
                    toast('ZIP de Expo descargado')
                  })
                }
              >
                <Smartphone size={14} /> Descargar {result.name}-expo.zip
              </Button>
            </>
          )
        }
      >
        {result && (
          <div className="space-y-3 text-sm">
            <p>
              {Object.keys(result.files).length} archivos · {result.items.length} componentes móviles de {result.libraries.length} librerías ·{' '}
              {Object.keys(result.dependencies).length} dependencias.
            </p>
            <ExcludeRestrictedToggle
              checked={excludeRestricted}
              disabled={busy}
              onChange={(v) => {
                setExcludeRestricted(v)
                void prepare(v)
              }}
            />
            {result.excluded.length > 0 && (
              <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-amber-700 dark:text-amber-300">
                Se excluyeron {result.excluded.length} componente(s) con licencia restringida: {result.excluded.map((r) => r.id).join(', ')} (quedan comentados en App.tsx).
              </p>
            )}
            <pre className="overflow-x-auto rounded-md bg-neutral-950 p-3 font-mono text-xs text-neutral-100">{result.commands.map((c) => c.command).join('\n')}</pre>
            {result.items.length === 0 && (
              <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-amber-700 dark:text-amber-300">
                El canvas no tiene componentes React Native: la app solo tendrá las primitivas (títulos, textos, botones, imágenes). Agrega componentes con plataforma móvil desde el libro.
              </p>
            )}
            {result.omitted.some((o) => o.reason !== 'restricted') && (
              <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-amber-700 dark:text-amber-300">
                Se omitieron {result.omitted.filter((o) => o.reason !== 'restricted').length} bloque(s) solo web (quedan comentados en App.tsx).
              </p>
            )}
            {result.restricted.length > 0 && (
              <p className="rounded-md border border-red-500/40 bg-red-500/10 p-2 text-red-700 dark:text-red-300">
                Incluye {result.restricted.length} componente(s) de uso privado (licencia restringida): no publiques esta app ni redistribuyas ese código.
              </p>
            )}
            {result.warnings.length > 0 && (
              <details className="text-xs text-neutral-500">
                <summary className="cursor-pointer">{result.warnings.length} aviso(s)</summary>
                <ul className="mt-2 list-disc space-y-1 pl-4">
                  {result.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        )}
      </Dialog>
    </>
  )
}
