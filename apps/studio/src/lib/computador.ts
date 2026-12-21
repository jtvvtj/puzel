/** «Tu computador»: los nombres simples de lo que se revisa, y qué decir abajo cuando falta algo. */
import { t } from '@/lib/idioma'

export const SIMPLE: Record<string, string> = {
  get Node() { return t('pantalla-textos-lib.computador.node') },
  get pnpm() { return t('pantalla-textos-lib.computador.pnpm') },
  get git() { return t('pantalla-textos-lib.computador.git') },
  get Biblioteca() { return t('pantalla-textos-lib.computador.biblioteca') },
  get Asistente() { return t('pantalla-textos-lib.computador.asistente') },
  get Aislamiento() { return t('pantalla-textos-lib.computador.aislamiento') },
  get 'Navegador de pruebas'() { return t('pantalla-textos-lib.computador.navegador') },
}

/** Lo que dice la barra de abajo: «Tu computador está listo», o qué falta, en simple. */
export function dichoComputador(partes: { que: string; bien: boolean | null }[]): string {
  const faltan = partes.filter((p) => !p.bien).map((p) => SIMPLE[p.que] ?? p.que)
  if (!faltan.length) return t('pantalla-textos-lib.computador.listo')
  const arreglar = partes.some((p) => p.bien === false)
  if (faltan.length === 1) return arreglar ? t('pantalla-textos-lib.computador.arreglar_uno', { a: faltan[0] }) : t('pantalla-textos-lib.computador.falta_uno', { a: faltan[0] })
  if (faltan.length === 2) return arreglar ? t('pantalla-textos-lib.computador.arreglar_dos', { a: faltan[0], b: faltan[1] }) : t('pantalla-textos-lib.computador.faltan_dos', { a: faltan[0], b: faltan[1] })
  return arreglar ? t('pantalla-textos-lib.computador.arreglar_muchos', { a: faltan[0], n: faltan.length - 1 }) : t('pantalla-textos-lib.computador.faltan_muchos', { a: faltan[0], n: faltan.length - 1 })
}
