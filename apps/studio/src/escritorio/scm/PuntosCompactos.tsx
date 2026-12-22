/**
 * «Puntos de regreso» en el panel de Control de código, como una lista de VS Code (filas de 22 px, igual que el Gráfico):
 * agrupados por sesión (los hechos seguidos), cada uno con quién lo hizo como ícono, lo que dice, «+N −M» y la hora a la
 * derecha; al pasar el mouse, sus acciones («Deshacer solo este cambio», «Volver a este momento»). Al abrir uno se ven sus
 * archivos, y tocar un archivo abre lo que cambió ahí en ese momento.
 */
import { useMemo, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { Codicon } from './Codicon'
import { abrirDiferencias } from './diferencias'
import { etiquetaPunto, fechaLarga, horaCorta, iconoDeQuien, quienDice, sesiones, tituloSesion, type PuntoMotor } from './linea-tiempo'
import './decoraciones-git.css'

const nombreDe = (r: string) => r.split('/').pop() || r
const carpetaDe = (r: string) => (r.includes('/') ? r.slice(0, r.lastIndexOf('/')) : '')

/** «+N −M» con los colores de VS Code (scm.historyItemAdditions/DeletionsForeground = gitDecoration.added/deleted). */
export function Renglones({ mas, menos, className }: { mas: number; menos: number; className?: string }) {
  const t = useT()
  if (!mas && !menos) return null
  return (
    <span className={cn('shrink-0 text-[12px] tabular-nums', className)} title={t('pantalla-linea-tiempo.puntos.renglones', { mas, menos })}>
      {!!mas && <span style={{ color: 'var(--git-added)' }}>+{mas}</span>}
      {!!mas && !!menos && ' '}
      {!!menos && <span style={{ color: 'var(--git-deleted)' }}>−{menos}</span>}
    </span>
  )
}

export function PuntosCompactos({ app, puntos, haciendo, volver, deshacer }: { app: string; puntos: PuntoMotor[]; haciendo: string; volver: (p: PuntoMotor) => void; deshacer: (p: PuntoMotor) => void }) {
  const t = useT()
  const ss = useMemo(() => sesiones(puntos), [puntos])
  const [cerradas, setCerradas] = useState<Set<string>>(() => new Set(ss.slice(3).map((s) => s.clave)))
  const [abierto, setAbierto] = useState<string | null>(null)
  const caja = useRef<HTMLUListElement>(null)
  const ultimo = puntos.at(-1)?.id
  const alternar = (k: string) => setCerradas((c) => {
    const n = new Set(c)
    if (n.has(k)) n.delete(k)
    else n.add(k)
    return n
  })
  // teclado de los árboles de VS Code: flechas para moverse, derecha/izquierda para abrir/cerrar, Enter
  const teclas = (e: React.KeyboardEvent<HTMLElement>, abrir: () => void, cerrar?: () => void, abrirlo?: () => void) => {
    const xs = [...(caja.current?.querySelectorAll<HTMLElement>('[data-fila]') ?? [])]
    const i = xs.indexOf(e.currentTarget)
    const ir = (j: number) => (e.preventDefault(), xs[Math.max(0, Math.min(xs.length - 1, j))]?.focus())
    if (e.key === 'ArrowDown') ir(i + 1)
    else if (e.key === 'ArrowUp') ir(i - 1)
    else if (e.key === 'Home') ir(0)
    else if (e.key === 'End') ir(xs.length - 1)
    else if (e.key === 'ArrowRight' && abrirlo) (e.preventDefault(), abrirlo())
    else if (e.key === 'ArrowLeft' && cerrar) (e.preventDefault(), cerrar())
    else if (e.key === 'Enter' || e.key === ' ') (e.preventDefault(), abrir())
  }
  const fila = 'flex h-[22px] cursor-pointer items-center pr-1 outline-none hover:bg-accent/60 focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ring'
  const accion = (n: string, dice: string, ayuda: string, hacer: () => void) => (
    <button type="button" title={`${dice}: ${ayuda}`} aria-label={dice} disabled={!!haciendo} onClick={(e) => (e.stopPropagation(), hacer())} className="grid size-[22px] cursor-pointer place-items-center rounded-[5px] hover:bg-foreground/10 disabled:opacity-40">
      <Codicon n={n} />
    </button>
  )
  if (!puntos.length) return <p className="px-[22px] py-1 text-[13px] text-muted-foreground">{t('pantalla-linea-tiempo.puntos.vacio')}</p>
  return (
    <ul ref={caja} role="tree" aria-label={t('pantalla-linea-tiempo.puntos.aria')} className="text-[13px]" data-lista="puntos">
      {ss.map((s) => {
        const cerrada = cerradas.has(s.clave)
        return (
          <li key={s.clave} role="treeitem" aria-level={1} aria-expanded={!cerrada}>
            <div data-fila tabIndex={0} title={t('pantalla-linea-tiempo.puntos.sesion_ayuda')} onClick={() => alternar(s.clave)} onKeyDown={(e) => teclas(e, () => alternar(s.clave), () => !cerrada && alternar(s.clave), () => cerrada && alternar(s.clave))} className={cn(fila, 'pl-[4px] font-semibold')}>
              <Codicon n={cerrada ? 'chevron-right' : 'chevron-down'} className="mr-[2px] shrink-0" />
              <span className="min-w-0 flex-1 truncate">{tituloSesion(s)}</span>
              <span className="mr-1 min-w-[18px] shrink-0 rounded-[11px] bg-[#cccccc] px-[6px] text-center text-[11px] leading-[18px] font-normal text-[#333] dark:bg-[#616161] dark:text-white">{s.puntos.length}</span>
            </div>
            {!cerrada && (
              <ul role="group">
                {s.puntos.map((p) => {
                  const quien = quienDice(p.quien ?? '')
                  const esAhora = p.id === puntos[0]?.id
                  const abre = abierto === p.id
                  const conArchivos = p.archivos.length > 0
                  return (
                    <li key={p.id} role="treeitem" aria-level={2} aria-expanded={conArchivos ? abre : undefined} data-punto={p.id}>
                      <div
                        data-fila
                        tabIndex={-1}
                        title={`${fechaLarga(Date.parse(p.cuando))}\n\n${p.texto}${quien ? `\n${quien}` : ''}`}
                        onClick={() => conArchivos && setAbierto(abre ? null : p.id)}
                        onKeyDown={(e) => teclas(e, () => conArchivos && setAbierto(abre ? null : p.id), () => abre && setAbierto(null), () => conArchivos && !abre && setAbierto(p.id))}
                        className={cn(fila, 'group/p pl-[12px]')}
                      >
                        <Codicon n={conArchivos ? (abre ? 'chevron-down' : 'chevron-right') : 'blank'} className="mr-[2px] shrink-0" />
                        <Codicon n={iconoDeQuien(p.quien)} titulo={quien || undefined} className="mr-[6px] shrink-0" />
                        <span className="min-w-0 flex-1 truncate">
                          {etiquetaPunto(p)}
                          {esAhora && <span className="ml-[0.5em] text-[0.9em] opacity-70">{t('pantalla-linea-tiempo.puntos.ahora')}</span>}
                        </span>
                        {!esAhora && (
                          <span className="hidden shrink-0 items-center group-focus-within/p:flex group-hover/p:flex">
                            {p.id !== ultimo && conArchivos && accion('discard', t('pantalla-linea-tiempo.puntos.deshacer'), t('pantalla-linea-tiempo.puntos.deshacer_ayuda'), () => deshacer(p))}
                            {accion('history', t('pantalla-linea-tiempo.puntos.volver'), t('pantalla-linea-tiempo.puntos.volver_ayuda'), () => volver(p))}
                          </span>
                        )}
                        <Renglones mas={p.mas} menos={p.menos} className="ml-2" />
                        <span className="ml-2 shrink-0 text-[12px] tabular-nums opacity-60">{horaCorta(Date.parse(p.cuando))}</span>
                      </div>
                      {abre && (
                        <ul role="group">
                          {p.archivos.map((a) => (
                            <li
                              key={a.ruta}
                              role="treeitem"
                              aria-level={3}
                              data-fila
                              tabIndex={-1}
                              title={t('pantalla-linea-tiempo.puntos.ver_cambio', { ruta: a.ruta })}
                              onClick={() => abrirDiferencias({ app, ruta: a.ruta, lado: 'punto', ref: p.id })}
                              onKeyDown={(e) => teclas(e, () => abrirDiferencias({ app, ruta: a.ruta, lado: 'punto', ref: p.id }))}
                              className={cn(fila, 'pl-[48px]')}
                            >
                              <span className="min-w-0 flex-1 truncate">
                                {nombreDe(a.ruta)}
                                {carpetaDe(a.ruta) && <span className="ml-[0.5em] text-[0.9em] opacity-70">{carpetaDe(a.ruta)}</span>}
                              </span>
                              {!a.binario && <Renglones mas={a.mas} menos={a.menos} className="ml-2" />}
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </li>
        )
      })}
    </ul>
  )
}
