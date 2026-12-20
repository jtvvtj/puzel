/**
 * Páginas de cuentas listas: pon `{rutasDeCuentas}` dentro de tus <Routes> y tendrás /entrar, /registro, /confirmar,
 * /recuperar, /nueva-clave, /cuenta, /terminos y /pago (adonde vuelve quien pagó). `useSesion()` dice quién entró.
 */
import { createContext, lazy, type ReactNode, Suspense, useContext, useEffect, useState } from "react"
import { Route } from "react-router-dom"
import { api } from "@/lib/api"

export interface Persona { id: number; email: string; nombre: string; rol: string }
const Sesion = createContext<{ persona: Persona | null; cargando: boolean; refrescar: () => Promise<void>; salir: () => Promise<void> }>({ persona: null, cargando: true, refrescar: async () => {}, salir: async () => {} })
export const useSesion = () => useContext(Sesion)
/** Envuelve toda la app (ya está puesto en main.tsx). */
export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [persona, setPersona] = useState<Persona | null>(null)
  const [cargando, setCargando] = useState(true)
  const refrescar = async () => {
    setPersona(await api<Persona>("/api/cuentas/yo").catch(() => null))
    setCargando(false)
  }
  useEffect(() => void refrescar(), [])
  return <Sesion value={{ persona, cargando, refrescar, salir: async () => { await api("/api/cuentas/salir", { datos: {} }); setPersona(null) } }}>{children}</Sesion>
}

/** Se bajan recién al abrirlas. */
const pagina = (nombre: "Entrar" | "Registro" | "Confirmar" | "Recuperar" | "NuevaClave" | "MiCuenta" | "Terminos") => {
  const P = lazy(async () => ({ default: (await import("./paginas-cuentas"))[nombre] }))
  return <Suspense fallback={<p role="status" className="p-12 text-center">Cargando…</p>}><P /></Suspense>
}
const Pago = lazy(async () => ({ default: (await import("./pago")).ResultadoPago }))
export const rutasDeCuentas = (
  <>
    <Route path="/pago" element={<Suspense fallback={<p role="status" className="p-12 text-center">Cargando…</p>}><Pago /></Suspense>} />
    <Route path="/entrar" element={pagina("Entrar")} />
    <Route path="/registro" element={pagina("Registro")} />
    <Route path="/confirmar" element={pagina("Confirmar")} />
    <Route path="/recuperar" element={pagina("Recuperar")} />
    <Route path="/nueva-clave" element={pagina("NuevaClave")} />
    <Route path="/cuenta" element={pagina("MiCuenta")} />
    <Route path="/terminos" element={pagina("Terminos")} />
  </>
)
