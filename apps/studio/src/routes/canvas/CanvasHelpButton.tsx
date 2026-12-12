/**
 * Botón «Ayuda» del canvas. El tutorial (con motion) se descarga recién al abrirlo. Hasta la primera vez que se abre,
 * un punto lo destaca para que se note.
 */
import { lazy, Suspense, useState } from 'react'
import { HelpCircle } from '@/components/icons'
import { Button } from '@/components/ui'

const CanvasHelp = lazy(() => import('./CanvasHelp'))
const SEEN = 'tgh-canvas-help-seen'

const wasSeen = () => {
  try {
    return localStorage.getItem(SEEN) === '1'
  } catch {
    return true
  }
}

export function CanvasHelpButton() {
  const [open, setOpen] = useState(false)
  const [seen, setSeen] = useState(wasSeen)
  const show = () => {
    setOpen(true)
    if (!seen) {
      setSeen(true)
      try {
        localStorage.setItem(SEEN, '1')
      } catch {}
    }
  }
  return (
    <>
      <Button size="sm" variant="ghost" onClick={show} title="Cómo usar el canvas" data-testid="canvas-help" className="relative">
        <HelpCircle size={14} /> Ayuda
        {!seen && (
          <span className="absolute top-1 right-1 flex size-2" aria-hidden>
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-primary" />
          </span>
        )}
      </Button>
      {open && (
        <Suspense fallback={null}>
          <CanvasHelp open={open} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  )
}
