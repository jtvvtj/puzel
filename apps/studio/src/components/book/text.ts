/** Utilidades de texto sin dependencias (no arrastran el manifest al bundle principal). */

/** minúsculas + sin tildes: "Botón" ≈ "boton" */
export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
