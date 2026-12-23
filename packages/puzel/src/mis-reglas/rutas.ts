/** Las rutas de «Mis reglas» del taller (contrato en tipos.ts). */
import { t as tr } from '../idioma'
import { esLocal, iaLocalDe, NoDisponible } from '../ia-local'
import { Aviso, type Taller } from '../taller'
import { comprobando, comprobarMias, verMias } from './correr'
import { aprobar, crear, editar, NoSeGuarda, proponerPrueba, quienEs, quitar, unaRegla } from './datos'
import { pedirPropuesta } from './proponer'
import type { Prueba } from './tipos'

const proponiendo = new Set<string>()

export async function rutasMisReglas(t: Taller, id: string, que: string, x: Record<string, unknown>): Promise<unknown> {
  const p = t.ver(id)
  const { raiz } = t
  const [dir, abierta] = [p.carpeta, t.esAbierta(id)]
  const q = quienEs(raiz, id)
  const ver = () => verMias(raiz, id, dir, abierta)
  try {
    switch (que) {
      case '':
        return ver()
      case 'crear':
        crear(raiz, q, x)
        return ver()
      case 'editar':
        editar(raiz, q, x)
        return ver()
      case 'quitar':
        quitar(raiz, q, x.regla)
        return ver()
      case 'aprobar':
        aprobar(raiz, q, x.regla, x.huella)
        return ver()
      case 'comprobar':
        if (x.regla !== undefined) unaRegla(raiz, q, x.regla)
        if (comprobando(raiz, id)) throw new Aviso(tr('mis-reglas.aviso.ya_compruebo'))
        // mientras tanto nadie cambia la app
        return await t.mientras(id, () => comprobarMias(raiz, id, dir, abierta, x.regla))
      case 'proponer': {
        const r = unaRegla(raiz, q, x.regla)
        const clave = `${raiz} ${r.id}`
        if (proponiendo.has(clave)) throw new Aviso(tr('mis-reglas.aviso.ya_busco'))
        const ia = t.iaPara(id)
        proponiendo.add(clave)
        try {
          const local = esLocal(ia.modelo) ? await iaLocalDe(raiz).preparar(ia.modelo) : undefined
          const d = await pedirPropuesta({ dir, ...ia, local, texto: r.texto, abierta, app: { raiz, id }, gasto: (usd, tokens) => t.gastar(id, usd, tokens) })
          // la IA no pudo contestar: no se sabe si hay prueba, y se dice como la falla que es
          if ('fallo' in d) throw new Aviso(d.fallo)
          // si no encontró otra, la que había se queda
          if (d.que) proponerPrueba(raiz, q, r.id, r.texto, d.que)
          const propuesta: Prueba | null = unaRegla(raiz, q, r.id).prueba ?? null
          return { propuesta, explica: d.que ? '' : d.porque ? tr('mis-reglas.proponer.no_hay_porque', { porque: d.porque }) : tr('mis-reglas.proponer.no_hay') }
        } finally {
          proponiendo.delete(clave)
        }
      }
      default:
        throw new Aviso(tr('taller.aviso.no_existe'))
    }
  } catch (e) {
    if (e instanceof NoSeGuarda || e instanceof NoDisponible) throw new Aviso(e.message)
    throw e
  }
}
