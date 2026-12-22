/**
 * Git en la barra de estado y en la barra de actividad, como VS Code (extensions/git/src/statusbar.ts, scm/activity.ts):
 * - la rama con su ícono y «*» (cambios), «+» (almacenados), «!» (fusión a medias); un clic abre el selector de ramas;
 * - sincronizar: ⟳ con ↓↑ si hay commits por traer o subir (gira mientras sincroniza), o ☁ para publicar;
 * - el ícono de «Control de código fuente» con el número de cambios.
 * Más el aviso de Puzel cuando hay muchos cambios sin subir a GitHub (una vez, con «Ahora no»).
 */
import { useEffect, useState } from 'react'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useMiApp } from '@/components/piezas-ui'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { useAjustes } from '../ajustes'
import * as A from './acciones'
import { Codicon } from './Codicon'
import { Emergentes } from './Emergentes'
import { sincronizando, useGit } from './estado'
import { alCambiarScm, pideEstado } from './evento'
import './vista.css'

/** headLabel de VS Code (repository.ts). */
export function etiquetaRama(e: { rama: string | null; head: { corto: string; hash: string } | null; grupos: { indice: unknown[]; arbol: { interno: boolean }[]; sinSeguir: { interno: boolean }[]; merge: unknown[] }; operacion: string | null }): string {
  const nombre = e.rama ?? (e.head?.corto || e.head?.hash.slice(0, 8) || '')
  const arbol = [...e.grupos.arbol, ...e.grupos.sinSeguir].some((c) => !c.interno)
  return nombre + (arbol ? '*' : '') + (e.grupos.indice.length ? '+' : '') + (e.operacion || e.grupos.merge.length ? '!' : '')
}

export function BarraGit() {
  const t = useT()
  const { app } = useMiApp()
  const id = app?.id ?? null
  const e = useGit((s) => (id ? s.de[id] : undefined))
  const ocupado = useGit((s) => s.ocupado)
  const cargar = useGit((s) => s.cargar)
  const hacer = useGit((s) => s.hacer)
  const quiereAviso = useAjustes((s) => s.avisoGitHub)
  const ruta = useRouterState({ select: (s) => s.location.pathname })
  const ir = useNavigate()
  const [, pulso] = useState(0)
  // cuando la app cambia de momento (p. ej. termina de copiarse y se hace su primer guardado), se vuelve a mirar
  const momento = `${app?.fase ?? ''}|${app?.pausa ?? ''}`
  useEffect(() => {
    if (!id) return
    void cargar(id)
    const r = setInterval(() => document.visibilityState === 'visible' && void cargar(id), 30_000)
    const f = () => void cargar(id)
    addEventListener('focus', f)
    const sin = alCambiarScm((d) => pideEstado(d, id) && void cargar(id))
    return () => (clearInterval(r), removeEventListener('focus', f), sin())
  }, [id, cargar, momento])
  if (!id || !e?.repo) return null
  const verPanel = () => (useGit.getState().ponerVista('cambios'), ruta !== '/' && ruta !== '/archivos' && void ir({ to: '/archivos' }))
  const etiqueta = etiquetaRama(e)
  const sinc = sincronizando(ocupado)
  const cambiando = ocupado === 'rama-cambiar' || ocupado === 'rama-crear'
  const quieto = cambiando || ocupado === 'confirmar' || sinc
  const icono = cambiando ? 'loading' : !e.rama ? (e.head ? 'git-commit' : 'git-branch') : 'git-branch'
  const estadoTexto = cambiando ? t('pantalla-scm.barra.desprotegiendo') : ocupado === 'confirmar' ? t('pantalla-scm.boton.confirmando') : sinc ? t('pantalla-scm.boton.sincronizando') : t('pantalla-scm.barra.desproteger_tt')
  const ttSync = sinc ? t('pantalla-scm.boton.sincronizando') : !e.upstream ? '' : !(e.atras || e.adelante) ? t('pantalla-scm.boton.sincronizar_tt') : e.atras && e.adelante ? t('pantalla-scm.boton.sincronizar_tt_ambos', { atras: e.atras, adelante: e.adelante, remoto: e.upstream.remoto, rama: e.upstream.rama }) : e.atras ? t('pantalla-scm.boton.sincronizar_tt_bajar', { n: e.atras, remoto: e.upstream.remoto, rama: e.upstream.rama }) : t('pantalla-scm.boton.sincronizar_tt_subir', { n: e.adelante, remoto: e.upstream.remoto, rama: e.upstream.rama })

  // el aviso de Puzel: muchos cambios (o hace rato) sin subir a GitHub
  const CLAVE = `puzel-aviso-github:${id}`
  // las claves y los datos (.env…) nunca se suben: no cuentan, o el aviso no se iría nunca
  const guardables = e.conteo - Object.values(e.grupos).flat().filter((c) => c.secreto && !c.interno).length
  const pendientes = e.sinSubir + guardables
  let guardado: { desde?: number; callado?: number } = {}
  try {
    guardado = JSON.parse(localStorage.getItem(CLAVE) ?? '{}')
  } catch {}
  if (pendientes && !guardado.desde) localStorage.setItem(CLAVE, JSON.stringify((guardado = { ...guardado, desde: Date.now() })))
  if (!pendientes && guardado.desde) localStorage.setItem(CLAVE, JSON.stringify((guardado = { callado: 0 })))
  const bastante = pendientes >= 8 || (pendientes > 0 && !!guardado.desde && Date.now() - guardado.desde > 2 * 3600_000)
  const avisar = quiereAviso && bastante && pendientes >= (guardado.callado ?? 0)
  const ahoraNo = () => (localStorage.setItem(CLAVE, JSON.stringify({ ...guardado, callado: pendientes + 15 })), pulso((n) => n + 1))
  const subirlos = async () => {
    if (!e.remotos.length) return (verPanel(), A.useGithub.abrir())
    if (guardables > 0 && !(await hacer(id, 'confirmar', { mensaje: 'Cambios guardados desde Puzel', todo: true }))) return
    await A.sincronizar(id)
  }
  return (
    <>
      <button
        id="puzel-rama"
        type="button"
        className="scm-estado"
        disabled={quieto}
        aria-haspopup="dialog"
        aria-label={`${t('pantalla-scm.barra.nombre')}: ${etiqueta}, ${estadoTexto}`}
        title={`${app?.nombre ?? ''} (Git) - ${etiqueta}, ${estadoTexto}\n${t('pantalla-scm.ayuda.rama')}`}
        onClick={() => void A.desproteger(id)}
      >
        <Codicon n={icono} className={cn(cambiando && 'animate-spin')} />
        <span className="max-w-40 truncate">{etiqueta}</span>
      </button>
      {e.upstream ? (
        <button type="button" className="scm-estado -ml-[3px]" disabled={sinc} aria-label={`${t('pantalla-scm.boton.sincronizar')}: ${e.atras}↓ ${e.adelante}↑`} title={`${ttSync}\n${t('pantalla-scm.ayuda.sincronizar')}`} onClick={() => void A.sincronizar(id)}>
          <Codicon n="sync" className={cn(sinc && 'animate-spin')} />
          {(e.atras > 0 || e.adelante > 0) && <span className="tabular-nums">{e.atras}↓ {e.adelante}↑</span>}
        </button>
      ) : e.rama && e.head ? (
        <button type="button" className="scm-estado -ml-[3px]" disabled={quieto} aria-label={e.remotos.length ? t('pantalla-scm.barra.publicar_rama') : t('pantalla-scm.barra.publicar_en')} title={`${e.remotos.length ? t('pantalla-scm.barra.publicar_rama') : t('pantalla-scm.barra.publicar_en')}\n${t('pantalla-scm.ayuda.publicar')}`} onClick={() => (e.remotos.length ? void A.publicar(id) : (verPanel(), A.useGithub.abrir()))}>
          <Codicon n={sinc ? 'sync' : 'cloud-upload'} className={cn(sinc && 'animate-spin')} />
        </button>
      ) : null}
      {avisar && (
        <span role="status" className="flex items-center gap-2 rounded-full bg-aviso/15 py-0.5 pr-1 pl-3 text-foreground">
          {t('pantalla-archivos.cambios.tienes_cambios', { n: pendientes })}
          <button type="button" onClick={() => void subirlos()} className="cursor-pointer rounded-full bg-primary px-2.5 py-0.5 text-primary-foreground hover:opacity-90">{e.remotos.length ? t('pantalla-archivos.cambios.subirlos') : t('pantalla-archivos.cambios.crear_repositorio')}</button>
          <button type="button" onClick={ahoraNo} className="cursor-pointer rounded-full px-2 py-0.5 text-muted-foreground hover:text-foreground">{t('pantalla-archivos.cambios.ahora_no')}</button>
        </span>
      )}
      <Emergentes />
    </>
  )
}

