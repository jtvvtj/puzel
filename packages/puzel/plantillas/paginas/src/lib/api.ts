/** Llamadas a la API: tiempo máximo, errores con mensaje para la persona y, en lo delicado, una llave para no repetir. */
export class ErrorApi extends Error {
  estado: number
  codigo: string
  campos: Record<string, string>
  constructor(estado: number, codigo: string, mensaje: string, campos: Record<string, string> = {}) {
    super(mensaje)
    this.estado = estado
    this.codigo = codigo
    this.campos = campos
  }
}
type Metodo = "GET" | "POST" | "PATCH" | "PUT" | "DELETE"
export async function api<T = unknown>(ruta: string, o: { metodo?: Metodo; datos?: unknown; llave?: string } = {}): Promise<T> {
  let r: Response
  try {
    r = await fetch(ruta, {
      method: o.metodo ?? (o.datos === undefined ? "GET" : "POST"),
      headers: { accept: "application/json", ...(o.datos === undefined ? {} : { "content-type": "application/json" }), ...(o.llave ? { "idempotency-key": o.llave } : {}) },
      body: o.datos === undefined ? undefined : JSON.stringify(o.datos),
      signal: AbortSignal.timeout(20_000),
    })
  } catch {
    throw new ErrorApi(0, "sin_conexion", "No pudimos conectarnos. Revisa tu internet e intenta de nuevo.")
  }
  const j = (await r.json().catch(() => null)) as { error?: { codigo?: string; mensaje?: string; campos?: Record<string, string> } } | null
  if (!r.ok) throw new ErrorApi(r.status, j?.error?.codigo ?? "error", j?.error?.mensaje ?? "Algo falló. Intenta de nuevo en un momento.", j?.error?.campos)
  return j as T
}
/** Una llave por intento de compra, reserva, etc.: guárdala con useState y reenviar no lo repite. */
export const llaveNueva = () => crypto.randomUUID()

export const pesos = (n: number) => new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(n)
export const fecha = (x: string | number) => new Intl.DateTimeFormat("es-CL", { dateStyle: "medium", timeStyle: "short" }).format(new Date(x))
