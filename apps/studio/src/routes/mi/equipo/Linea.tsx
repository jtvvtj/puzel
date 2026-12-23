/** Qué ha pasado: cada turno de cada IA, con lo que midió Puzel (no lo que ella dijo). Lo último, arriba. */
import { useState } from 'react'
import { LogoIA } from '@/components/ElegirModelo'
import { Loader2 } from '@/components/icons'
import { Button } from '@/components/ui'
import { cn } from '@/lib/cn'
import { hora, linea, type Equipo, type Papel, type Que } from '@/lib/dos-ia'
import { enumerar, locale, useT } from '@/lib/idioma'
import { CabezaSe, SECCION } from '../ciber/comunes'

/** Las notas de estos vienen de la compilación o de la revisión; las demás son instrucciones para la IA. */
const CON_NOTA = ['no_compila', 'empeora', 'falla']
const POCOS = 8

export function Linea({ e }: { e: Equipo }) {
  const t = useT()
  const [todos, verTodos] = useState(false)
  const loc = locale()
  const ahora = Date.now()
  const hechos = linea(e)
  if (!hechos.length && !e.enCurso) return null
  const quien = (p: Papel) => <><LogoIA agente={e[p].agente} /><strong className="min-w-0 break-words">{e[p].nombre}</strong></>
  const que = (q: Que, titulos: string[], ya = '') => (titulos.length > 1 ? t(`pantalla-equipo.linea.${ya}revisar_varias`, { n: titulos.length, lista: enumerar(titulos) }) : t(`pantalla-equipo.linea.${ya}${q}`, { tarea: titulos[0] ?? '' }))
  const deAhora = e.enCurso ? e.tareas.filter((x) => x.id === e.enCurso!.tarea || e.enCurso!.tareas?.includes(x.id)).map((x) => x.titulo) : []
  return (
    <section className={SECCION}>
      <CabezaSe titulo={t('pantalla-equipo.linea.titulo')} />
      <ol className="flex flex-col gap-4" aria-live="polite">
        {e.andando && e.enCurso && (
          <li className="rounded-lg bg-ring/10 p-3.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5"><Loader2 className="size-4 shrink-0 text-enlace motion-safe:animate-spin" aria-hidden />{quien(e.enCurso.quien)}<span className="ml-auto text-sm text-muted-foreground">{t('pantalla-equipo.linea.desde', { hora: hora(e.enCurso.empezo, ahora, loc) })}</span></div>
            <p className="mt-1 break-words">{que(e.enCurso.que, deAhora)}</p>
            {e.ahora && <p className="mt-0.5 text-sm break-words text-muted-foreground">{e.ahora}</p>}
          </li>
        )}
        {hechos.slice(0, todos ? undefined : POCOS).map((i) => {
          const bien = i.final === 'bien'
          const nota = i.que === 'revisar' ? (bien ? i.nota : '') : CON_NOTA.includes(i.final) ? i.nota : ''
          return (
            <li key={`${i.empezo}-${i.que}`} className="min-w-0 px-3.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">{quien(i.quien)}<span className="ml-auto text-sm text-muted-foreground">{t('pantalla-equipo.linea.cuando', { hora: hora(i.termino, ahora, loc), n: Math.max(1, Math.round((i.termino - i.empezo) / 60_000)) })}</span></div>
              <p className="mt-0.5 break-words">{que(i.que, i.titulos, 'ya_')}</p>
              <p className={cn('text-sm', bien ? 'text-muted-foreground' : 'text-aviso')}>
                {i.que === 'planificar' && bien ? t('pantalla-equipo.linea.plan_listo') : i.que === 'revisar' && bien ? t('pantalla-equipo.linea.revision_lista') : i.resultado}
                {!!i.archivos.length && ` · ${t('pantalla-equipo.linea.archivos', { n: i.archivos.length })}`}
              </p>
              {nota && (
                <details className="mt-1 text-sm">
                  <summary className="cursor-pointer rounded text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">{t(i.que === 'revisar' ? 'pantalla-equipo.linea.que_dijo' : 'pantalla-equipo.linea.detalle')}</summary>
                  <p className="mt-1.5 max-h-60 overflow-y-auto rounded-md bg-[var(--campo)] p-3 break-words whitespace-pre-wrap">{nota}</p>
                </details>
              )}
            </li>
          )
        })}
      </ol>
      {!todos && hechos.length > POCOS && <Button size="md" className="mt-4" onClick={() => verTodos(true)}>{t('pantalla-equipo.linea.todos', { n: hechos.length })}</Button>}
    </section>
  )
}
