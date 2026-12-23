/** La lista que propone la principal: la persona la mira, la cambia si quiere, y recién ahí empiezan. */
import { useId, useState } from 'react'
import { ArrowUp, Pencil, Plus, Trash2 } from '@/components/icons'
import { entrada, Etiqueta } from '@/components/piezas-ui'
import { Button } from '@/components/ui'
import { cn } from '@/lib/cn'
import { agregar, completa, puedeSubir, quitar, subir, type Borrador } from '@/lib/dos-ia'
import { useT } from '@/lib/idioma'
import { SECCION } from '../ciber/comunes'

/** Lo que dice una tarea, para cambiarlo. Lo usan la lista de antes de empezar y las tareas que faltan. */
export function CamposTarea({ b, alCambiar }: { b: Borrador; alCambiar: (b: Borrador) => void }) {
  const t = useT()
  const id = useId()
  const texto = (k: 'titulo' | 'que' | 'comoSeSabe', filas: number, largo: number) => (
    <div>
      <label htmlFor={`${id}-${k}`} className="mb-1 block text-sm text-muted-foreground">{t(`pantalla-equipo.tarea.${k}`)}</label>
      {filas > 1 ? (
        <textarea id={`${id}-${k}`} rows={filas} maxLength={largo} className={cn(entrada, 'resize-y !text-[15px]')} value={b[k]} onChange={(e) => alCambiar({ ...b, [k]: e.target.value })} />
      ) : (
        <input id={`${id}-${k}`} maxLength={largo} className={cn(entrada, '!text-[15px]')} value={b[k]} onChange={(e) => alCambiar({ ...b, [k]: e.target.value })} />
      )}
    </div>
  )
  return (
    <div className="space-y-3 rounded-lg bg-card p-3.5">
      {texto('titulo', 1, 120)}
      {texto('que', 3, 3000)}
      {texto('comoSeSabe', 2, 1000)}
      <div>
        <label htmlFor={`${id}-no`} className="mb-1 block text-sm text-muted-foreground">{t('pantalla-equipo.tarea.noTocar')} {t('pantalla-equipo.tarea.por_renglon')}</label>
        <textarea id={`${id}-no`} rows={2} spellCheck={false} className={cn(entrada, 'resize-y font-mono !text-sm')} value={b.noTocar.join('\n')} onChange={(e) => alCambiar({ ...b, noTocar: e.target.value ? e.target.value.split('\n') : [] })} />
      </div>
      <label className="flex cursor-pointer items-center gap-3">
        <input type="checkbox" className="puzel-check !size-5" checked={b.delicada} onChange={(e) => alCambiar({ ...b, delicada: e.target.checked })} />
        {t('pantalla-equipo.tarea.es_delicada')}
      </label>
    </div>
  )
}

/** Con resumen, las instrucciones que de verdad recibe la otra IA quedan a un clic. */
function Encargo({ b }: { b: Borrador }) {
  const t = useT()
  const resto = (
    <>
      {b.comoSeSabe && <p className="mt-1.5 break-words whitespace-pre-wrap"><span className="font-medium">{t('pantalla-equipo.tarea.comoSeSabe')}:</span> {b.comoSeSabe}</p>}
      {!!b.noTocar.length && <p className="mt-1.5 break-words"><span className="font-medium">{t('pantalla-equipo.tarea.noTocar')}:</span> {b.noTocar.join(', ')}</p>}
    </>
  )
  if (!b.resumen) return <div className="mt-0.5 text-sm text-muted-foreground"><p className="break-words">{b.que}</p>{resto}</div>
  return (
    <>
      <p className="mt-0.5 text-sm break-words text-muted-foreground">{b.resumen}</p>
      <details className="mt-1 text-sm text-muted-foreground">
        <summary className="cursor-pointer">{t('pantalla-equipo.tarea.instrucciones')}</summary>
        <p className="mt-1.5 break-words whitespace-pre-wrap">{b.que}</p>
        {resto}
      </details>
    </>
  )
}

export function ListaPlan({ lista, alCambiar }: { lista: Borrador[]; alCambiar: (bs: Borrador[]) => void }) {
  const t = useT()
  const [abierta, abrir] = useState<number | null>(null)
  const una = (b: Borrador) => alCambiar(lista.map((x) => (x.clave !== b.clave ? x : b.que === x.que ? b : { ...b, resumen: undefined })))
  return (
    <section className={SECCION}>
      <ol className="flex flex-col gap-2.5">
        {lista.map((b, i) => (
          <li key={b.clave} className="rounded-lg bg-[var(--campo)] p-3.5">
            <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
              <span className="w-6 shrink-0 pt-0.5 text-muted-foreground tabular-nums">{i + 1}</span>
              <div className="min-w-0 flex-[1_1_170px]">
                <div className="flex flex-wrap items-center gap-2"><strong className="break-words">{b.titulo || t('pantalla-equipo.tarea.nueva')}</strong>{b.delicada && <Etiqueta>{t('pantalla-equipo.tarea.delicada')}</Etiqueta>}</div>
                {!!b.necesita.length && <p className="mt-0.5 text-sm text-muted-foreground">{t('pantalla-equipo.tarea.despues_de', { lista: b.necesita.map((n) => lista.findIndex((x) => x.clave === n) + 1).join(', ') })}</p>}
                {!completa(b) && <p className="mt-0.5 text-sm text-aviso">{t('pantalla-equipo.tarea.falta')}</p>}
              </div>
              <div className="ml-auto flex gap-1">
                <Button variant="ghost" size="icon-sm" disabled={!puedeSubir(lista, i)} aria-label={t('pantalla-equipo.tarea.subir', { n: i + 1 })} title={t('pantalla-equipo.tarea.subir', { n: i + 1 })} onClick={() => alCambiar(subir(lista, i))}><ArrowUp /></Button>
                <Button variant="ghost" size="icon-sm" aria-expanded={abierta === b.clave} aria-label={t('pantalla-equipo.tarea.cambiar_n', { n: i + 1 })} title={t('pantalla-equipo.tarea.cambiar_n', { n: i + 1 })} onClick={() => abrir(abierta === b.clave ? null : b.clave)}><Pencil /></Button>
                <Button variant="ghost" size="icon-sm" disabled={lista.length < 2} aria-label={t('pantalla-equipo.tarea.quitar', { n: i + 1 })} title={t('pantalla-equipo.tarea.quitar', { n: i + 1 })} onClick={() => alCambiar(quitar(lista, b.clave))}><Trash2 /></Button>
              </div>
            </div>
            {abierta !== b.clave && <div className="mt-1 sm:pl-9"><Encargo b={b} /></div>}
            {abierta === b.clave && <div className="mt-3 sm:pl-9"><CamposTarea b={b} alCambiar={una} /><Button className="mt-3" onClick={() => abrir(null)}>{t('pantalla-equipo.tarea.listo')}</Button></div>}
          </li>
        ))}
      </ol>
      {/* el motor acepta hasta 20 */}
      {lista.length < 20 && <Button size="md" className="mt-3" onClick={() => { const n = agregar(lista); alCambiar(n); abrir(n.at(-1)!.clave) }}><Plus /> {t('pantalla-equipo.tarea.agregar')}</Button>}
    </section>
  )
}
