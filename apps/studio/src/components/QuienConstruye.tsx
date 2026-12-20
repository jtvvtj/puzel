/** Elegir la IA que trabaja, diciendo qué significa en plata. */
import { cn } from '@/lib/cn'
import type { Opciones } from '@/lib/taller'

export type Quien = Opciones['constructores'][number]
export const COBRO = (q: Quien) => (q.modelo.endsWith('-free') ? 'Gratis. Puede acabarse a la mitad: guardo lo hecho y te aviso.' : q.modelo.startsWith('opencode-go/') ? 'Se descuenta de tu plan OpenCode Go. No es un cobro aparte.' : 'Se descuenta de tu cuenta de Claude.')
export function QuienConstruye({ quienes, valor, alElegir, leyenda = '¿Qué IA la construye?' }: { quienes: Quien[]; valor: string; alElegir: (modelo: string) => void; leyenda?: string }) {
  const q = quienes.find((x) => x.modelo === valor)
  return (
    <fieldset className="min-w-0">
      <legend className="text-base font-semibold">{leyenda}</legend>
      <div className="mt-2.5 grid gap-1">
        {quienes.map((x) => (
          <label key={x.modelo} className={cn('flex cursor-pointer items-center gap-3 rounded-[9px] border px-3.5 py-2.5 has-focus-visible:ring-2 has-focus-visible:ring-ring', x.modelo === valor ? 'border-ring bg-accent' : 'border-transparent hover:bg-accent/60')}>
            <input type="radio" name="quien" className="sr-only" checked={x.modelo === valor} onChange={() => alElegir(x.modelo)} />
            <span className={cn('grid size-[18px] shrink-0 place-items-center rounded-full border', x.modelo === valor ? 'border-ring' : 'border-input')}>{x.modelo === valor && <span className="size-2 rounded-full bg-ring" />}</span>
            <span className="min-w-0 flex-1 font-medium">{x.titulo}</span>
            <span className="text-sm text-muted-foreground">{x.programa}</span>
          </label>
        ))}
      </div>
      {q && <p className="mt-2.5 text-sm text-muted-foreground">{COBRO(q)}</p>}
    </fieldset>
  )
}
export const SinAsistente = () => (
  <div>
    <p>Falta instalar un asistente. El más simple es OpenCode, que tiene opciones gratis.</p>
    <a className="pz-azul mt-4 inline-flex h-11 items-center rounded-lg px-4 font-medium" href="https://opencode.ai" target="_blank" rel="noreferrer">
      Ir a OpenCode
    </a>
  </div>
)
