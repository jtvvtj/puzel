/** Un Excel o un CSV como tabla, solo para mirar. Todo se pone como texto: nada del documento llega como HTML. */
import { memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Espera } from '@/components/piezas-ui'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { leerCsv } from './csv'
import { COLUMNAS, ConClave, FILAS, leerExcel, type Hoja } from './excel'
import { MuyGrande } from './zip'

const ALTO = 28
/** Filas de más arriba y abajo de lo que se ve, para que al desplazarse no asomen huecos. */
const MARGEN = 12

export default function Tabla({ datos, texto, nombre }: { datos?: Uint8Array; texto?: string; nombre: string }) {
  const t = useT()
  const id = useId()
  const [r, setR] = useState<{ hojas: Hoja[] } | { error: string } | null>(null)
  const [elegida, setElegida] = useState(0)
  // también al cambiar de idioma (t): las fechas y los números se escriben distinto
  useEffect(() => {
    let vivo = true
    const leer = async () => (!datos ? leerCsv(texto ?? '') : /\.[ct]sv$/i.test(nombre) ? leerCsv(decodificar(datos)) : leerExcel(datos))
    leer().then(
      (hojas) => vivo && setR({ hojas }),
      (e) => vivo && setR({ error: e instanceof MuyGrande ? 'muy_grande' : e instanceof ConClave ? 'con_clave' : 'danado' }),
    )
    return () => void (vivo = false)
  }, [datos, texto, nombre, t])

  if (!r) return <Espera>{t('pantalla-documentos.abriendo')}</Espera>
  if ('error' in r) return <Mensaje>{t(`pantalla-documentos.${r.error}`)}</Mensaje>
  const n = Math.min(elegida, r.hojas.length - 1)
  const hoja = r.hojas[n]
  if (!hoja) return <Mensaje>{t('pantalla-documentos.vacio')}</Mensaje>
  const varias = r.hojas.length > 1
  const avisos = [hoja.masFilas && t('pantalla-documentos.filas_primeras', { n: FILAS }), hoja.masColumnas && t('pantalla-documentos.columnas_primeras', { n: COLUMNAS })].filter(Boolean)
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">
      <div {...(varias && { role: 'tabpanel', id: `${id}-hoja`, 'aria-labelledby': `${id}-${n}` })} className="flex min-h-0 min-w-0 flex-1 flex-col">
        {hoja.filas.some((f) => f.some(Boolean)) ? <Cuadricula key={n} hoja={hoja} nombre={hoja.nombre || nombre} /> : <Mensaje>{t('pantalla-documentos.vacio')}</Mensaje>}
      </div>
      {avisos.length > 0 && <p role="status" className="shrink-0 bg-card px-4 py-1.5 text-xs text-muted-foreground">{avisos.join(' ')}</p>}
      {varias && (
        <div role="tablist" aria-label={t('pantalla-documentos.hojas')} style={{ scrollbarWidth: 'none' }} className="flex h-9 shrink-0 items-stretch overflow-x-auto bg-fondo">
          {r.hojas.map((h, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              id={`${id}-${i}`}
              aria-selected={i === n}
              aria-controls={`${id}-hoja`}
              tabIndex={i === n ? 0 : -1}
              title={h.nombre}
              onClick={() => setElegida(i)}
              onKeyDown={(e) => {
                const total = r.hojas.length
                const a = { ArrowRight: (i + 1) % total, ArrowLeft: (i - 1 + total) % total, Home: 0, End: total - 1 }[e.key]
                if (a === undefined) return
                e.preventDefault()
                setElegida(a)
                ;(e.currentTarget.parentElement!.children[a] as HTMLElement).focus()
              }}
              className={cn('max-w-[200px] shrink-0 cursor-pointer truncate px-4 text-[13px] outline-none focus-visible:underline', i === n ? 'bg-background font-medium text-foreground' : 'text-muted-foreground hover:text-foreground')}
            >
              {h.nombre}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** Solo dibuja las filas que se ven; el resto es un hueco del alto que ocuparían. */
function Cuadricula({ hoja: { filas }, nombre }: { hoja: Hoja; nombre: string }) {
  const caja = useRef<HTMLDivElement>(null)
  const [[desde, hasta], setTramo] = useState<[number, number]>([0, 60])
  const medir = () => {
    const c = caja.current!
    // de a 6 filas, para no volver a dibujar con cada paso de la rueda
    const d = Math.max(0, Math.floor(c.scrollTop / ALTO / 6) * 6 - MARGEN)
    const h = d + Math.ceil(c.clientHeight / ALTO) + MARGEN * 2 + 6
    setTramo((x) => (x[0] === d && x[1] === h ? x : [d, h]))
  }
  useLayoutEffect(() => {
    const o = new ResizeObserver(medir)
    o.observe(caja.current!)
    return () => o.disconnect()
  }, [])
  const anchos = useMemo(() => {
    const largos = Array.from({ length: filas.reduce((n, f) => Math.max(n, f.length), 0) }, () => 0)
    // se miran todas, para no cortar un número a la mitad; las letras chinas ocupan el doble
    for (const f of filas) f.forEach((c, i) => (largos[i] = Math.max(largos[i]!, c.length + (c.match(/[\u2e80-\uffef]/g)?.length ?? 0))))
    return largos.map((l) => Math.min(280, Math.max(72, l * 8.5 + 28)))
  }, [filas])
  const lado = 24 + String(filas.length).length * 8
  const arriba = Math.min(desde, filas.length) // si el documento se achicó, la caja vuelve sola a donde hay filas
  const visibles = filas.slice(arriba, hasta)
  const abajo = filas.length - arriba - visibles.length
  return (
    <div ref={caja} onScroll={medir} tabIndex={0} role="region" aria-label={nombre} className="min-h-0 flex-1 overflow-auto outline-none [scrollbar-width:thin]">
      <table aria-rowcount={filas.length + 1} style={{ width: lado + anchos.reduce((a, b) => a + b, 0) }} className="table-fixed border-separate border-spacing-0 text-[13px]">
        <colgroup>
          <col style={{ width: lado }} />
          {anchos.map((a, i) => <col key={i} style={{ width: a }} />)}
        </colgroup>
        <thead>
          <tr style={{ height: ALTO }}>
            <td className="sticky top-0 left-0 z-20 bg-card" />
            {anchos.map((_, i) => <th key={i} scope="col" className="sticky top-0 z-10 bg-card px-3 text-center text-xs font-normal text-muted-foreground">{letra(i)}</th>)}
          </tr>
        </thead>
        <tbody>
          {arriba > 0 && <tr aria-hidden style={{ height: arriba * ALTO }}><td /></tr>}
          {visibles.map((f, i) => <Fila key={arriba + i} n={arriba + i + 1} fila={f} columnas={anchos.length} />)}
          {abajo > 0 && <tr aria-hidden style={{ height: abajo * ALTO }}><td /></tr>}
        </tbody>
      </table>
    </div>
  )
}

const NUMERO = /^[-+]?[$€£¥]?\s?\d[\d.,\u00a0\u202f]*(\s?%|E[-+]?\d+)?$/i
// sin cn(): son miles de celdas por dibujo
const DE_TEXTO = 'truncate border-b border-border/50 px-3'
const DE_NUMERO = `${DE_TEXTO} text-right tabular-nums`
const Fila = memo(function Fila({ n, fila, columnas }: { n: number; fila: string[]; columnas: number }) {
  return (
    <tr aria-rowindex={n + 1} style={{ height: ALTO }}>
      <th scope="row" className="sticky left-0 z-10 bg-card px-2 text-right text-xs font-normal text-muted-foreground tabular-nums">{n}</th>
      {Array.from({ length: columnas }, (_, i) => {
        const c = fila[i] ?? ''
        // una celda puede traer un libro entero: se muestra el comienzo
        return <td key={i} title={c.length > 8 ? c.slice(0, 2000) : undefined} className={NUMERO.test(c) ? DE_NUMERO : DE_TEXTO}>{c.slice(0, 300)}</td>
      })}
    </tr>
  )
})

/** 0 → A, 27 → AB. */
const letra = (i: number): string => (i > 25 ? letra(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26))

/** Los CSV viejos de Excel en Windows no vienen en UTF-8. */
function decodificar(b: Uint8Array) {
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(b)
  } catch {
    return new TextDecoder('windows-1252').decode(b)
  }
}

const Mensaje = ({ children }: { children: string }) => <div className="flex min-h-0 flex-1 items-center justify-center p-8 text-center text-muted-foreground">{children}</div>
