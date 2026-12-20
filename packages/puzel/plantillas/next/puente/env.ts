/** @t3-oss/env: en el navegador no se revisan las variables del servidor; se leen las que haya, sin caerse. */
type Opciones = { runtimeEnv?: Record<string, unknown>; experimental__runtimeEnv?: Record<string, unknown> }
export function createEnv(o: Opciones = {}): Record<string, any> {
  const de = (k: string) => o.runtimeEnv?.[k] ?? o.experimental__runtimeEnv?.[k] ?? (globalThis as { __puzelEntorno?: Record<string, unknown> }).__puzelEntorno?.[k] ?? (import.meta as { env?: Record<string, unknown> }).env?.[k]
  return new Proxy({}, { get: (_, k) => (typeof k === "string" ? de(k) : undefined) })
}
