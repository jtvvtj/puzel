/** Nombres de las categorías del registry en los tres idiomas (sin dependencias: lo usa también el build del HTML). */
import en from '../../../../data/idiomas/en/piezas-categorias.json'
import es from '../../../../data/idiomas/es/piezas-categorias.json'
import zh from '../../../../data/idiomas/zh/piezas-categorias.json'

const TEXTOS: Record<'es' | 'en' | 'zh', Record<string, string>> = { es, en, zh }
export const categoryLabel = (c: string, idioma: 'es' | 'en' | 'zh'): string => TEXTOS[idioma][`piezas-categorias.${c}`] ?? c
