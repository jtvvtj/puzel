/**
 * El índice oficial de buenas prácticas de AWS (Well-Architected). El skill le pide a la IA que lo lea y lo copie (paso 4);
 * aquí lo baja y lo lee Puzel: gasta menos y así los IDs y los enlaces no dependen de lo que ella escriba.
 */
export const BASE = 'https://docs.aws.amazon.com/wellarchitected/latest/framework/'
const TOPE = 2_000_000

export interface PracticaIndice { id: string; titulo: string; href: string }
export interface Pregunta extends PracticaIndice { practicas: PracticaIndice[] }
export interface Pilar { id: string; nombre: string; prefijo: string; preguntas: Pregunta[] }

/** Cloud Foundations habla de la organización entera, no de una app: no es un tema que se elija y va al final. */
export const FUNDACIONES = 'FND'
const ORDEN = ['SEC', 'REL', 'OPS', 'PERF', 'COST', 'SUS']
const lugar = (p: Pilar) => (p.prefijo === FUNDACIONES ? 99 : ORDEN.indexOf(p.prefijo) < 0 ? 50 : ORDEN.indexOf(p.prefijo))

interface Nodo { title?: unknown; href?: unknown; contents?: unknown }
const hijos = (n: Nodo): Nodo[] => (Array.isArray(n.contents) ? (n.contents.filter((x) => x && typeof x === 'object') as Nodo[]) : [])
const texto = (x: unknown) => String(x ?? '').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, ' ').trim().slice(0, 200)
const pagina = (x: unknown) => (typeof x === 'string' && /^[a-z0-9][a-z0-9._-]{0,120}\.html$/i.test(x) ? x : '')

/** Lee el índice por su forma (los IDs), no por los títulos: así un cambio de nombre no lo rompe. */
export function leerIndice(json: unknown): Pilar[] {
  const prefijos = (n: Nodo, a = new Set<string>()): Set<string> => {
    const m = /^([A-Z]{2,5})\d{2}-BP\d{2}\b/.exec(texto(n.title))
    if (m) a.add(m[1]!)
    hijos(n).forEach((x) => prefijos(x, a))
    return a
  }
  const pilares: Pilar[] = []
  const vistos = new Set<string>()
  const preguntasDe = (n: Nodo, p: Pilar) => {
    for (const h of hijos(n)) {
      const m = /^([A-Z]{2,5}\d{2})-BP\d{2}\b/.exec(texto(h.title))
      const href = pagina(h.href)
      if (!m) preguntasDe(h, p)
      else if (href && !vistos.has(m[0])) {
        vistos.add(m[0])
        let q = p.preguntas.find((x) => x.id === m[1])
        if (!q) p.preguntas.push((q = { id: m[1]!, titulo: texto(n.title), href: pagina(n.href) || href, practicas: [] }))
        q.practicas.push({ id: m[0], titulo: texto(h.title).slice(m[0].length).trim(), href })
      }
    }
  }
  const ver = (n: Nodo) => {
    const ps = [...prefijos(n)]
    // el nodo más alto que tiene un solo prefijo es el pilar
    if (ps.length === 1) {
      const nombre = texto(n.title)
      const p: Pilar = { id: nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-'), nombre, prefijo: ps[0]!, preguntas: [] }
      preguntasDe(n, p)
      if (p.preguntas.length) pilares.push(p)
    } else if (ps.length > 1) hijos(n).forEach(ver)
  }
  if (json && typeof json === 'object') ver(json as Nodo)
  if (pilares.length < 2) throw new Error('El índice de AWS no trae las buenas prácticas.')
  return pilares.sort((a, b) => lugar(a) - lugar(b))
}

export async function bajarIndice(): Promise<Pilar[]> {
  // no se sigue a otro sitio: solo docs.aws.amazon.com
  const r = await fetch(`${BASE}toc-contents.json`, { redirect: 'error', signal: AbortSignal.timeout(30_000) })
  if (!r.ok) throw new Error(`docs.aws.amazon.com: ${r.status}`)
  const t = await r.text()
  if (t.length > TOPE) throw new Error('El índice de AWS es demasiado grande.')
  return leerIndice(JSON.parse(t))
}
