/**
 * «Aprende construyendo»: eliges qué construir desde cero (tu propia base de datos, Git, un juego…) y en qué lenguaje.
 * Puzel crea una carpeta vacía, la abre, abre la guía al lado y deja escrito en el chat un primer mensaje para que la IA
 * te guíe paso a paso sin hacerlo todo por ti. Las guías son de build-your-own-x (dominio público): se enlazan, no se copian.
 */
import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { ArrowUpRight, ChevronLeft, GraduationCap } from '@/components/icons'
import { Caja, Dicho, Espera, Etiqueta, Hoja, Lista } from '@/components/piezas-ui'
import { Button } from '@/components/ui'
import { dejarBorrador } from '@/lib/borrador-chat'
import { cn } from '@/lib/cn'
import { pedir, textoDe, useDatos, useMia, type Resumen } from '@/lib/taller'

interface Tema { id: string; tema: string; nombre: string; tutoriales: number; lenguajes: string[] }
interface Tutorial { n: number; tema: string; titulo: string; lenguajes: string[]; enlace: string; video: boolean }

const abrirEnlace = (u: string) => (window.puzelEscritorio?.abrirEnlace ? window.puzelEscritorio.abrirEnlace(u) : void window.open(u, '_blank', 'noopener,noreferrer'))
const sitio = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

export function AprendePage() {
  const d = useDatos<{ temas: Tema[]; fuente: string }>('/aprende')
  const [tema, setTema] = useState<Tema | null>(null)
  if (!d.datos) return d.error ? <Hoja titulo="Aprende construyendo"><Dicho der={<Button size="md" onClick={d.otraVez}>Intentar de nuevo</Button>}>{d.error}</Dicho></Hoja> : <Espera />
  if (tema) return <UnTema t={tema} alVolver={() => setTema(null)} />
  return (
    <Hoja titulo="Aprende construyendo" bajada="Construye desde cero algo que usas todos los días, siguiendo una guía. La IA te acompaña paso a paso: te explica, te deja intentarlo y revisa lo que hiciste.">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {d.datos.temas.map((t) => (
          <li key={t.id}>
            <button type="button" onClick={() => setTema(t)} className="flex h-full w-full cursor-pointer flex-col gap-2 rounded-xl border bg-card p-4 text-left hover:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              <span className="flex items-center gap-2 font-semibold"><GraduationCap className="size-[18px] shrink-0 text-enlace" aria-hidden />{t.nombre}</span>
              <span className="text-sm text-muted-foreground">{t.tutoriales === 1 ? '1 guía' : `${t.tutoriales} guías`} · {t.lenguajes.slice(0, 4).join(', ')}{t.lenguajes.length > 4 ? ` y ${t.lenguajes.length - 4} más` : ''}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">
        Las guías vienen de la lista <a href={d.datos.fuente} target="_blank" rel="noreferrer" className="text-enlace hover:underline" onClick={(e) => (e.preventDefault(), abrirEnlace(d.datos!.fuente))}>build-your-own-x</a>, que es de dominio público. Cada guía es de quien la escribió: Puzel la abre en su sitio, no la copia.
      </p>
    </Hoja>
  )
}

function UnTema({ t, alVolver }: { t: Tema; alVolver: () => void }) {
  const [lenguaje, setLenguaje] = useState('')
  const d = useDatos<{ tutoriales: Tutorial[] }>(`/aprende/tema?id=${encodeURIComponent(t.id)}&lenguaje=${encodeURIComponent(lenguaje)}`)
  const ir = useNavigate()
  const { elegir, cargar } = useMia()
  const [empezando, setEmpezando] = useState<number | null>(null)
  const [error, setError] = useState('')
  const empezar = async (x: Tutorial) => {
    setEmpezando(x.n)
    setError('')
    try {
      const leng = lenguaje || x.lenguajes[0] || ''
      const r = await pedir<Resumen & { enlace: string; mensaje: string }>('/aprende/empezar', { n: x.n, lenguaje: leng })
      dejarBorrador(r.id, r.mensaje)
      await cargar()
      elegir(r.id)
      abrirEnlace(r.enlace)
      void ir({ to: '/archivos' })
    } catch (e) {
      setError(textoDe(e))
      setEmpezando(null)
    }
  }
  return (
    <Hoja titulo={t.nombre} bajada="Elige el lenguaje y la guía. Te creo una carpeta vacía, abro la guía al lado y te dejo escrito en el chat cómo pedirle a la IA que te acompañe." acciones={<Button size="md" variant="ghost" onClick={alVolver}><ChevronLeft /> Ver otras cosas</Button>}>
      <Caja className="p-4">
        <label htmlFor="lenguaje" className="mb-2 block font-semibold">¿En qué lenguaje?</label>
        <select id="lenguaje" className="tgh-select h-[46px] w-full max-w-sm rounded-[9px] border border-input bg-fondo pr-9 pl-3 outline-none focus-visible:ring-2 focus-visible:ring-ring" value={lenguaje} onChange={(e) => setLenguaje(e.target.value)}>
          <option value="">En cualquiera</option>
          {t.lenguajes.map((l) => <option key={l}>{l}</option>)}
        </select>
      </Caja>
      {error && <Dicho>{error}</Dicho>}
      {!d.datos ? (d.error ? <Dicho>{d.error}</Dicho> : <Espera />) : (
        <Caja>
          <Lista>
            {d.datos.tutoriales.map((x) => (
              <li key={x.n} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                <div className="min-w-0 flex-[1_1_320px]">
                  <p className="font-semibold break-words" lang="en">{x.titulo}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
                    {x.lenguajes.map((l) => <Etiqueta key={l} azul={l === lenguaje}>{l}</Etiqueta>)}
                    {x.video && <Etiqueta>Video</Etiqueta>}
                    <span>en {sitio(x.enlace)}</span>
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="md" variant="ghost" onClick={() => abrirEnlace(x.enlace)} aria-label={`Mirar la guía: ${x.titulo}`}>Mirar <ArrowUpRight /></Button>
                  <Button size="md" variant="primary" className={cn(empezando === x.n && 'opacity-80')} disabled={empezando !== null} onClick={() => void empezar(x)}>{empezando === x.n ? 'Preparando…' : 'Empezar'}</Button>
                </div>
              </li>
            ))}
          </Lista>
        </Caja>
      )}
      <p className="text-sm text-muted-foreground">La carpeta queda en Puzel-abiertas, dentro de tu carpeta personal. La IA trabaja encerrada en ella, y el historial guarda cada paso para que puedas volver atrás.</p>
    </Hoja>
  )
}
