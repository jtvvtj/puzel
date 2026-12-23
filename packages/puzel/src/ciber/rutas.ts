/**
 * Las rutas de ciberseguridad del taller (contrato §4): `GET ciber/reglas`, `ciber/ataque`, `ciber/informe` y
 * `POST ciber/atacar` (rechaza si `mia !== true`), `ciber/parar`, `ciber/repetir`, `ciber/arreglar`.
 * El enjambre corre en segundo plano dentro del proceso del taller: el handle queda en `Taller.vivo` (estilo `trabajos`).
 */
import { randomBytes } from 'node:crypto'
import { join } from 'node:path'
import { t as tr } from '../idioma'
import { Aviso, type Taller } from '../taller'
import { huella } from '../comprobar/codigo'
import { lanzarAtaque, MODELO_DEFECTO, MODELO_VALIDO, type AtaqueVivo } from './enjambre'
import { PERFILES } from './perfiles'
import { mirarPublicado, verificarDominio } from './permiso-dominio'
import { anotarAutorizacion, claveHallazgo, leerAtaque, leerFijas, pedirParar, tokenDominio, ultimoInforme } from './registro'
import { anotarFijas, descartarHallazgo, repetirAtaque } from './repetir'
import { resumenReglas } from './resumen-reglas'
import { correrAtaquesFijos } from '../comprobar/ataques-fijas'
import { escribirJson, ATAQUES } from './registro'
import type { Hallazgo, PlanAtaque, ResumenAtaque } from './tipos'

const numero = (x: unknown, min: number, max: number, defecto: number): number => {
  const n = Math.round(Number(x))
  return Number.isFinite(n) && n >= min && n <= max ? n : defecto
}

/** Las rutas. `datos` ya viene validado como objeto (cuerpo o query). */
export async function rutasCiber(t: Taller, id: string, que: string, datos: Record<string, unknown>): Promise<unknown> {
  const v = t.ver(id)
  const dir = v.carpeta
  switch (que) {
    case 'reglas':
      // comprobar toma más de un minuto: la pantalla muestra lo guardado y vuelve a preguntar. Las carpetas de la persona no se encienden
      return resumenReglas(dir, { aparte: t.esAbierta(id) ? null : (f) => t.mientras(id, f) })
    case 'ataque':
      return { ataque: leerAtaque(dir) }
    case 'informe': {
      const i = ultimoInforme(dir)
      if (!i) return null
      const ultimo = leerAtaque(dir)
      return { hallazgos: i.hallazgos, resistio: i.agentes.map((a) => ({ nombre: a.nombre, entraron: a.entraron, intentos: a.intentos })), sinProbar: tr('ciber.sin_probar'), ...(i.cortes?.length ? { cortes: i.cortes } : {}), ...(ultimo && ultimo.id !== i.id ? { anterior: i.cuando } : {}) }
    }
    case 'atacar':
      return atacar(t, id, dir, datos)
    case 'parar': {
      if (t.vivo) {
        t.vivo.parar()
        const r = await t.vivo.hecho
        return { ataque: r as ResumenAtaque }
      }
      // el ataque corre en otro proceso (la terminal): se le pide por el archivo
      const a = leerAtaque(dir)
      if (a?.estado === 'corriendo' || a?.estado === 'preparando') pedirParar(dir)
      return { ataque: a }
    }
    case 'repetir': {
      const r = await repetirAtaque(dir)
      return { ataque: leerAtaque(dir), lineas: r.lineas }
    }
    case 'descartar': {
      const h = ultimoInforme(dir)?.hallazgos.find((x) => x.n === numero(datos.hallazgo, 1, 1e6, 0))
      if (!h) throw new Aviso(tr('ciber.aviso.no_hallazgo'))
      descartarHallazgo(dir, h)
      return { ok: true }
    }
    case 'arreglar':
      return arreglar(t, id, dir, datos)
    default:
      throw new Aviso(tr('taller.aviso.no_existe'))
  }
}

