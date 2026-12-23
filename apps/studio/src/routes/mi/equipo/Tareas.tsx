/** Las tareas del trabajo y en qué va cada una. Con las IA en pausa, la persona puede tomar una, cambiarla o darla por buena. */
import { useState } from 'react'
import { Etiqueta, Punto } from '@/components/piezas-ui'
import { Button } from '@/components/ui'
import { borrador, completa, type Borrador, type Equipo, type Tarea } from '@/lib/dos-ia'
import { useT } from '@/lib/idioma'
import { CabezaSe, SECCION } from '../ciber/comunes'
import { CamposTarea } from './ListaPlan'

const punto = (t: Tarea) => (t.estado === 'aprobada' || t.estado === 'sin_revisar' ? 'listo' : t.estado === 'en_curso' ? 'ahora' : t.estado === 'devuelta' ? 'mal' : 'falta')

function Una({ e, x, ocupado, pedir }: { e: Equipo; x: Tarea; ocupado: boolean; pedir: (que: string, cuerpo: object) => Promise<boolean> }) {
  const t = useT()
  const [abierta, abrir] = useState(false)
  const [edita, editar] = useState<Borrador | null>(null)
  const falta = x.estado === 'por_hacer' || x.estado === 'devuelta'
  const hecha = x.estado === 'aprobada' || x.estado === 'sin_revisar'
  // quién la dejó como está: el último que trabajó en ella de verdad
  const hizo = x.intentos.findLast((i) => i.final === 'bien' && i.que !== 'revisar')
  const estado = x.mia ? 'tuya' : x.porPersona ? 'por_ti' : x.estado
  const activo = e.estado === 'pausada' || e.estado === 'esperando'
  const marcar = (como: string, mas = {}) => void pedir('marcar', { tarea: x.id, como, ...mas })
  return (
    <li className="rounded-lg bg-[var(--campo)] p-3.5">
      <div className="flex items-start gap-3">
        <Punto estado={x.mia ? 'ahora' : punto(x)} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <strong className="min-w-0 break-words">{x.titulo}</strong>
            {x.delicada && <Etiqueta>{t('pantalla-equipo.tarea.delicada')}</Etiqueta>}
          </div>
          <div className="text-sm text-muted-foreground">
            {t(`pantalla-equipo.tarea.estado.${estado}`)}
            {hizo && !x.porPersona && ` · ${t('pantalla-equipo.tarea.la_hizo', { nombre: e[hizo.quien].nombre })}`}
            {falta && x.delicada && !x.mia && !e.opciones.delicadasConB && ` · ${t('pantalla-equipo.tarea.espera_principal')}`}
          </div>
          {x.estado === 'devuelta' && x.devuelta && <p className="mt-1 text-sm break-words">{x.devuelta}</p>}
        </div>
        <Button variant="ghost" aria-expanded={abierta} onClick={() => abrir((v) => !v)}>{t(abierta ? 'pantalla-equipo.tarea.menos' : 'pantalla-equipo.tarea.mas')}</Button>
      </div>
      {abierta && !edita && (
        <dl className="mt-3 grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[150px_minmax(0,1fr)] sm:pl-9">
          {([['que', x.que], ['comoSeSabe', x.comoSeSabe], ['noTocar', x.noTocar.join(', ')], ['archivos', x.archivos.join(', ')]] as const).filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{t(`pantalla-equipo.tarea.${k}`)}</dt>
              <dd className="break-words">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {edita && (
        <form
          className="mt-3 sm:pl-9"
          onSubmit={(ev) => {
            ev.preventDefault()
            void pedir('cambiar', { tarea: x.id, ...edita }).then((bien) => bien && editar(null))
          }}
        >
          <CamposTarea b={edita} alCambiar={editar} />
          <div className="mt-3 flex gap-2">
            <Button type="submit" variant="primary" disabled={ocupado || !completa(edita)}>{t('pantalla-equipo.tarea.guardar')}</Button>
            <Button onClick={() => editar(null)}>{t('pantalla-equipo.tarea.cancelar')}</Button>
          </div>
        </form>
      )}
      {activo && !e.andando && !edita && (
        <div className="mt-3 flex flex-wrap gap-2 sm:pl-9">
          {x.mia && (
            <>
              <Button variant="primary" disabled={ocupado} onClick={() => marcar('aprobada')}>{t('pantalla-equipo.tarea.ya_la_hice')}</Button>
              <Button disabled={ocupado} onClick={() => marcar('por_hacer')}>{t('pantalla-equipo.tarea.que_la_hagan')}</Button>
            </>
          )}
          {falta && !x.mia && (
            <>
              <Button disabled={ocupado} onClick={() => editar(borrador([x])[0]!)}>{t('pantalla-equipo.tarea.cambiar')}</Button>
              <Button disabled={ocupado} onClick={() => marcar('mia')}>{t('pantalla-equipo.tarea.la_hago_yo')}</Button>
              {x.delicada && !e.opciones.delicadasConB && <Button disabled={ocupado} onClick={() => marcar('por_hacer', { delicada: false })}>{t('pantalla-equipo.tarea.que_la_haga_b')}</Button>}
            </>
          )}
          {x.estado === 'sin_revisar' && <Button disabled={ocupado} onClick={() => marcar('aprobada')}>{t('pantalla-equipo.tarea.dar_por_buena')}</Button>}
          {hecha && <Button disabled={ocupado} onClick={() => marcar('por_hacer')}>{t('pantalla-equipo.tarea.otra_vez')}</Button>}
        </div>
      )}
    </li>
  )
}

export function Tareas({ e, ocupado, pedir }: { e: Equipo; ocupado: boolean; pedir: (que: string, cuerpo: object) => Promise<boolean> }) {
  const t = useT()
  if (!e.tareas.length) return null
  return (
    <section className={SECCION}>
      <CabezaSe titulo={t('pantalla-equipo.tareas.titulo')} nota={e.porRevisar ? t('pantalla-equipo.tareas.por_revisar', { n: e.porRevisar }) : undefined} />
      {e.andando && <p className="mb-3 text-sm text-muted-foreground">{t('pantalla-equipo.tareas.pausa_primero')}</p>}
      <ol className="flex flex-col gap-2.5">
        {e.tareas.map((x) => <Una key={x.id} e={e} x={x} ocupado={ocupado} pedir={pedir} />)}
      </ol>
    </section>
  )
}
