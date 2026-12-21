/**
 * Web empresarial EN VIVO: enciende el sistema (Dolibarr, InvenTree, Odoo, Twenty, ERPNext) con su imagen oficial,
 * encerrado y sin internet, corre las reglas con su adaptador y borra todo lo suyo al terminar.
 *
 * Lo usa perfiles/index.ts (import dinámico) para la sección «Sistema de empresa» de «Revisar tu app».
 */
import type { ReglaPerfil } from '../tipos'
import { hayDocker, Instancia, SinEspacio } from './docker'
import { RECETAS } from './recetas'
import { reglasVivo, sinMedirVivo, type IdVivo } from './reglas'
import { sistemaDe, type SistemaVisto } from './sistema'

export { juntar, sinMedirVivo, IDS_VIVO } from './reglas'
export { sistemaDe } from './sistema'

export interface OpcVivo {
  /** Si ya se sabe; si no, se deduce de la carpeta. */
  visto?: SistemaVisto | null
  sinInternet?: boolean
  /** Dejar las imágenes bajadas (por defecto se borran, para no llenar el disco). */
  guardarImagenes?: boolean
  /** MB que deben quedar libres después de bajar una imagen (por defecto 2500). */
  minimoMB?: number
  solo?: IdVivo[]
  log?: (s: string) => void
}

/** Corre la parte en vivo. Nunca lanza: lo que no se pudo queda «sin medir» con el motivo. */
export async function empresaEnVivo(dir: string, lista: string[], o: OpcVivo = {}): Promise<{ reglas: ReglaPerfil[]; sistema: string | null; avisos: string[] }> {
  const visto = o.visto === undefined ? sistemaDe(dir, lista) : o.visto
  const avisos: string[] = []
  if (!visto) return { reglas: sinMedirVivo('Todavía no sé encender esta app para probarla (sé Dolibarr, InvenTree, Odoo, Twenty y ERPNext).'), sistema: null, avisos }
  const receta = RECETAS[visto.sistema]
  if (!receta) return { reglas: sinMedirVivo(`Todavía no tengo cómo encender ${visto.sistema}.`), sistema: visto.sistema, avisos }
  if (!(await hayDocker())) return { reglas: sinMedirVivo('Para encender la app necesito Docker, y no lo encontré (o no responde).'), sistema: receta.nombre, avisos }
  const m = new Instancia(visto.sistema, { sinInternet: o.sinInternet, minimoMB: o.minimoMB, log: o.log })
  try {
    for (const [img, mb] of receta.imagenes) await m.imagen(img, mb)
    // por si quedó algo de una corrida anterior que se cortó
    await m.limpiar()
    const enc = await receta.encender(m, { modulo: visto.modulo })
    if (visto.modulo) avisos.push(`Probé ${receta.nombre} ${receta.version} oficial con tu módulo «${visto.modulo.nombre}» montado (solo lectura).`)
    else avisos.push(`Probé ${receta.nombre} ${receta.version} tal como viene (imagen oficial): los cambios que hayas hecho en su núcleo no se ven así.`)
    const reglas = enc.adaptador ? await reglasVivo(enc.adaptador, enc.arranque, { solo: o.solo }) : await reglasVivo(sinAdaptador(receta.nombre), enc.arranque, { solo: o.solo })
    return { reglas, sistema: `${receta.nombre} ${receta.version}`, avisos }
  } catch (e) {
    const motivo = e instanceof SinEspacio ? e.message : `No pude encender ${receta.nombre}: ${e instanceof Error ? e.message : String(e)}`
    return { reglas: sinMedirVivo(motivo), sistema: receta.nombre, avisos: [motivo] }
  } finally {
    await m.limpiar({ imagenes: !o.guardarImagenes }).catch(() => {})
  }
}

const sinAdaptador = (nombre: string) => ({ sistema: nombre, clase: 'erp' as const, base: '', entrada: '/', salud: [], privadas: [], noAplica: {}, acciones: {} })
