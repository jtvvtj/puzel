/** Piezas comunes de las páginas: cargar datos (con sus tres estados), formularios que no se envían dos veces y avisos. */
import { type FormEvent, type ReactNode, useCallback, useEffect, useId, useState } from "react"
import { Link } from "react-router-dom"
import { ErrorApi, api } from "@/lib/api"

/** Datos de la API con sus estados: `const p = useDatos<{productos: Producto[]}>("/api/productos")` y luego <Estado de={p}>… */
export function useDatos<T>(ruta: string | null) {
  const [datos, setDatos] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(true)
  const recargar = useCallback(async () => {
    if (!ruta) return
    setCargando(true)
    setError(null)
    try {
      setDatos(await api<T>(ruta))
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : "Algo falló. Intenta de nuevo.")
    } finally {
      setCargando(false)
    }
  }, [ruta])
  useEffect(() => void recargar(), [recargar])
  return { datos, error, cargando, recargar, setDatos }
}
/** Muestra cargando, la falla con «Reintentar», el aviso de vacío o el contenido. */
export function Estado<T>({ de, vacio, children }: { de: ReturnType<typeof useDatos<T>>; vacio?: { si: (d: T) => boolean; texto: ReactNode }; children: (d: T) => ReactNode }) {
  if (de.error) return <div role="alert" className="rounded-lg border border-destructive/40 p-6 text-center"><p>{de.error}</p><Boton className="mt-4" onClick={() => void de.recargar()}>Reintentar</Boton></div>
  if (de.datos === null) return <p role="status" className="p-6 text-center text-muted-foreground">Cargando…</p>
  if (vacio?.si(de.datos)) return <div className="p-6 text-center text-muted-foreground">{vacio.texto}</div>
  return <>{children(de.datos)}</>
}

export const claseBoton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60"
export function Boton({ className = "", type = "button", ...p }: React.ComponentProps<"button">) {
  return <button type={type} className={`${claseBoton} ${className}`} {...p} />
}
/** Botón para lo que no se deshace: pregunta antes. */
export function BotonConfirma({ pregunta, alConfirmar, children, ...p }: Omit<React.ComponentProps<"button">, "onClick"> & { pregunta: string; alConfirmar: () => Promise<void> | void }) {
  const [ocupado, setOcupado] = useState(false)
  return (
    <Boton {...p} disabled={ocupado || p.disabled} onClick={async () => {
      if (!window.confirm(pregunta)) return
      setOcupado(true)
      try { await alConfirmar() } finally { setOcupado(false) }
    }}>{children}</Boton>
  )
}

export function Campo({ etiqueta, error, ayuda, ...p }: React.ComponentProps<"input"> & { etiqueta: string; error?: string; ayuda?: string }) {
  const id = useId()
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium">{etiqueta}</label>
      <input id={id} aria-invalid={!!error} aria-describedby={error || ayuda ? `${id}-nota` : undefined} className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 focus-visible:outline-2 focus-visible:outline-ring aria-invalid:border-destructive" {...p} />
      {(error || ayuda) && <p id={`${id}-nota`} role={error ? "alert" : undefined} className={`text-sm ${error ? "text-destructive" : "text-muted-foreground"}`}>{error ?? ayuda}</p>}
    </div>
  )
}
interface Entrada { nombre: string; etiqueta: string; tipo?: string; ayuda?: string; completar?: string; opcional?: boolean }
/**
 * Formulario completo: valida en el navegador, muestra cada error junto a su campo (también los que manda el servidor),
 * no se envía dos veces y, con `guardar`, recuerda lo escrito (nunca las claves) si la persona se va y vuelve.
 */
export function Formulario({ campos, boton, enviar, guardar, children }: { campos: Entrada[]; boton: string; enviar: (d: Record<string, string>) => Promise<ReactNode | void>; guardar?: string; children?: ReactNode }) {
  const [valores, setValores] = useState<Record<string, string>>(() => (guardar ? JSON.parse(sessionStorage.getItem(`borrador:${guardar}`) ?? "{}") : {}))
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [aviso, setAviso] = useState<ReactNode>(null)
  const [ocupado, setOcupado] = useState(false)
  async function alEnviar(e: FormEvent) {
    e.preventDefault()
    if (ocupado) return
    const malos: Record<string, string> = {}
    for (const c of campos) {
      const v = (valores[c.nombre] ?? "").trim()
      if (!v && !c.opcional) malos[c.nombre] = "Este dato es necesario."
      else if (v && c.tipo === "email" && !/^\S+@\S+\.\S+$/.test(v)) malos[c.nombre] = "Escribe un correo válido, como ana@correo.cl."
    }
    setErrores(malos)
    setAviso(null)
    if (Object.keys(malos).length) return
    setOcupado(true)
    try {
      const listo = await enviar(valores)
      if (guardar) sessionStorage.removeItem(`borrador:${guardar}`)
      if (listo) setAviso(<p role="status">{listo}</p>)
    } catch (x) {
      const err = x instanceof ErrorApi ? x : new ErrorApi(0, "error", "Algo falló. Intenta de nuevo.")
      setErrores(err.campos)
      setAviso(<p role="alert" className="text-destructive">{err.message}</p>)
    } finally {
      setOcupado(false)
    }
  }
  return (
    <form noValidate onSubmit={alEnviar} className="space-y-4">
      {campos.map((c) => (
        <Campo key={c.nombre} etiqueta={c.etiqueta} name={c.nombre} type={c.tipo ?? "text"} autoComplete={c.completar} ayuda={c.ayuda} error={errores[c.nombre]} value={valores[c.nombre] ?? ""} onChange={(e) => {
          const n = { ...valores, [c.nombre]: e.target.value }
          setValores(n)
          if (guardar) sessionStorage.setItem(`borrador:${guardar}`, JSON.stringify(Object.fromEntries(Object.entries(n).filter(([k]) => campos.find((x) => x.nombre === k)?.tipo !== "password"))))
        }} />
      ))}
      {aviso}
      <Boton type="submit" disabled={ocupado} className="w-full">{ocupado ? "Enviando…" : boton}</Boton>
      {children}
    </form>
  )
}
export function Tarjeta({ titulo, children }: { titulo: string; children: ReactNode }) {
  return <main className="mx-auto w-full max-w-md px-4 py-12"><h1 className="mb-6 text-2xl font-semibold">{titulo}</h1>{children}</main>
}
export const Enlace = (p: React.ComponentProps<typeof Link>) => <Link className="underline underline-offset-4" {...p} />
export function NoExiste() {
  return <Tarjeta titulo="Esta página no existe"><p className="mb-6">Puede que el enlace esté mal escrito o que la página ya no esté.</p><Link to="/" className={claseBoton}>Volver al inicio</Link></Tarjeta>
}
