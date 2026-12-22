/**
 * «Más librerías para descargar»: invitación a bajar las librerías que Puzel no puede redistribuir (React Bits,
 * Animate UI, Aceternity…). El repo trae solo sus fichas; el código se descarga en la máquina del usuario desde la
 * fuente oficial del autor (endpoint local del servidor de desarrollo, ver lib-fetch-plugin.ts).
 *
 * - `banner`: franja compacta en el libro, solo si falta alguna por descargar.
 * - `full`: sección completa (Recursos), con el estado de cada una.
 */
import { useEffect, useState } from 'react'
import { ArrowUpRight, Check, Download, Loader2, Sparkles } from '@/components/icons'
import { Button, Dialog } from '@/components/ui'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import type { DownloadableLib, FetchJob } from '../../../lib-fetch-plugin'

async function loadLibs(): Promise<DownloadableLib[] | null> {
  try {
    const r = await fetch('/__puzel/libs')
    return r.ok ? ((await r.json()) as DownloadableLib[]) : null
  } catch {
    return null
  }
}

/**
 * Estado del trabajo de descarga en el servidor. Se consulta cada segundo mientras corre: la página puede recargarse
 * a mitad (Vite recarga al regenerarse el manifest) y el progreso sigue a la vista.
 */
function useFetchJob(onFinish: () => void) {
  const [job, setJob] = useState<FetchJob | null>(null)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let stop = false
    let timer = 0
    const poll = async () => {
      try {
        const r = await fetch('/__puzel/libs/job')
        const j = r.ok ? ((await r.json()) as FetchJob | null) : null
        if (stop) return
        setJob((prev) => {
          if (prev?.running && j && !j.running) onFinish()
          return j
        })
        if (j?.running) timer = window.setTimeout(poll, 1000)
      } catch {
        /* sin servidor local */
      }
    }
    void poll()
    return () => {
      stop = true
      clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick])
  return { job, refresh: () => setTick((t) => t + 1) }
}

export function useDownloadableLibs() {
  const [libs, setLibs] = useState<DownloadableLib[] | null>(null)
  const [local, setLocal] = useState(true)
  const reload = () => loadLibs().then((l) => (l ? setLibs(l) : (setLocal(false), setLibs([]))))
  useEffect(() => void reload(), [])
  return { libs, local, reload }
}

/** Vista previa en vivo del sitio del autor (se sirve desde su web; si no carga, queda el degradado). */
function LivePreview({ lib, tall }: { lib: DownloadableLib; tall?: boolean }) {
  const t = useT()
  const [inView, setInView] = useState(false)
  return (
    <div
      ref={(el) => {
        if (!el || inView) return
        const io = new IntersectionObserver(([e]) => e?.isIntersecting && (setInView(true), io.disconnect()), { rootMargin: '200px' })
        io.observe(el)
      }}
      className={cn('relative overflow-hidden rounded-xl border bg-gradient-to-br from-violet-500/15 via-fuchsia-500/10 to-sky-500/15', tall ? 'h-72' : 'h-40')}
    >
      {inView && (
        <iframe
          src={lib.showcase}
          title={t('pantalla-shell.librerias.vista_previa', { titulo: lib.title })}
          loading="lazy"
          sandbox="allow-scripts allow-same-origin"
          referrerPolicy="no-referrer"
          tabIndex={-1}
          className="pointer-events-none absolute top-0 left-0 origin-top-left border-0"
          style={{ width: '250%', height: '250%', transform: 'scale(0.4)' }}
        />
      )}
      <span className="absolute right-2 bottom-2 rounded-full bg-background/85 px-2 py-0.5 text-[11px] font-medium text-muted-foreground shadow-sm backdrop-blur">{t('pantalla-shell.librerias.en_vivo_desde', { host: new URL(lib.showcase).host })}</span>
    </div>
  )
}

