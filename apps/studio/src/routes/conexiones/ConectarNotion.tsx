/** Entrar en una cuenta por la página del propio servicio, y Notion: se entra con la cuenta de siempre, sin crear llaves. */
import { useEffect, useState, type ReactNode } from 'react'
import { Dicho, entrada } from '@/components/piezas-ui'
import { Button, Dialog } from '@/components/ui'
import { useT } from '@/lib/idioma'
import { pedir, textoDe } from '@/lib/taller'

export const abrirEnlace = (u: string) => (window.puzelEscritorio?.abrirEnlace ? window.puzelEscritorio.abrirEnlace(u) : void window.open(u, '_blank', 'noopener,noreferrer'))
export function Campo({ nombre, ayuda, children }: { nombre: string; ayuda?: string; children: ReactNode }) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <span className="block font-semibold">{nombre}</span>
      {ayuda && <span className="block text-sm text-muted-foreground">{ayuda}</span>}
      {children}
    </label>
  )
}

/** Abre la página del servicio y espera a que la persona termine allá. */
export function useEntrada(alConectar: (id: string) => void) {
  const t = useT()
  const [espera, setEspera] = useState('')
  const [mal, setMal] = useState('')
  useEffect(() => {
    if (!espera) return
    const r = setInterval(() => {
      void pedir<{ fin: string; problema: string; cuenta?: string }>(`/servicios/espera?id=${encodeURIComponent(espera)}`).then((x) => {
        if (x.fin === 'esperando') return
        setEspera('')
        if (x.fin === 'listo') alConectar(x.cuenta ?? '')
        else setMal(x.problema || t('cuentas.entrar.fallo'))
      }, () => {})
    }, 1500)
    return () => clearInterval(r)
  }, [espera])
  const empezar = (ruta: string, x: object) => {
    setMal('')
    void pedir<{ espera: string; url: string }>(ruta, x).then((r) => (setEspera(r.espera), abrirEnlace(r.url)), (e) => setMal(textoDe(e)))
  }
  return { espera: !!espera, mal, empezar, parar: () => setEspera('') }
}

/** Notion no pide llave: se entra con la cuenta de siempre y se eligen las páginas allá. */
export function ConectarNotion({ de, otras, alCerrar, alConectar }: { de?: { id: string; apodo: string }; otras: number; alCerrar: () => void; alConectar: (id: string) => void }) {
  const t = useT()
  const [apodo, setApodo] = useState(de?.apodo ?? (otras ? '' : 'personal'))
  const { espera, mal, empezar, parar } = useEntrada(alConectar)
  return (
    <Dialog open onClose={alCerrar} title="Notion" className="max-w-lg">
      <form className="space-y-4 px-6 pb-6" onSubmit={(e) => (e.preventDefault(), empezar('/servicios/conectar', { servicio: 'notion', apodo, ...(de ? { de: de.id } : {}) }))}>
        <p>{t('cuentas.notion.explica')}</p>
        <p className="text-muted-foreground">{t('cuentas.notion.ojo')}</p>
        {!de && <Campo nombre={t('cuentas.notion.apodo')} ayuda={t('cuentas.notion.apodo_ayuda')}><input required maxLength={30} value={apodo} onChange={(e) => setApodo(e.target.value)} className={entrada} /></Campo>}
        {mal && <Dicho>{mal}</Dicho>}
        {espera && <Dicho tono="azul" titulo={t('cuentas.entrar.esperando')}>{t('cuentas.entrar.navegador')}</Dicho>}
        <div className="flex flex-wrap justify-end gap-2">
          {espera && <Button size="md" type="button" onClick={parar}>{t('cuentas.entrar.parar')}</Button>}
          <Button size="md" variant="primary" type="submit" disabled={espera || !apodo.trim()}>{t('cuentas.notion.boton')}</Button>
        </div>
      </form>
    </Dialog>
  )
}
