// Cálculo del retardo escalonado (lib de systaliko-ui). El importer había copiado el demo en lugar de la lib.
export type StaggerDirection = 'first' | 'center' | 'last' | 'random';

export function setStaggerDirection({
  direction = 'first',
  staggerValue = 0.05,
  totalItems,
  index,
}: {
  direction?: StaggerDirection;
  staggerValue?: number;
  totalItems: number;
  index: number;
}): number {
  switch (direction) {
    case 'last':
      return (totalItems - 1 - index) * staggerValue;
    case 'center':
      return Math.abs(index - (totalItems - 1) / 2) * staggerValue;
    case 'random':
      return Math.floor(Math.random() * totalItems) * staggerValue;
    default:
      return index * staggerValue;
  }
}
