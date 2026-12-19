/**
 * `puzel comparar`: tu app al lado de las grandes. Qué funciones tienen ellas y tú todavía no, qué reglas de calidad
 * cumples (con el código real de una app grande que la resuelve) y, con --pantallas, capturas de ambas.
 *
 * Las funciones se buscan en el código de la app por palabras: es una pista para decidir, no una prueba.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { safeTarget } from './add'
import { codigoDe } from './comprobar/codigo'
import { readEstado } from './estado'
import { fold } from './lexicon'
import { TGH_ROOT } from './paths'
import { aplicables, rasgosDe, sondasDe, tipoDe } from './reglas'

interface Referencia {
  apps: [nombre: string, url: string][]
  abierta: [repo: string, url: string]
  funciones: [nombre: string, rastro: string][]
}
export interface ComparacionRegla {
  n: number
  regla: string
  grupo: string
  estado: 'cumple' | 'falta' | 'no_comprobada' | 'sin_probar' | 'a_mano'
  detalle: string
  ejemplo?: { repo: string; url: string }
}
export interface Comparacion {
  tipo: string
  referencia: Referencia
  tienes: string[]
  faltan: string[]
  reglas: ComparacionRegla[]
}
const referencias = () => JSON.parse(readFileSync(join(TGH_ROOT, 'data', 'reglas', 'referencias.json'), 'utf8')) as Record<string, Referencia>

export async function comparar(dirIn: string, pedidoIn?: string): Promise<Comparacion> {
  const dir = resolve(dirIn)
  const est = readEstado(dir)
  const pedido = pedidoIn ?? est?.pedidos.join('\n') ?? ''
  const tipo = tipoDe(pedido)
  if (!tipo) throw new Error('No sé de qué tipo es la app. Dímelo: puzel comparar "tienda con carrito y pagos"')
  const referencia = referencias()[tipo]!
  // solo lo escrito para esta app: lo que trae la base de Puzel no cuenta como función
  const codigo = fold(codigoDe(dir).filter((f) => /\.(tsx?|jsx?|html)$/.test(f.archivo) && !/(^|\/)base\//.test(f.archivo)).map((f) => f.texto).join('\n'))
  const esta = ([, r]: [string, string]) => new RegExp(fold(r), 'i').test(codigo)
  const sondas = await sondasDe(tipo)
  return {
    tipo,
    referencia,
    tienes: referencia.funciones.filter(esta).map(([n]) => n),
    faltan: referencia.funciones.filter((f) => !esta(f)).map(([n]) => n),
    reglas: aplicables(rasgosDe(pedido)).map((r) => {
      // estado.json está en la carpeta de la app: lo que no sea un estado conocido se ignora
      const g = est?.reglas?.[r.n]
      const e = g && ['cumple', 'falta', 'no_comprobada'].includes(g.estado) ? g : undefined
      return { n: r.n, regla: r.regla, grupo: r.grupo, estado: e?.estado ?? (sondas[r.n] ? 'sin_probar' : 'a_mano'), detalle: String(e?.detalle ?? ''), ejemplo: r.ejemplos[0] }
    }),
  }
}
export function formatComparacion(c: Comparacion): string {
  const de = (e: ComparacionRegla['estado']) => c.reglas.filter((r) => r.estado === e)
  const faltan = de('falta')
  return [
    `Tu app (${c.tipo}) al lado de ${c.referencia.apps.map(([n]) => n).join(', ')}:`,
    `Funciones que ya tienes: ${c.tienes.join(', ') || 'ninguna de las habituales'}.`,
    `Ellas tienen y tú no: ${c.faltan.join(', ') || 'nada de la lista habitual'}.`,
    `Reglas de calidad: cumples ${de('cumple').length}${faltan.length ? `, te faltan ${faltan.length}` : ''}${de('no_comprobada').length ? `, ${de('no_comprobada').length} no se pudieron comprobar` : ''}${de('sin_probar').length ? `, ${de('sin_probar').length} sin probar (puzel reglas --comprobar)` : ''}; ${de('a_mano').length} no se prueban solas en este tipo de app.`,
    ...faltan.slice(0, 8).map((r) => `  ✖ ${r.n}. ${r.regla}${r.ejemplo ? ` — así lo hace ${r.ejemplo.repo}: ${r.ejemplo.url}` : ''}`),
    ...(faltan.length > 8 ? [`  … y ${faltan.length - 8} más`] : []),
  ].join('\n')
}

const tapar = (t: string) => t.replace(/[&<>"']/g, (x) => `&#${x.charCodeAt(0)};`)
/** Capturas de la propia app (con datos de ejemplo) y de las páginas públicas de referencia. */
export async function capturar(dir: string, c: Comparacion): Promise<{ propias: string[]; ajenas: { nombre: string; url: string; archivo: string | null }[] }> {
  const { correrSonda } = await import('./comprobar/arnes')
  const { conNavegador } = await import('./comprobar/generales')
  const propias: string[] = []
  const ajenas: { nombre: string; url: string; archivo: string | null }[] = []
  const fotos: [string, Buffer][] = []
  const r = await correrSonda(0, async ({ app }) => {
    const a = await app()
    await conNavegador(a, async (nav, url) => {
      for (const [nombre, ancho] of [['propia-computador', 1280], ['propia-celular', 390]] as const) {
        const p = await nav.newPage({ viewport: { width: ancho, height: 860 } })
        await p.goto(url, { waitUntil: 'networkidle', timeout: 20_000 }).catch(() => {})
        fotos.push([`${nombre}.jpg`, await p.screenshot({ type: 'jpeg', quality: 72 })])
        propias.push(`${nombre}.jpg`)
        await p.close()
      }
      for (const [i, [nombre, u]] of c.referencia.apps.entries()) {
        const p = await nav.newPage({ viewport: { width: 1280, height: 860 }, locale: 'es-CL' })
        // algunas no dejan entrar a un navegador automático: queda el enlace para abrirla a mano
        const ok = await p.goto(u, { waitUntil: 'domcontentloaded', timeout: 25_000 }).then((x) => !!x?.ok(), () => false)
        if (ok) await p.waitForTimeout(2500)
        const foto = ok ? await p.screenshot({ type: 'jpeg', quality: 72 }).catch(() => null) : null
        if (foto) fotos.push([`referencia-${i + 1}.jpg`, foto])
        ajenas.push({ nombre, url: u, archivo: foto ? `referencia-${i + 1}.jpg` : null })
        await p.close()
      }
    })
  }, dir)
  if (!propias.length) throw new Error(r.detalle || 'no se pudo abrir la app')
  // se escriben con la app ya detenida y sin seguir enlaces: mientras corre podría cambiar la carpeta por un enlace
  mkdirSync(safeTarget(dir, '.puzel/comparar'), { recursive: true })
  for (const [nombre, foto] of fotos) {
    const f = safeTarget(dir, `.puzel/comparar/${nombre}`)
    rmSync(f, { force: true })
    writeFileSync(f, foto, { flag: 'wx' })
  }
  return { propias, ajenas }
}
export function paginaComparacion(c: Comparacion, fotos?: Awaited<ReturnType<typeof capturar>>): string {
  const ETIQUETA = { cumple: 'La cumples', falta: 'Te falta', no_comprobada: 'No se pudo probar', sin_probar: 'Sin probar', a_mano: 'Sin prueba automática para este tipo de app' }
  const orden = { falta: 0, no_comprobada: 1, sin_probar: 2, a_mano: 3, cumple: 4 }
  const reglas = [...c.reglas].sort((a, b) => orden[a.estado] - orden[b.estado] || a.n - b.n)
  const n = (e: string) => c.reglas.filter((r) => r.estado === e).length
  return `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tu app y las grandes</title>
<style>:root{color-scheme:light dark;--b:light-dark(#fbfaf7,#171614);--t:light-dark(#1d1b18,#eeebe4);--s:light-dark(#68635a,#a8a297);--l:light-dark(#ded9ce,#37342f);--v:light-dark(#1f7a4d,#62c795);--r:light-dark(#b3372b,#f08a7d)}
*{box-sizing:border-box}body{margin:0;background:var(--b);color:var(--t);font:17px/1.5 system-ui,sans-serif}main{max-width:1100px;margin:auto;padding:32px 20px 80px}h1{font-size:34px;line-height:1.15;margin:0 0 8px}h2{font-size:22px;margin:44px 0 12px}p{max-width:68ch}a{color:inherit}
.f{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px}figure{margin:0}img{width:100%;border:1px solid var(--l);border-radius:6px;display:block}figure.cel img{max-width:230px}figcaption{color:var(--s);font-size:15px;margin-top:6px}
ul{padding-left:20px;margin:0}.dos{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:28px}table{width:100%;border-collapse:collapse}td,th{text-align:left;vertical-align:top;padding:10px 12px 10px 0;border-top:1px solid var(--l)}th{color:var(--s);font-weight:500;font-size:15px}.cumple{color:var(--v)}.falta{color:var(--r);font-weight:600}.t{overflow-x:auto}small{color:var(--s);font-size:15px}</style>
<main><h1>Tu app y las grandes</h1><p>Cumples ${n('cumple')} reglas de calidad${n('falta') ? ` y te faltan ${n('falta')}` : ''}. Tienes ${c.tienes.length} de las ${c.tienes.length + c.faltan.length} funciones habituales en este tipo de app.</p>
${fotos ? `<h2>Cómo se ven</h2><div class="f">${fotos.propias.map((f) => `<figure${f.includes('celular') ? ' class="cel"' : ''}><img src="comparar/${f}" alt="Tu app"><figcaption>Tu app${f.includes('celular') ? ' en el celular' : ''}</figcaption></figure>`).join('')}${fotos.ajenas.map((x) => `<figure>${x.archivo ? `<img src="comparar/${x.archivo}" alt="${tapar(x.nombre)}">` : ''}<figcaption><a href="${tapar(x.url)}">${tapar(x.nombre)}</a>${x.archivo ? '' : ': no permite la captura automática, ábrela para compararla'}</figcaption></figure>`).join('')}</div>` : `<h2>Para mirar al lado</h2><ul>${c.referencia.apps.map(([a, u]) => `<li><a href="${tapar(u)}">${tapar(a)}</a></li>`).join('')}</ul>`}
<h2>Funciones</h2><div class="dos"><div><strong class="falta">Ellas tienen y tú no</strong><ul>${c.faltan.map((x) => `<li>${tapar(x)}</li>`).join('') || '<li>Nada de la lista habitual</li>'}</ul></div><div><strong class="cumple">Ya la tienes</strong><ul>${c.tienes.map((x) => `<li>${tapar(x)}</li>`).join('') || '<li>Ninguna todavía</li>'}</ul></div></div><p><small>Se buscan por palabras en el código de tu app: úsalo como pista.</small></p>
<h2>Reglas de calidad</h2><div class="t"><table><tr><th>Regla</th><th>Tu app</th><th>Cómo lo hace una app grande</th></tr>${reglas.map((r) => `<tr><td>${tapar(r.regla)}${r.estado === 'falta' ? `<br><small>${tapar(r.detalle)}</small>` : ''}</td><td class="${tapar(r.estado)}">${ETIQUETA[r.estado]}</td><td>${r.ejemplo ? `<a href="${tapar(r.ejemplo.url)}">${tapar(r.ejemplo.repo)}</a>` : ''}</td></tr>`).join('')}</table></div></main></html>`
}
export async function escribirComparacion(dir: string, c: Comparacion, pantallas: boolean): Promise<string> {
  const d = resolve(dir)
  mkdirSync(safeTarget(d, '.puzel'), { recursive: true })
  const fotos = pantallas ? await capturar(d, c) : undefined
  const f = safeTarget(d, '.puzel/comparar.html')
  writeFileSync(f, paginaComparacion(c, fotos))
  return f
}
