import type { Cambio } from './fallas-tienda'
const R = 'rutas.ts'
export const FALLAS_CONTABILIDAD: Record<number, Cambio[]> = {
  174: [[R, 'return d === h && d > 0', 'return d > 0 || h > 0']],
  175: [[R, 'reversa_de INTEGER UNIQUE REFERENCES', 'reversa_de INTEGER REFERENCES']],
  176: [[R, "if (uno('SELECT 1 FROM cierres WHERE mes >= ?', a.fecha.slice(0, 7))) throw conflicto('mes_cerrado', 'Ese mes ya está cerrado.')", '']],
  177: [[R, "if (uno<{ pidio: number }>('SELECT pidio FROM pagos WHERE id = ?', id)?.pidio === p.id) throw prohibido('Lo tiene que aprobar otra persona.')", ''], [R, ', CHECK (aprobo IS NULL OR aprobo <> pidio)', '']],
  178: [[R, 'base + (i < sobra ? 1 : 0)', 'base + (i < sobra * 0 ? 1 : 0)']],
  179: [[R, "nuevas >= 5 ? 'en_revision' : ", "nuevas >= 500 ? 'en_revision' : "]],
  180: [[R, "if (uno('SELECT 1 FROM bloqueos WHERE banco = ?', d.cuentaBanco)) throw new ErrorApp(403, 'cuenta_bloqueada', 'Esa cuenta está bloqueada.')", '']],
  181: [[R, 'referencia TEXT UNIQUE', 'referencia TEXT'], [R, 'const ya = d.referencia && uno', "const ya = d.referencia === 'nunca' && uno"]],
  13: [[R, 'lineas: z.array(', 'autor: z.int().optional(), cuentaId: z.int().optional(), creadoPor: z.int().optional(), lineas: z.array('], [R, 'transaccion(() => registrar(d, p.id)) }, 201)', 'transaccion(() => registrar(d, d.autor ?? p.id)) }, 201)']],
  109: [[R, 'const tasa = TASAS[d.pais]?.[d.tipo]', "const tasa = d.tipo === 'exento' ? 0 : 19"]],
  78: [[R, "if (listas < i.total) encolar('importar', { id }, { clave: `importar:${id}:${listas}`, enSegundos: 0.2 })", "if (listas < i.total) setTimeout(() => encolar('importar', { id }, { clave: `importar:${id}:${listas}` }), 400)"]],
  101: [[R, /if \(van \* 100 >= p\.mensual.*/, 'void van']],
}
