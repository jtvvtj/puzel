import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { api, ErrorApi } from "@/lib/api"
import { useSesion } from "./cuentas"
import { Boton, Enlace, Estado, Formulario, Tarjeta, useDatos } from "./ui"

/** Solo a direcciones de esta misma app. */
const destino = (d: string | null) => (d && /^\/(?![/\\])/.test(d) ? d : "/")

export function Entrar() {
  const ir = useNavigate()
  const [q] = useSearchParams()
  const { refrescar } = useSesion()
  const [codigo, setCodigo] = useState(false)
  const listo = async () => { await refrescar(); ir(destino(q.get("volver")), { replace: true }) }
  if (codigo) return <Tarjeta titulo="Escribe tu código"><Formulario key="codigo" boton="Continuar" campos={[{ nombre: "codigo", etiqueta: "Código de 6 números", completar: "one-time-code", ayuda: "Te lo enviamos por correo." }]} enviar={async (d) => { await api("/api/cuentas/codigo", { datos: d }); await listo() }} /></Tarjeta>
  return (
    <Tarjeta titulo="Entrar">
      <Formulario key="entrar" boton="Entrar" campos={[{ nombre: "email", etiqueta: "Correo", tipo: "email", completar: "email" }, { nombre: "clave", etiqueta: "Clave", tipo: "password", completar: "current-password" }]} enviar={async (d) => {
        const r = await api<{ codigo?: string }>("/api/cuentas/entrar", { datos: d })
        if (r.codigo === "pendiente") setCodigo(true)
        else await listo()
      }}>
        <p className="flex flex-wrap justify-between gap-3 text-sm"><Enlace to="/recuperar">Olvidé mi clave</Enlace><Enlace to="/registro">Crear una cuenta</Enlace></p>
      </Formulario>
    </Tarjeta>
  )
}
export const Registro = () => (
  <Tarjeta titulo="Crear una cuenta">
    <Formulario guardar="registro" boton="Crear cuenta" campos={[{ nombre: "nombre", etiqueta: "Nombre", completar: "name" }, { nombre: "email", etiqueta: "Correo", tipo: "email", completar: "email" }, { nombre: "clave", etiqueta: "Clave", tipo: "password", completar: "new-password", ayuda: "Al menos 8 caracteres. Mientras más larga, mejor." }]} enviar={async (d) => (await api<{ mensaje: string }>("/api/cuentas/registro", { datos: d })).mensaje}>
      <p className="text-sm">Al crear la cuenta aceptas los <Enlace to="/terminos">términos</Enlace>. ¿Ya tienes una? <Enlace to="/entrar">Entra aquí</Enlace></p>
    </Formulario>
  </Tarjeta>
)
export function Confirmar() {
  const [q] = useSearchParams()
  const [t, setT] = useState("Confirmando tu correo…")
  const [pide, setPide] = useState(false)
  const token = q.get("token") ?? ""
  const listo = () => { setPide(false); setT("Listo: tu correo quedó confirmado.") }
  useEffect(() => void api("/api/cuentas/confirmar", { datos: { token } }).then(listo, (e: Error) => { setPide(e instanceof ErrorApi && e.codigo === "pide_clave"); setT(e.message) }), [token])
  return (
    <Tarjeta titulo="Confirmar correo">
      <p role="status" className="mb-6">{t}</p>
      {pide && <div className="mb-6"><Formulario boton="Confirmar" campos={[{ nombre: "clave", etiqueta: "Clave", tipo: "password", completar: "current-password" }]} enviar={async (d) => { await api("/api/cuentas/confirmar", { datos: { ...d, token } }); listo() }} /></div>}
      {pide ? <Enlace to="/recuperar">Olvidé mi clave</Enlace> : <Enlace to="/entrar">Entrar</Enlace>}
    </Tarjeta>
  )
}
export const Recuperar = () => <Tarjeta titulo="Recuperar mi clave"><Formulario boton="Enviarme un enlace" campos={[{ nombre: "email", etiqueta: "Correo", tipo: "email", completar: "email" }]} enviar={async (d) => (await api<{ mensaje: string }>("/api/cuentas/recuperar", { datos: d })).mensaje} /></Tarjeta>
export function NuevaClave() {
  const [q] = useSearchParams()
  return <Tarjeta titulo="Elige una clave nueva"><Formulario boton="Guardar clave" campos={[{ nombre: "clave", etiqueta: "Clave nueva", tipo: "password", completar: "new-password", ayuda: "Al menos 8 caracteres." }]} enviar={async (d) => { await api("/api/cuentas/nueva-clave", { datos: { ...d, token: q.get("token") ?? "" } }); return <>Listo. <Enlace to="/entrar">Entra con tu clave nueva</Enlace></> }} /></Tarjeta>
}
export function MiCuenta() {
  const { persona, cargando, salir, refrescar } = useSesion()
  const ir = useNavigate()
  if (cargando) return <Tarjeta titulo="Mi cuenta"><p role="status">Cargando…</p></Tarjeta>
  if (!persona) return <Tarjeta titulo="Mi cuenta"><p>Para ver tu cuenta, <Enlace to="/entrar?volver=/cuenta">entra primero</Enlace>.</p></Tarjeta>
  return (
    <Tarjeta titulo={`Hola, ${persona.nombre}`}>
      <p className="mb-8">{persona.email}</p>
      <h2 className="mb-3 text-lg font-medium">Cambiar mi clave</h2>
      <Formulario boton="Cambiar clave" campos={[{ nombre: "actual", etiqueta: "Clave actual", tipo: "password", completar: "current-password" }, { nombre: "nueva", etiqueta: "Clave nueva", tipo: "password", completar: "new-password" }]} enviar={async (d) => { await api("/api/cuentas/cambiar-clave", { datos: d }); return "Clave cambiada. Cerramos tus otras sesiones." }} />
      <h2 className="mb-3 mt-10 text-lg font-medium">Mis datos</h2>
      <p className="mb-4"><a className="underline underline-offset-4" href="/api/cuentas/mis-datos" download>Bajar una copia de mis datos</a></p>
      <Boton onClick={async () => { await salir(); ir("/") }}>Salir</Boton>
      <h2 className="mb-3 mt-10 text-lg font-medium">Borrar mi cuenta</h2>
      <Formulario boton="Borrar mi cuenta para siempre" campos={[{ nombre: "clave", etiqueta: "Escribe tu clave para confirmar", tipo: "password", completar: "current-password" }]} enviar={async (d) => { if (!window.confirm("¿Borrar tu cuenta y tus datos? No se puede deshacer.")) return; await api("/api/cuentas/yo", { metodo: "DELETE", datos: d }); await refrescar(); ir("/") }} />
    </Tarjeta>
  )
}
export function Terminos() {
  const t = useDatos<{ version: string; vigenteDesde: string; terminos: string; privacidad: string }>("/api/terminos")
  return <Tarjeta titulo="Términos y privacidad"><Estado de={t}>{(d) => <div className="space-y-4 whitespace-pre-line"><p className="text-sm text-muted-foreground">Versión {d.version}, vigente desde {d.vigenteDesde}</p><p>{d.terminos}</p><h2 className="text-lg font-medium">Privacidad</h2><p>{d.privacidad}</p></div>}</Estado></Tarjeta>
}
