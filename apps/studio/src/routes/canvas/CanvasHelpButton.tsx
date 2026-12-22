/**
 * Botón «Ayuda» del canvas. Abre el centro de ayuda (video guiado, tour, atajos y preguntas) o el tour sobre la
 * pantalla real; ambos se descargan recién al usarlos. Hasta la primera vez que se abre, un punto lo destaca.
 */
import { lazy, Suspense, useState } from 'react'
import { HelpCircle } from '@/components/icons'
import { Button } from '@/components/ui'
import { useT } from '@/lib/idioma'

const HelpCenter = lazy(() => import('./help/HelpCenter'))
const Tour = lazy(() => import('./help/Tour'))
const SEEN = 'puzel-canvas-help-seen'

const wasSeen = () => {
  try {
    return localStorage.getItem(SEEN) === '1'
  } catch {
    return true
  }
}

export function CanvasHelpButton() {
  const t = useT()
  const [mode, setMode] = useState<null | 'center' | 'tour'>(null)
  const [seen, setSeen] = useState(wasSeen)
  const open = () => {
    setMode('center')
    if (!seen) {
      setSeen(true)
      try {
        localStorage.setItem(SEEN, '1')
      } catch {}
    }
  }
  const close = () => setMode(null)
  return (
    <>
      <Button size="sm" variant="ghost" onClick={open} title={t('pantalla-lienzo.ayuda.como_usar')} data-testid="canvas-help" className="relative">
        <HelpCircle size={14} /> {t('pantalla-lienzo.comun.ayuda')}
        {!seen && (
          <span className="absolute top-1 right-1 flex size-2" aria-hidden>
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-primary" />
          </span>
        )}
      </Button>
      <Suspense fallback={null}>
        {mode === 'center' && <HelpCenter onClose={close} onTour={() => setMode('tour')} />}
        {mode === 'tour' && <Tour onClose={close} onVideo={() => setMode('center')} />}
      </Suspense>
    </>
  )
}
