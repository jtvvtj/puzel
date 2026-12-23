/**
 * La barra de abajo cuando una app avanza o espera a la persona: en qué paso va y cuánto le falta. Tocarla elige esa app
 * y lleva a «Tu app»; con varias, abre la lista. Y el aviso dentro de Puzel cuando una termina o queda esperando.
 */
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from '@tanstack/react-router'
import { Loader2 } from '@/components/icons'
import { dichoAvance, esperaRevision } from '@/components/EstadoApp'
import { toast } from '@/components/ui'
import { cn } from '@/lib/cn'
import { avisoEquipo, sobraAviso, teNecesita, vivo, type EstadoEquipo } from '@/lib/dos-ia'
import { locale, t as tr, useT } from '@/lib/idioma'
import { andando, useMia, type Resumen } from '@/lib/taller'

const foco = 'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'

function useIrA() {
  const ir = useNavigate()
  return (id: string) => {
    const { apps, elegir } = useMia.getState()
    elegir(id)
    void ir({ to: vivo(apps?.find((a) => a.id === id)?.equipo) ? '/mi/equipo' : '/mi' })
  }
}

/** null: no hay ninguna avanzando ni esperando (la barra muestra lo de siempre). */
export function BarraApps() {
  const t = useT()
  const apps = useMia((s) => s.apps)
  const irA = useIrA()
  const [abierta, setAbierta] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const trabajan = (apps ?? []).filter((a) => andando(a.fase))
  const esperan = (apps ?? []).filter((a) => !andando(a.fase) && (esperaRevision(a) || teNecesita(a.equipo)))
  const todas = [...trabajan, ...esperan]
  useEffect(() => {
    if (!abierta) return
    ref.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus()
    const f = (e: Event) => (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) && setAbierta(false)
    addEventListener('pointerdown', f, true)
    addEventListener('keydown', f, true)
    return () => (removeEventListener('pointerdown', f, true), removeEventListener('keydown', f, true))
  }, [abierta])
  useEffect(() => {
    if (todas.length < 2) setAbierta(false)
  }, [todas.length])
  if (!todas.length) return null
  const icono = (a: Resumen) => (andando(a.fase) ? <Loader2 className="size-3.5 shrink-0 motion-safe:animate-spin" aria-hidden /> : <span className="size-2 shrink-0 rounded-full bg-aviso" aria-hidden />)
  if (todas.length === 1) {
    const a = todas[0]!
    return (
      <button type="button" onClick={() => irA(a.id)} title={t('pantalla-marco.barra.ir_a', { nombre: a.nombre })} className={cn('flex min-w-0 cursor-pointer items-center gap-2 rounded', andando(a.fase) ? 'text-enlace' : 'text-aviso', foco)}>
        {icono(a)}
        <span className="truncate"><strong className="font-semibold">{a.nombre}</strong> · {dichoAvance(a)}</span>
      </button>
    )
  }
  const titulo = [trabajan.length && t('pantalla-marco.barra.app_trabajando', { n: trabajan.length }), esperan.length && t('pantalla-marco.barra.espera_revision', { n: esperan.length })].filter(Boolean).join(' · ')
  return (
    <div ref={ref} className="relative min-w-0">
      <button type="button" aria-haspopup="menu" aria-expanded={abierta} onClick={() => setAbierta((x) => !x)} className={cn('flex min-w-0 cursor-pointer items-center gap-2 rounded text-enlace', foco)}>
        {trabajan.length ? <Loader2 className="size-3.5 shrink-0 motion-safe:animate-spin" aria-hidden /> : <span className="size-2 shrink-0 rounded-full bg-aviso" aria-hidden />}
        <span className="truncate">{titulo}</span>
      </button>
      {abierta && (
        <div role="menu" aria-label={t('pantalla-marco.barra.aria')} className="absolute bottom-8 left-0 z-[70] w-[min(560px,80vw)] rounded-xl bg-popover p-1.5 text-[15px] text-popover-foreground shadow-[0_8px_28px_rgb(0_0_0/0.3)]">
          {todas.map((a) => (
            <button key={a.id} type="button" role="menuitem" onClick={() => (setAbierta(false), irA(a.id))} className={cn('flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-accent', foco)}>
              <span className={andando(a.fase) ? 'text-enlace' : 'text-aviso'}>{icono(a)}</span>
              <span className="min-w-0 flex-1"><span className="block truncate font-medium">{a.nombre}</span><span className="block text-[13px] text-muted-foreground">{dichoAvance(a)}</span></span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** Aviso dentro de Puzel cuando una app deja de trabajar: terminó, espera que la revises o no resultó. */
export function useAvisoTermino() {
  const apps = useMia((s) => s.apps)
  const elegida = useMia((s) => s.id)
  const enDosIa = useLocation({ select: (l) => l.pathname === '/mi/equipo' })
  const irA = useIrA()
  const antes = useRef(new Map<string, boolean>())
  const entreDos = useRef(new Set<string>())
  // los de «Dos IA» que siguen a la vista: qué estado contaban y cómo quitarlos
  const dichos = useRef(new Map<string, { decia: EstadoEquipo | undefined; quitar: () => void }>())
  useEffect(() => {
    const laMira = (id: string) => enDosIa && elegida === id
    for (const [id, x] of dichos.current)
      if (sobraAviso(apps?.find((a) => a.id === id)?.equipo, x.decia, laMira(id))) {
        x.quitar()
        dichos.current.delete(id)
      }
    for (const a of apps ?? []) {
      const ahora = andando(a.fase)
      if (antes.current.get(a.id) && !ahora) {
        const ver = (label: string) => ({ label, onClick: () => irA(a.id) })
        const dice = entreDos.current.has(a.id) ? avisoEquipo(a, Date.now(), tr, locale()) : null
        if (entreDos.current.has(a.id)) {
          if (dice && !laMira(a.id)) dichos.current.set(a.id, { decia: a.equipo?.estado, quitar: toast(dice, ver(tr('pantalla-marco.aviso.ir')), 12_000) })
        }
        else if (esperaRevision(a)) toast(tr('pantalla-marco.aviso.espera', { nombre: a.nombre }), ver(tr('pantalla-marco.aviso.ir')), 12_000)
        else if (a.fase === 'lista' || a.fase === 'con_pendientes') toast(tr('pantalla-marco.aviso.termino', { nombre: a.nombre }), ver(tr('pantalla-marco.aviso.verla')), 12_000)
        else if (a.fase === 'fallo') toast(tr('pantalla-marco.aviso.fallo', { nombre: a.nombre }), ver(tr('pantalla-marco.aviso.ver_que_paso')), 12_000)
      }
      antes.current.set(a.id, ahora)
      if (a.equipo?.andando) entreDos.current.add(a.id)
      else entreDos.current.delete(a.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apps, enDosIa, elegida])
}
