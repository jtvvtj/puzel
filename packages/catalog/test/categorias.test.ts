import { describe, expect, it } from 'vitest'
import { CATEGORIAS_NUEVAS, CATEGORIA_IDS, PROHIBIDO, categoriasDe, categoriasDeTags, categoriasPorTexto, conNuevas, tagDe } from '../src/categorias'
import { detectCategories } from '../src/stack'

describe('categorías de todo tipo', () => {
  it('están las pedidas (y las de IA y dinero separadas), cada una con al menos 10 proyectos conocidos o listas', () => {
    expect(CATEGORIA_IDS).toEqual(['agentes', 'electronica', 'crm', 'erp', 'ingenieria-inversa', 'juegos', 'programacion', 'ciencia', 'seguridad', 'apps-con-ia', 'aprendizaje-automatico', 'herramientas-ia', 'finanzas-personales', 'programas-base', 'terminal'])
    for (const c of CATEGORIAS_NUEVAS) expect(c.semillas.length + c.listas.length * 10, c.id).toBeGreaterThanOrEqual(10)
  })
  it('las marcas de lista y los temas del repo dan la categoría; la descripción sola no', () => {
    expect(categoriasDeTags([tagDe('erp'), 'cat:inventada', 'Analytics'])).toEqual(['erp'])
    expect(categoriasPorTexto({ name: 'x', description: 'algo', topics: ['esp32', 'firmware'] })).toContain('electronica')
    expect(categoriasPorTexto({ name: 'x', description: 'algo', topics: ['crm'] })).toContain('crm')
    // antes: «MCU» en la descripción (una película de Marvel) la metía en electrónica
    expect(categoriasPorTexto({ name: 'mcu-countdown', description: 'When is the next MCU film?' })).not.toContain('electronica')
    expect(categoriasPorTexto({ name: 'x', description: 'Open source CRM for small teams' })).not.toContain('crm')
    // agentes y ERP los decide categorias-ia.ts por paquetes y temas
    expect(categoriasPorTexto({ name: 'x', description: 'Multi-agent framework for LLM agents', topics: ['multi-agent'] })).not.toContain('agentes')
  })
  it('ingeniería inversa y seguridad: solo sus listas y herramientas conocidas, nunca por el texto', () => {
    expect(categoriasPorTexto({ name: 'x', description: 'reverse engineering of the private web API' })).not.toContain('ingenieria-inversa')
    expect(categoriasPorTexto({ name: 'x', description: 'a firewall' })).not.toContain('seguridad')
  })
  it('nada para romper protecciones, hacer trampa o atacar', () => {
    for (const t of ['game cheat engine', 'keygen and crack', 'DRM removal tool', 'ransomware builder', 'open-source game speed modifier', 'license bypass']) expect(PROHIBIDO.test(t), t).toBe(true)
    for (const t of ['Ghidra is a software reverse engineering framework', 'binwalk firmware analysis', 'intrusion detection system']) expect(PROHIBIDO.test(t), t).toBe(false)
    expect(categoriasDe({ name: 'aimbot', description: 'Aimbot for shooters', tags: [tagDe('juegos')] })).not.toContain('juegos')
    expect(categoriasDe({ name: 'ghidra', description: 'reverse engineering framework', tags: [tagDe('ingenieria-inversa')] })).toEqual(['ingenieria-inversa'])
  })
  it('se suman a las de siempre (primero) y se pueden cambiar sin perder las otras', () => {
    expect(detectCategories({ name: 'erp', description: 'ERP with invoicing and inventory', topics: ['erp', 'inventory'] })[0]).toBe('erp')
    expect(conNuevas(['juegos', 'games', 'ai'], ['agentes'])).toEqual(['agentes', 'games', 'ai'])
  })
})