/** El ícono de «Control de código fuente» en la barra de actividad, con su número (activityBarBadge). */
export function IconoGit({ className }: { className?: string }) {
  const t = useT()
  const { app } = useMiApp()
  const n = useGit((s) => (app ? s.de[app.id]?.conteo ?? 0 : 0))
  const vista = useGit((s) => s.vista)
  const ruta = useRouterState({ select: (s) => s.location.pathname })
  const ir = useNavigate()
  const activo = vista === 'cambios' && (ruta === '/' || ruta === '/archivos')
  const abrir = () => (useGit.getState().ponerVista('cambios'), ruta !== '/' && ruta !== '/archivos' && void ir({ to: '/archivos' }))
  // Ctrl+Mayús+G abre la vista, como VS Code
  useEffect(() => {
    const f = (k: KeyboardEvent) => (k.ctrlKey || k.metaKey) && k.shiftKey && k.key.toLowerCase() === 'g' && (k.preventDefault(), abrir())
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  })
  if (!app) return null
  const nombre = t('pantalla-scm.vista.titulo')
  const etiqueta = n ? `${nombre} (${t('pantalla-scm.vista.pendientes', { n })})` : nombre
  return (
    <button type="button" aria-label={etiqueta} title={`${etiqueta} (Ctrl+Shift+G)`} aria-pressed={activo} onClick={abrir} className={cn('relative grid h-12 cursor-pointer place-items-center border-l-2 pr-0.5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none', activo ? 'border-ring text-enlace' : 'border-transparent text-muted-foreground', className)}>
      <Codicon n="source-control" className="!text-[22px]" />
      {!!n && <span className="absolute top-[22px] right-[7px] min-w-4 rounded-full bg-[var(--scm-boton)] px-1 text-center text-[9px] leading-4 font-semibold text-white tabular-nums">{n > 999 ? `${Math.floor(n / 1000)}K` : n}</span>}
    </button>
  )
}
