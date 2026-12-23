/**
 * Las rutas HTTP del taller para la arquitectura (contrato: docs/arquitectura/contrato.md):
 *   GET  /apps/:id/arquitectura[?fresco=1]
 *   POST /apps/:id/arquitectura  { accion: 'agregar' | 'quitar' | 'descubrir' | 'olvidar', … }
 * «descubrir» necesita `permiso: true` y una cuenta conectada en Puzel (Conectar); solo usa herramientas de lectura.
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { CORREO, cuentasDe } from '../servicios-cuentas'
import { agregarPersona, arquitectura, descubrir, olvidar, quitarPersona } from './index'
import { FUENTES, type Conexion } from './fuentes'
import type { Arquitectura, ProveedorCuenta } from './tipos'
import { t as tr } from '../idioma'

export class AvisoArquitectura extends Error {}

interface App { raiz: string; id: string; carpeta: string; nombre: string; abierta: boolean }

const conectadas = (raiz: string) => {
  try {
    return [...new Set(cuentasDe(raiz).lista().filter((c) => !c.falta && c.servicio !== CORREO).map((c) => c.servicio))]
  } catch {
    return []
  }
}

export function verArquitectura(app: App, o: { fresco?: boolean } = {}): Arquitectura {
  return arquitectura(app.carpeta, { id: app.id, nombre: app.nombre, abierta: app.abierta, fresco: o.fresco, conectadas: conectadas(app.raiz) })
}

/** Conexión MCP de SOLO LECTURA con una cuenta conectada (OAuth de Conectar). */
async function conexionDeCuenta(raiz: string, servicio: string): Promise<{ c: Conexion; cerrar: () => Promise<void> }> {
  const cs = cuentasDe(raiz)
  const v = cs.lista().find((x) => x.servicio === servicio && !x.falta)
  if (!v) throw new AvisoArquitectura(tr('motor-arquitectura.aviso.conecta', { servicio }))
  const k = await cs.vigente(v.id)
  const cliente = new Client({ name: 'puzel-arquitectura', version: '1.0.0' })
  await cliente.connect(new StreamableHTTPClientTransport(new URL(k.url), { authProvider: cs.proveedor(k) }))
  let hs: Awaited<ReturnType<Conexion['herramientas']>> | null = null
  return {
    c: {
      async herramientas() {
        if (hs) return hs
        const out: Awaited<ReturnType<Conexion['herramientas']>> = []
        let cursor: string | undefined
        do {
          const r = await cliente.listTools(cursor ? { cursor } : {})
          out.push(...r.tools)
          cursor = r.nextCursor
        } while (cursor && out.length < 2000)
        return (hs = out)
      },
      llamar: (nombre, args) => cliente.callTool({ name: nombre, arguments: args }),
    },
    cerrar: () => cliente.close().catch(() => {}),
  }
}

export async function cambiarArquitectura(app: App, x: Record<string, unknown>): Promise<Arquitectura> {
  const accion = x.accion
  if (accion === 'agregar') {
    try {
      agregarPersona(app.carpeta, x.elemento)
    } catch {
      throw new AvisoArquitectura(tr('motor-arquitectura.aviso.datos'))
    }
  } else if (accion === 'quitar') {
    if (typeof x.id !== 'string' || !quitarPersona(app.carpeta, x.id)) throw new AvisoArquitectura(tr('motor-arquitectura.aviso.quitar'))
  } else if (accion === 'descubrir' || accion === 'olvidar') {
    const p = x.proveedor as ProveedorCuenta
    if (typeof p !== 'string' || !Object.hasOwn(FUENTES, p)) throw new AvisoArquitectura(tr('motor-arquitectura.aviso.proveedor'))
    if (accion === 'olvidar') olvidar(app.carpeta, p)
    else {
      if (x.permiso !== true) throw new AvisoArquitectura(tr('motor-arquitectura.aviso.permiso'))
      const { c, cerrar } = await conexionDeCuenta(app.raiz, FUENTES[p].servicio)
      try {
        await descubrir(app.carpeta, p, c)
      } finally {
        await cerrar()
      }
    }
  } else throw new AvisoArquitectura(tr('motor-arquitectura.aviso.no_entendi'))
  return verArquitectura(app, { fresco: true })
}
