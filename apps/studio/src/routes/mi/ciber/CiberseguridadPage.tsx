/**
 * «Ciberseguridad», las cuatro pestañas del artefacto: Reglas → Preparar el ataque → Ataque en vivo → Informe.
 * El molde es el mismo de routes/mi/vistas.tsx (ConApp): sin app, un aviso; sin terminar, lo que falta; lista, la página.
 * La pestaña va en ?pestana= (como /mi/revisar), así se puede llegar directo al informe o al ataque en vivo.
 */
import '@fontsource-variable/jetbrains-mono'
import { type ReactNode } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { Dicho, ElegirApp, Espera, Hoja, SinApp, useMiApp } from '@/components/piezas-ui'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import type { Resumen } from '@/lib/taller'
import { SinTerminar } from '@/routes/mi/paginas'
import { EnVivo } from './EnVivo'
import { Informe } from './Informe'
import { Preparar } from './Preparar'
import { Reglas } from './Reglas'

export type PestanaCiber = 'reglas' | 'preparar' | 'envivo' | 'informe'
const PESTANAS: PestanaCiber[] = ['reglas', 'preparar', 'envivo', 'informe']

/** Lo común: cuál app, si ya está hecha. */
function ConApp({ titulo, para, children }: { titulo: string; para: string; children: (a: Resumen) => ReactNode }) {
  const { app, apps, error } = useMiApp()
  if (!apps) return <Espera />
  if (!app) return error ? <Hoja titulo={titulo}><Dicho>{error}</Dicho></Hoja> : <SinApp para={para} />
  if (!app.hecha)
    return (
      <Hoja titulo={titulo}>
        <SinTerminar app={app} />
      </Hoja>
    )
  return <div key={app.id} className="contents">{children(app)}</div>
}

export function CiberseguridadPage() {
  const t = useT()
  return (
    <ConApp titulo={t('pantalla-ciber.marco.titulo')} para={t('pantalla-ciber.marco.sin_app')}>
      {(a) => <Ciber a={a} />}
    </ConApp>
  )
}

function Ciber({ a }: { a: Resumen }) {
  const t = useT()
  const { pestana } = useSearch({ strict: false }) as { pestana?: string }
  const ir = useNavigate()
  const cual: PestanaCiber = PESTANAS.includes(pestana as PestanaCiber) ? (pestana as PestanaCiber) : 'reglas'
  const irA = (p: PestanaCiber) => p === cual || ir({ to: '/mi/ciberseguridad', search: { pestana: p }, replace: true })

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[1180px] px-4 pt-6 pb-9 text-[15px] sm:px-8">
        {/* en el programa la app se elige arriba, en la barra de la ventana */}
        {!window.puzelEscritorio && <div className="mb-4 empty:hidden"><ElegirApp /></div>}
        <nav aria-label={t('pantalla-ciber.pasos.aria')} className="mb-6 flex flex-wrap gap-1">
          {PESTANAS.map((p) => (
            <button
              key={p}
              type="button"
              aria-current={p === cual ? 'page' : undefined}
              onClick={() => irA(p)}
              className={cn(
                'inline-flex min-h-[44px] cursor-pointer items-center rounded-lg px-4 font-semibold whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring',
                p === cual ? 'bg-[var(--boton-gris)] text-foreground' : 'bg-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {t(`pantalla-ciber.pasos.${p}`)}
            </button>
          ))}
        </nav>
        {cual === 'reglas' && <Reglas a={a} alIr={irA} />}
        {cual === 'preparar' && <Preparar a={a} alIr={irA} />}
        {cual === 'envivo' && <EnVivo a={a} alIr={irA} />}
        {cual === 'informe' && <Informe a={a} alIr={irA} />}
      </div>
    </div>
  )
}
