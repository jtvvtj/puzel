/**
 * Las dos vistas que juntan páginas: «Revisar tu app» (árbol de lo encontrado por las cuatro revisiones, con el detalle
 * a la derecha: revisar/RevisarArbol.tsx) y «Terminar tu app» (Terminar.tsx). La dirección puede traer ?pestana=, así
 * las páginas viejas llevan directo a la revisión o la etapa que corresponde.
 */
import { type ReactNode } from 'react'
import { Dicho, ElegirApp, Espera, Hoja, SinApp, useMiApp } from '@/components/piezas-ui'
import { useT } from '@/lib/idioma'
import { type Resumen } from '@/lib/taller'
import { SinTerminar } from './paginas'
import { TerminarB } from './Terminar'
import { RevisarArbol } from './revisar/RevisarArbol'

export type PestanaRevisar = 'urgente' | 'como' | 'pruebas' | 'reglas' | 'limpio' | 'fuentes'
export type PestanaTerminar = 'obligatorio' | 'opcional' | 'internet'

/** Lo común: cuál app, si ya está hecha. */
function ConApp({ titulo, para, children }: { titulo: string; para: string; children: (a: Resumen) => ReactNode }) {
  const { app, apps, error } = useMiApp()
  if (!apps) return <Espera />
  if (!app) return error ? <Hoja titulo={titulo}><Dicho>{error}</Dicho></Hoja> : <SinApp para={para} />
  if (!app.hecha)
    return (
      <Hoja titulo={titulo} acciones={<ElegirApp />}>
        <SinTerminar app={app} />
      </Hoja>
    )
  return <div key={app.id} className="contents">{children(app)}</div>
}
// ---------------------------------------------------------------- revisar tu app (diseño B: árbol de problemas, en revisar/RevisarArbol.tsx)
export const RevisarTuAppPage = () => {
  const t = useT()
  return <ConApp titulo={t('pantalla-revisar.revisar.titulo')} para={t('pantalla-revisar.revisar.titulo_vacio')}>{(a) => <RevisarArbol a={a} />}</ConApp>
}

// ---------------------------------------------------------------- terminar tu app (diseño B: columnas por etapa, en Terminar.tsx)
export const TerminarTuAppPage = () => {
  const t = useT()
  return <ConApp titulo={t('pantalla-revisar.terminar.titulo')} para={t('pantalla-revisar.terminar.titulo_vacio')}>{(a) => <TerminarB a={a} />}</ConApp>
}