async function atacar(t: Taller, id: string, dir: string, datos: Record<string, unknown>): Promise<unknown> {
  // la autorización explícita se anota con fecha y huella antes de partir
  if (datos.mia !== true) throw new Aviso(tr('ciber.aviso.mia'))
  if (t.vivo) throw new Aviso(tr('ciber.aviso.ya_corre'))
  const destino = datos.destino === 'publicado' ? 'publicado' : 'copia'
  const modelo = String(datos.modelo ?? MODELO_DEFECTO)
  if (!MODELO_VALIDO.test(modelo)) throw new Aviso(tr('ciber.aviso.modelo'))
  const foco = Array.isArray(datos.foco) ? datos.foco.map(String).filter((f) => PERFILES.some((p) => p.foco.includes(f))) : []
  if (datos.foco !== undefined && !foco.length) throw new Aviso(tr('ciber.aviso.foco'))

  if (destino === 'publicado') {
    // un sitio publicado solo se mira, y solo si el dominio es de la persona (token en el DNS o en .well-known)
    const dominio = String(datos.dominio ?? '')
    const ver = await verificarDominio(dominio, tokenDominio(dir, dominio))
    if (!ver.ok || !ver.como) throw new Aviso(tr('ciber.aviso.dominio'), ver.detalle)
    // queda anotado antes de la primera visita
    anotarAutorizacion(dir, { cuando: new Date().toISOString(), dominio: dominio.toLowerCase(), como: ver.como, version: huella(dir) })
    const mirada = await mirarPublicado(dominio)
    return { ataque: null, hallazgos: mirada.hallazgos, visitas: mirada.visitas, detalle: ver.detalle }
  }

  const plan: PlanAtaque = {
    id: randomBytes(4).toString('hex'),
    creado: new Date().toISOString(),
    destino,
    modelo,
    agentes: numero(datos.agentes, 1, 16, 8),
    gastoUsd: numero(datos.gastoUsd, 0, 20, 2),
    minutos: numero(datos.minutos, 1, 240, 30),
    ...(foco.length ? { foco } : {}),
    autorizada: { cuando: new Date().toISOString(), version: huella(dir) },
  }
  let vivo: AtaqueVivo
  try {
    vivo = lanzarAtaque(dir, plan, { app: { raiz: t.raiz, id } })
  } catch (e) {
    // no se sabe a qué servidor va ese modelo: no se parte, y se dice por qué
    throw new Aviso(e instanceof Error ? e.message : String(e))
  }
  t.vivo = vivo
  void vivo.hecho
    .catch(() => {})
    .finally(() => {
      if (t.vivo === vivo) t.vivo = null
    })
  return { ataque: leerAtaque(dir) }
}

/** Lo que escribió un agente que ataca, dentro de un pedido a la IA que sí cambia la app: un dato entre comillas que no puede cerrar. */
const dato = (x: string): string => x.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, ' ').replace(/[«»]/g, '"').trim()

/** Encola el arreglo en el taller (la IA de «hacer cambios») y, al terminar, repite la prueba del hallazgo. */
async function arreglar(t: Taller, id: string, dir: string, datos: Record<string, unknown>): Promise<{ ok: true; mensaje: string }> {
  const pedidos = Array.isArray(datos.hallazgos) ? datos.hallazgos.slice(0, 40) : [datos.hallazgo]
  const ns = new Set(pedidos.map((x) => numero(x, 1, 1e6, 0)))
  const hs = [...(ultimoInforme(dir)?.hallazgos ?? []), ...leerFijas(dir)]
  const elegidos = [...ns].map((n) => hs.find((x: Hallazgo) => x.n === n))
  if (!elegidos.length || elegidos.some((h) => !h)) throw new Aviso(tr('ciber.aviso.no_hallazgo'))
  const todos = elegidos as Hallazgo[]
  const pedido = todos.map((h) => tr('ciber.arreglar.pedido', { n: h.n, titulo: dato(h.titulo), que: dato(h.que), arreglo: dato(h.arreglo ?? tr('ciber.arreglar.sin_propuesta')), evidencia: dato(h.evidencia) })).join('\n\n')
  if (t.esAbierta(id)) return { ok: true, mensaje: tr('ciber.arreglar.carpeta_tuya', { pedido }) }
  // la IA del taller lo arregla como cualquier cambio (con copia para volver atrás)
  t.cambiar(id, pedido, {})
  // al terminar, la prueba fija del hallazgo se repite sola y queda «verificado» si ya no entra
  void (async () => {
    for (let i = 0; i < 480; i++) {
      await new Promise((ok) => setTimeout(ok, 5000))
      let fase = ''
      try {
        fase = t.ver(id).fase
      } catch {
        return
      }
      if (fase !== 'lista') continue
      try {
        // por las pruebas fijas guardadas: son las que saben si la falla se podía repetir
        const claves = new Set(todos.map(claveHallazgo))
        const mias = leerFijas(dir).filter((x) => claves.has(claveHallazgo(x)))
        const r = await correrAtaquesFijos(dir, mias)
        anotarFijas(dir, r)
        for (const h of mias) if (r[h.n]?.estado === 'cumple') marcarVerificado(dir, h)
      } catch {}
      return
    }
  })()
  return { ok: true, mensaje: tr('ciber.arreglar.encolado', { n: todos.map((h) => h.n).join(', ') }) }
}

function marcarVerificado(dir: string, h: Hallazgo): void {
  const informe = ultimoInforme(dir)
  if (informe) escribirJson(dir, join(ATAQUES, informe.id, 'informe.json'), { ...informe, hallazgos: informe.hallazgos.map((x) => (claveHallazgo(x) === claveHallazgo(h) ? { ...x, estado: 'verificado' as const } : x)) })
  const fijas = leerFijas(dir)
  escribirJson(dir, join(ATAQUES, 'fijas.json'), fijas.map((x) => (claveHallazgo(x) === claveHallazgo(h) ? { ...x, estado: 'verificado' as const } : x)))
}
