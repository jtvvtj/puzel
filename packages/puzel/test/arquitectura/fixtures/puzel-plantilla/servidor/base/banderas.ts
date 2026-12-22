/** Encender una función de a poco: BANDERAS="nuevo_pago:10,buscador:100". La misma persona ve siempre lo mismo. */
import { createHash } from 'node:crypto'

const banderas = new Map((process.env.BANDERAS ?? '').split(',').filter(Boolean).map((x) => [x.split(':')[0]!.trim(), Number(x.split(':')[1] ?? 100)] as const))
export function bandera(nombre: string, persona: { id: number } | null): boolean {
  const p = banderas.get(nombre) ?? 0
  return p >= 100 || (createHash('sha256').update(`${nombre}:${persona?.id ?? 'visita'}`).digest().readUInt16BE(0) % 100) < p
}
