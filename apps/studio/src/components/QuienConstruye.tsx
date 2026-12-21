/** Elegir la IA que trabaja, diciendo qué significa en plata. */
import { ElegirModelo } from '@/components/ElegirModelo'
import type { Opciones } from '@/lib/taller'

export type Quien = Opciones['constructores'][number]
export const COBRO = (q: Quien) => (q.modelo.endsWith('-free') ? 'Gratis. Puede acabarse a la mitad: guardo lo hecho y te aviso.' : q.modelo.startsWith('opencode-go/') ? 'Se descuenta de tu plan OpenCode Go. No es un cobro aparte.' : 'Se descuenta de tu cuenta de Claude.')
export function QuienConstruye({ quienes, valor, alElegir, leyenda = '¿Qué IA la construye?' }: { quienes: Quien[]; valor: string; alElegir: (modelo: string) => void; leyenda?: string }) {
  const q = quienes.find((x) => x.modelo === valor)
  return (
    <div className="min-w-0">
      <label htmlFor="quien-construye" className="text-base font-semibold">{leyenda}</label>
      <div className="mt-2.5 max-w-md">
        <ElegirModelo id="quien-construye" opciones={quienes} valor={valor} alElegir={(x) => alElegir(x.modelo)} />
      </div>
      {q && <p className="mt-2.5 text-sm text-muted-foreground">{COBRO(q)}</p>}
    </div>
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