function LibraryCard({ lib, local, job, onStart }: { lib: DownloadableLib; local: boolean; job: FetchJob | null; onStart: () => void }) {
  const t = useT()
  const [error, setError] = useState<string | null>(null)
  const mine = job?.lib === lib.library ? job : null
  const running = !!mine?.running
  const downloaded = lib.missing === 0
  const events = mine?.events ?? []
  const last = events.at(-1)
  const counts = [...events].reverse().find((e) => e.total !== undefined)
  const end = mine && !mine.running ? events.find((e) => e.phase === 'end') : undefined

  async function download() {
    setError(null)
    const r = await fetch(`/__puzel/libs/${lib.library}/fetch?thumbs=1`, { method: 'POST', headers: { 'x-puzel-action': 'fetch-lib' } }).catch(() => null)
    if (!r || !r.ok) return setError(r?.status === 409 ? t('pantalla-shell.librerias.error_ya_descargando') : t('pantalla-shell.librerias.error_no_iniciar'))
    onStart()
  }

  return (
    <article className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-xs" data-lib-card={lib.library}>
      <LivePreview lib={lib} />
      <div>
        <div className="flex items-center gap-2">
          <h3 className="text-base font-semibold tracking-tight">{lib.title}</h3>
          {downloaded && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
              <Check className="size-3" /> {t('pantalla-shell.librerias.badge_descargada')}
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{lib.tagline}</p>
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={t('pantalla-shell.librerias.que_trae')}>
          {lib.highlights.map((h) => (
            <li key={h} className="rounded-full border px-2 py-0.5 text-[11px]">
              {h}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted-foreground">
          {t('pantalla-shell.librerias.licencia_piezas', { total: lib.total, licencia: lib.license })}
        </p>
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-2">
        {local && (!downloaded || running) && (
          <Button variant="primary" onClick={download} disabled={running || !!job?.running}>
            {running ? <Loader2 className="animate-spin" /> : <Download />}
            {running ? t('pantalla-shell.librerias.descargando') : t('pantalla-shell.librerias.descargar', { faltan: lib.missing })}
          </Button>
        )}
        {!local && !downloaded && <code className="rounded-md bg-muted px-2 py-1 text-xs">pnpm registry:fetch {lib.library}</code>}
        <a href={lib.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-enlace hover:underline">
          {t('pantalla-shell.librerias.sitio_autor')} <ArrowUpRight className="size-3" />
        </a>
      </div>
      {(mine || error) && (
        <div role="status" aria-live="polite" className="rounded-lg bg-muted/60 p-2 text-xs">
          {running && counts?.total ? (
            <div className="mb-1.5 h-1.5 overflow-hidden rounded-full bg-border">
              <div className="h-full bg-primary transition-[width]" style={{ width: last?.phase === 'thumbs' ? '100%' : `${Math.round(((counts.fetched ?? 0) / counts.total) * 100) || 8}%` }} />
            </div>
          ) : null}
          <p className={cn('truncate', (error || mine?.ok === false) && 'text-destructive')}>
            {error ?? (end ? (mine?.ok ? t('pantalla-shell.librerias.listo', { nuevas: end.fetched ?? 0 }) : end.message) : last?.message)}
          </p>
        </div>
      )}
    </article>
  )
}

export function MoreLibraries({ variant }: { variant: 'banner' | 'full' }) {
  const t = useT()
  const { libs, local, reload } = useDownloadableLibs()
  const { job, refresh } = useFetchJob(reload)
  const [open, setOpen] = useState(false)
  // si al volver hay una descarga en curso (o recién terminada), se abre para ver el progreso
  useEffect(() => {
    if (job && variant === 'banner') setOpen(true)
  }, [job?.lib, variant]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!libs?.length) return null
  const pending = libs.filter((l) => l.missing > 0)
  const grid = (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {libs.map((l) => (
        <LibraryCard key={l.library} lib={l} local={local} job={job} onStart={refresh} />
      ))}
    </div>
  )
  if (variant === 'full')
    return (
      <section id="descargables" aria-labelledby="descargables-t" className="mb-10">
        <h2 id="descargables-t" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <Sparkles className="size-5 text-enlace" /> {t('pantalla-shell.librerias.titulo_full')}
        </h2>
        <p className="mt-1 mb-4 max-w-2xl text-sm text-muted-foreground">
          {t('pantalla-shell.librerias.explicacion_full')}
        </p>
        {grid}
      </section>
    )
  if (!pending.length && !job) return null
  return (
    <>
      <div className="mx-4 mt-4 flex flex-wrap items-center gap-3 rounded-2xl border bg-gradient-to-r from-violet-500/10 via-fuchsia-500/10 to-sky-500/10 px-4 py-3 md:mx-6" data-testid="more-libraries">
        <Sparkles className="size-5 shrink-0 text-enlace" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{t('pantalla-shell.librerias.banner_titulo')}</p>
          <p className="text-xs text-muted-foreground">
            {pending.length
              ? t('pantalla-shell.librerias.banner_pendientes', { librerias: pending.map((l) => l.title).join(', '), n: pending.reduce((a, l) => a + l.missing, 0) })
              : t('pantalla-shell.librerias.banner_todas')}
          </p>
        </div>
        <Button variant="primary" onClick={() => setOpen(true)}>
          {t('pantalla-shell.librerias.banner_ver')}
        </Button>
      </div>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('pantalla-shell.librerias.banner_titulo')} description={t('pantalla-shell.librerias.dialogo_descripcion')} className="max-w-5xl">
        <div className="max-h-[70vh] overflow-y-auto p-4">{grid}</div>
      </Dialog>
    </>
  )
}
