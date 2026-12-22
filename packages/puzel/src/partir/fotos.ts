/** Fotos de una copia recién hecha, sin IA: abre sus páginas y cuenta cuáles se ven. Para «¿Es esta la que querías?». */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { revisarPantalla } from '../comprobar/pantalla'

export async function fotosDe(dir: string, fotos: string): Promise<{ bien: number; malas: number; dice: string; detalles: number; detalle: string; cuales: string[] }> {
  const inv = join(dir, '.puzel', 'inventario.json')
  const paginas = existsSync(inv) ? (JSON.parse(readFileSync(inv, 'utf8')) as { paginas: string[] }).paginas : ['/']
  const r = await revisarPantalla(dir, { fotos, paginas })
  // lo que falta conectar se ve como «falta conectar»: eso es esperable antes de la IA; lo demás no
  const otras = r.faltas.filter((f) => f.clase !== 'conectar' && f.clase !== 'idioma' && !/conectar|en inglés|sin traducir/i.test(f.que))
  // «no se ve» es quedar en blanco o que la página caiga en «Esta parte no cargó». Un error en la consola (un pedido a
  // otro sitio sin red, por ejemplo) con la página dibujada, textos encimados o un botón sin uso se anotan como detalles
  const malas = otras.filter((f) => f.clase === 'no_se_ve' || /en blanco|no carga|no existe|no abre/i.test(f.que))
  const detalles = otras.filter((f) => !malas.includes(f))
  const caen = new Set(malas.flatMap((f) => f.donde.split(/,\s*/).map((x) => x.replace(/ en (el|la) \w+$/, ''))))
  return { bien: Math.max(0, paginas.length - caen.size), malas: caen.size, dice: malas.slice(0, 4).map((f) => `${f.donde}: ${f.que}`).join(' · '), detalles: detalles.length, detalle: detalles.slice(0, 3).map((f) => `${f.donde}: ${f.que}`).join(' · '), cuales: [...caen] }
}
