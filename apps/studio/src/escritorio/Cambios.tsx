/**
 * «Control de código fuente», igual que en VS Code. Las partes viven en ./scm/ (VistaControl, BarraGit, estado,
 * acciones…); este archivo queda para que los que ya lo importaban sigan igual.
 */
export { useGit } from './scm/estado'
export { BarraGit, IconoGit } from './scm/BarraGit'
export { VistaControl as Cambios } from './scm/VistaControl'

