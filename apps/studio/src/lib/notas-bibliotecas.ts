/**
 * La nota de cada biblioteca de piezas, en el idioma elegido. El original en español vive en
 * packages/registry/items/<biblioteca>/library.json; las traducciones, en data/idiomas/<idioma>/piezas-bibliotecas.json.
 * Si una nota todavía no está traducida, se muestra la original.
 */
import { t as tr } from './idioma'

/** Las que se sacaron de una app dicen todas lo mismo: solo cambian el repo y su versión. */
const DE_APP = /^Piezas sacadas de la app (\S+) \(SHA (\w+)\) con el importer «desde apps»: solo los componentes que se sostienen solos\.$/

export function notaBiblioteca(l: { library: string; notes?: string }, t: typeof tr = tr): string | undefined {
  if (!l.notes) return undefined
  const app = DE_APP.exec(l.notes)
  if (app) return t('piezas-bibliotecas.de_app', { repo: app[1]!, sha: app[2]! })
  const clave = `piezas-bibliotecas.${l.library}`
  const nota = t(clave)
  return nota === clave ? l.notes : nota
}
