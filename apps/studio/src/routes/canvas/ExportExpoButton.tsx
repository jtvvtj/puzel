/**
 * Botón "Exportar Expo": arma un proyecto Expo (React Native) con los componentes móviles del canvas
 * y lo descarga en ZIP. Los bloques solo-web se omiten (quedan comentados en App.tsx).
 */
import { useState } from 'react'
import { Smartphone } from '@/components/icons'
import { exportExpoProject, zipFiles, type ExpoExportResult, type PuckData } from '@puzel/exporter'
import { loadSource, manifest } from '@/lib/registry-full'
import { Button, Dialog, toast } from '@/components/ui'
import { useExcludeRestricted } from '@/lib/canvas/export'
import { ExcludeRestrictedToggle } from './ExportDialog'
import { useT } from '@/lib/idioma'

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
  const t = useT()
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
      toast(t('pantalla-lienzo.expo.no_pudo', { error: (e as Error).message }))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => void prepare()} disabled={busy} title={t('pantalla-lienzo.expo.titulo_boton')}>
        <Smartphone size={14} /> {busy ? t('pantalla-lienzo.comun.preparando') : t('pantalla-lienzo.comun.exportar_expo')}
      </Button>
      <Dialog
        open={result !== null}
        onClose={() => setResult(null)}
        title={t('pantalla-lienzo.expo.titulo_dialogo')}
        description={t('pantalla-lienzo.expo.descripcion')}
        className="max-w-2xl"
        footer={
          result && (
            <>
              <Button variant="ghost" onClick={() => setResult(null)}>
                {t('pantalla-lienzo.comun.cerrar')}
              </Button>
              <Button
                variant="primary"
                disabled={busy}
                onClick={() =>
                  void zipFiles(result.files, result.name).then((bytes) => {
                    download(bytes, `${result.name}-expo.zip`)
                    toast(t('pantalla-lienzo.expo.zip_descargado'))
                  })
                }
              >
                <Smartphone size={14} /> {t('pantalla-lienzo.expo.descargar', { nombre: result.name })}
              </Button>
            </>
          )
        }
      >
        {result && (
          <div className="space-y-3 text-sm">
            <p>
              {t('pantalla-lienzo.expo.resumen', {
                archivos: Object.keys(result.files).length,
                componentes: result.items.length,
                librerias: result.libraries.length,
                dependencias: Object.keys(result.dependencies).length,
              })}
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
                {t('pantalla-lienzo.expo.excluidos', { n: result.excluded.length, ids: result.excluded.map((r) => r.id).join(', ') })}
              </p>
            )}
            <pre className="overflow-x-auto rounded-md bg-neutral-950 p-3 font-mono text-xs text-neutral-100">{result.commands.map((c) => c.command).join('\n')}</pre>
            {result.items.length === 0 && (
              <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-amber-700 dark:text-amber-300">
                {t('pantalla-lienzo.expo.sin_nativo')}
              </p>
            )}
            {result.omitted.some((o) => o.reason !== 'restricted') && (
              <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-amber-700 dark:text-amber-300">
                {t('pantalla-lienzo.expo.omitidos', { n: result.omitted.filter((o) => o.reason !== 'restricted').length })}
              </p>
            )}
            {result.restricted.length > 0 && (
              <p className="rounded-md border border-red-500/40 bg-red-500/10 p-2 text-red-700 dark:text-red-300">
                {t('pantalla-lienzo.expo.incluye_privados', { n: result.restricted.length })}
              </p>
            )}
            {result.warnings.length > 0 && (
              <details className="text-xs text-neutral-500">
                <summary className="cursor-pointer">{t('pantalla-lienzo.comun.avisos', { n: result.warnings.length })}</summary>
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
