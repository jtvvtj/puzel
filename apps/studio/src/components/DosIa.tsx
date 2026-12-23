/**
 * «Trabajar con dos IA»: la opción (apagada de inicio) y lo que se elige con ella. Va en «Crear», al pedir un cambio, en
 * «Seguir» y en la página «Dos IA». La principal se elige donde siempre; aquí, la de repuesto y las condiciones.
 */
import { useId, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ElegirModelo } from '@/components/ElegirModelo'
import { COBRO } from '@/components/QuienConstruye'
import { Selector } from '@/components/Selector'
import { hayEscritorio } from '@/escritorio/conexion'
import { cn } from '@/lib/cn'
import { deOtroCupo, FORMAS, propuesta, topes, type Forma, type Quien } from '@/lib/dos-ia'
import { locale, useT } from '@/lib/idioma'
import type { Opciones } from '@/lib/taller'

/** Lo elegido, y cómo se le pide al motor. `a`: el modelo de la principal. */
export function useDosIa(op: Pick<Opciones, 'constructores' | 'tope'> | null, a: string) {
  const [si, ponerSi] = useState(false)
  const [elegida, ponerB] = useState('')
  const [forma, ponerForma] = useState<Forma>('rotacion')
  const [tope, ponerTope] = useState<number | null>(null)
  const [espera, ponerEspera] = useState<boolean | null>(null)
  // si se turnan, la otra trabaja sin que nadie mire hasta que vuelva la principal; si una piensa, lo revisa apenas termina
  const esperaDelicado = espera ?? forma === 'rotacion'
  const [retomarSola, ponerRetomar] = useState(true)
  const quienes = op?.constructores ?? []
  const principal = quienes.find((q) => q.modelo === a)
  const otras = deOtroCupo(quienes, principal)
  // al cambiar la principal, la de repuesto puede quedar gastando del mismo cupo: se propone otra
  const b = otras.find((q) => q.modelo === elegida) ?? propuesta(otras, principal)
  const ia = (q: Quien) => ({ agente: q.agente, modelo: q.modelo })
  const suTope = tope ?? op?.tope ?? 0.5
  return {
    si, ponerSi, forma, ponerForma, principal, otras, b, ponerB, tope: suTope, ponerTope, elDeSiempre: op?.tope ?? 0.5, esperaDelicado, ponerEspera, retomarSola, ponerRetomar,
    /** null: falta elegir una de las dos */
    cuerpo: principal && b ? { forma, a: ia(principal), b: ia(b), tope: suTope, delicadasConB: !esperaDelicado, retomarSola } : null,
  }
}
export type DosIaElegido = ReturnType<typeof useDosIa>

const Marca = ({ id, si, alCambiar, titulo, detalle }: { id: string; si: boolean; alCambiar: (x: boolean) => void; titulo: string; detalle?: string }) => (
  <label htmlFor={id} className="flex cursor-pointer items-start gap-3">
    <input id={id} type="checkbox" className="puzel-check mt-0.5 !size-5 shrink-0" checked={si} onChange={(e) => alCambiar(e.target.checked)} />
    <span className="min-w-0">
      <span className="block font-medium">{titulo}</span>
      {detalle && <span className="block text-sm text-muted-foreground">{detalle}</span>}
    </span>
  </label>
)

/** Lo que conviene saber antes de partir, sin letra chica. */
export function LoHonesto() {
  const t = useT()
  return (
    <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
      {['codigo', 'cuentas', 'tope', hayEscritorio() ? 'encendido' : 'encendido_web'].map((k) => <li key={k}>{t(`pantalla-equipo.saber.${k}`)}</li>)}
    </ul>
  )
}

/** La de repuesto, el tope y las condiciones. */
export function CamposDosIa({ d }: { d: DosIaElegido }) {
  const t = useT()
  const id = useId()
  if (!d.otras.length)
    return (
      <p className="text-sm text-aviso" role="status">
        {t('pantalla-equipo.elegir.falta_otra')} <Link to="/conectar" className="font-medium text-enlace underline underline-offset-2">{t('pantalla-equipo.elegir.conectar')}</Link>
      </p>
    )
  const plata = new Intl.NumberFormat(locale(), { maximumFractionDigits: 2 })
  return (
    <div className="space-y-4">
      {FORMAS.length > 1 && (
        <fieldset>
          <legend className="mb-1.5 text-sm text-muted-foreground">{t('pantalla-equipo.forma.titulo')}</legend>
          <div className="grid gap-2">
            {FORMAS.map((f) => (
              <label key={f} className={cn('cursor-pointer rounded-lg px-3.5 py-2.5 has-focus-visible:ring-2 has-focus-visible:ring-ring', d.forma === f ? 'bg-[var(--boton)] text-white' : 'bg-[var(--campo)] hover:bg-[var(--boton-gris-encima)]')}>
                <input type="radio" name={`${id}-forma`} className="sr-only" checked={d.forma === f} onChange={() => d.ponerForma(f)} />
                <span className="block font-medium">{t(`pantalla-equipo.forma.${f}`)}</span>
                <span className={cn('block text-sm', d.forma !== f && 'text-muted-foreground')}>{t(`pantalla-equipo.forma.${f}_d`)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div>
        <label htmlFor={`${id}-b`} className="mb-1.5 block text-sm text-muted-foreground">{t(`pantalla-equipo.elegir.b.${d.forma}`)}</label>
        <ElegirModelo id={`${id}-b`} opciones={d.otras} valor={d.b?.modelo ?? ''} alElegir={(q) => d.ponerB(q.modelo)} />
        {d.b && <p className="mt-1.5 text-sm text-muted-foreground">{COBRO(d.b)}</p>}
      </div>
      <div>
        <label htmlFor={`${id}-tope`} className="mb-1.5 block text-sm text-muted-foreground">{t('pantalla-equipo.elegir.tope')}</label>
        <Selector id={`${id}-tope`} tamano="grande" estilo="campo" className="w-full" valor={String(d.tope)} onCambio={(x) => d.ponerTope(Number(x))} opciones={topes(d.elDeSiempre).map((n) => ({ valor: String(n), texto: t('pantalla-equipo.elegir.usd', { n: plata.format(n) }) }))} buscador={false} />
        <p className="mt-1.5 text-sm text-muted-foreground">{t('pantalla-equipo.elegir.tope_d')}</p>
      </div>
      <Marca id={`${id}-delicado`} si={d.esperaDelicado} alCambiar={d.ponerEspera} titulo={t(`pantalla-equipo.elegir.delicado.${d.forma}`)} detalle={t(`pantalla-equipo.elegir.delicado_d.${d.forma}`)} />
      <Marca id={`${id}-sola`} si={d.retomarSola} alCambiar={d.ponerRetomar} titulo={t('pantalla-equipo.elegir.sola')} detalle={t('pantalla-equipo.elegir.sola_d')} />
    </div>
  )
}

/** La opción, y lo demás solo si se prende. */
export function OpcionDosIa({ d, className }: { d: DosIaElegido; className?: string }) {
  const t = useT()
  const id = useId()
  return (
    <div className={cn('space-y-4 rounded-lg bg-background p-4 text-left text-[15px]', className)}>
      <Marca id={id} si={d.si} alCambiar={d.ponerSi} titulo={t('pantalla-equipo.opcion.titulo')} detalle={t('pantalla-equipo.opcion.detalle')} />
      {d.si && (
        <>
          <CamposDosIa d={d} />
          <LoHonesto />
        </>
      )}
    </div>
  )
}
