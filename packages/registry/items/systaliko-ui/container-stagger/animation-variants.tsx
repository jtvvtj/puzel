// Variantes de animación (lib de systaliko-ui). El importer había copiado el demo en lugar de la lib.
import type { Variants } from 'motion/react';

export const ANIMATION_VARIANTS = {
  left: { hidden: { x: -40, opacity: 0 }, visible: { x: 0, opacity: 1 } },
  right: { hidden: { x: 40, opacity: 0 }, visible: { x: 0, opacity: 1 } },
  top: { hidden: { y: -40, opacity: 0 }, visible: { y: 0, opacity: 1 } },
  bottom: { hidden: { y: 40, opacity: 0 }, visible: { y: 0, opacity: 1 } },
  z: { hidden: { scale: 0.6, opacity: 0 }, visible: { scale: 1, opacity: 1 } },
  blur: { hidden: { filter: 'blur(10px)', opacity: 0 }, visible: { filter: 'blur(0px)', opacity: 1 } },
  opacity: { hidden: { opacity: 0 }, visible: { opacity: 1 } },
  rotateX: { hidden: { rotateX: 90, opacity: 0 }, visible: { rotateX: 0, opacity: 1 } },
  rotateY: { hidden: { rotateY: 90, opacity: 0 }, visible: { rotateY: 0, opacity: 1 } },
  rotateZ: { hidden: { rotateZ: 90, opacity: 0 }, visible: { rotateZ: 0, opacity: 1 } },
} satisfies Record<string, Variants>;

export type AnimationVariantsT = keyof typeof ANIMATION_VARIANTS;

/** alias con el nombre usado en los demos originales */
export const animation_variants: Record<AnimationVariantsT, Variants> = ANIMATION_VARIANTS;
