/**
 * Piezas que no se importan: su librería las publica como MIT, pero son copia, port o adaptación de otra cuya licencia
 * prohíbe redistribuirlas (Animate UI, React Bits, Aceternity) o que es de pago (Skiper UI). Comparadas el 2026-12-22.
 * Los nombres son los de packages/registry/items/<librería>/. Las que las usaban usan ahora las de shadcn.
 */
export const EXCLUIDAS: Record<string, readonly string[]> = {
  // de Animate UI, y las tres últimas de Skiper UI
  watermelon: [
    'alert-dialog', 'animate-button', 'animated-accordion', 'animated-button', 'avatar-group', 'code', 'code-tabs', 'copy', 'cursor', 'dialog', 'dropdown-menu', 'files', 'flip', 'flip-card', 'github-stars', 'github-stars-wheel', 'hover-card', 'icon', 'liquid', 'management-bar', 'notification-list', 'pin-list', 'playful-todolist', 'popover', 'preview-link-card', 'progress', 'radial-intro', 'radial-nav', 'radio-group', 'ripple', 'share-button', 'sheet', 'sidebar', 'tabs', 'theme-toggler', 'toggle-group', 'tooltip-animated', 'tooltip-radix', 'user-presence-avatar',
    'ai-input-001', 'ai-input-002', 'gooey-menu',
  ],
  // de React Bits
  uiable: ['testimonial-16', 'testimonial-17', 'testimonial-18', 'hero-16', 'contact-18'],
  // de Aceternity
  spectrumui: ['animated-testimonials'],
  animata: ['animated-dock'],
  magicui: ['lens', 'lens-2', 'lens-3'],
}

export const excluida = (libreria: string, nombre: string) => EXCLUIDAS[libreria]?.includes(nombre) ?? false
