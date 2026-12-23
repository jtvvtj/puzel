/** Elegir la IA que trabaja, diciendo qué significa en plata. */
import { ElegirModelo } from '@/components/ElegirModelo'
import { t as tr, useT } from '@/lib/idioma'
import type { Opciones } from '@/lib/taller'

export type Quien = Opciones['constructores'][number]
export const COBRO = (q: Quien) => (q.modelo.startsWith('local/') ? tr('ia-local.cobro') : q.modelo.endsWith('-free') ? tr('pantalla-resto-2.quien.cobro.gratis') : q.modelo.startsWith('opencode-go/') ? tr('pantalla-resto-2.quien.cobro.opencode_go') : q.agente === 'codex' ? tr('pantalla-resto-2.quien.cobro.codex') : tr('pantalla-resto-2.quien.cobro.claude'))
export function QuienConstruye({ quienes, valor, alElegir, leyenda = tr('pantalla-resto-2.quien.leyenda') }: { quienes: Quien[]; valor: string; alElegir: (modelo: string) => void; leyenda?: string }) {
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
export const SinAsistente = () => {
  const t = useT()
  return (
    <div>
      <p>{t('pantalla-resto-2.quien.sin_asistente')}</p>
      <a className="pz-azul mt-4 inline-flex h-11 items-center rounded-lg px-4 font-medium" href="https://opencode.ai" target="_blank" rel="noreferrer">
        {t('pantalla-resto-2.quien.ir_a_opencode')}
      </a>
    </div>
  )
}
