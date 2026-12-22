/**
 * El logo oficial de un servicio, tal cual lo entrega su dueño. Solo están los que se pueden usar (data/infra/logos/logos.yml
 * dice de dónde salió cada uno y su regla); los demás llevan su nombre con un ícono neutro.
 */
import { Globe } from '@/components/icons'

const URLS = import.meta.glob('../../../../data/infra/logos/*.{svg,png}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
/** archivo → { claro, oscuro }: «render.svg» sirve para los dos; «render-oscuro.svg» es la versión para fondo oscuro. */
const LOGOS = new Map<string, { claro?: string; oscuro?: string }>()
for (const [ruta, url] of Object.entries(URLS)) {
  const [, id, o] = /\/([a-z0-9-]+?)(-oscuro)?\.(?:svg|png)$/.exec(ruta) ?? []
  if (id) LOGOS.set(id, { ...LOGOS.get(id), [o ? 'oscuro' : 'claro']: url })
}
const sinTilde = (x: string) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
export const logoDe = (nombre: string) => {
  const n = sinTilde(nombre)
  for (const [id, l] of LOGOS) if (n === id.replace(/-/g, ' ') || n.startsWith(`${id.replace(/-/g, ' ')} `) || n === id) return l
  return null
}
export function LogoDe({ nombre }: { nombre: string }) {
  const l = logoDe(nombre)
  return (
    <span className="grid h-8 min-w-8 shrink-0 place-items-center" aria-hidden>
      {l?.claro ? (
        <>
          <img src={l.claro} alt="" className={l.oscuro ? 'max-h-6 max-w-12 dark:hidden' : 'max-h-6 max-w-12'} />
          {l.oscuro && <img src={l.oscuro} alt="" className="max-h-6 max-w-12 not-dark:hidden" />}
        </>
      ) : (
        <span className="grid size-8 place-items-center rounded-lg bg-[var(--boton-gris)] text-muted-foreground"><Globe className="size-4" /></span>
      )}
    </span>
  )
}
