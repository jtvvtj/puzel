/** Ajustes manuales de Kokonut UI: props editables con defaults, preview y títulos. */
import { applyOverridesFor, type ItemOverride } from './more-libs-common'

export const OVERRIDES: Record<string, ItemOverride> = {}

export const applyOverrides = () => applyOverridesFor('kokonut-ui', OVERRIDES)
