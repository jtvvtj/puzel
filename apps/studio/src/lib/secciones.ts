/** Las secciones de Puzel, con sus nombres: las usan el menú y el buscador. */
import { Archive, BookOpen, FlaskConical, House, LayoutGrid, LayoutTemplate, ListChecks, MessageCircle, Monitor, Network, Plug, Plus, Puzzle, ShieldCheck, StickyNote, Store, UsersRound } from '@/components/icons'
import { t } from '@/lib/idioma'

export type Ir = { to: string; label: string; icon: typeof House }
export const GRUPOS: { titulo: string; items: Ir[] }[] = [
  { titulo: '', items: [{ to: '/', get label() { return t('pantalla-textos-lib.secciones.inicio') }, icon: House }, { to: '/crear', get label() { return t('pantalla-textos-lib.secciones.crear') }, icon: Plus }] },
  {
    get titulo() { return t('pantalla-textos-lib.secciones.mi_app') },
    items: [
      { to: '/mi', get label() { return t('pantalla-textos-lib.secciones.conversar') }, icon: MessageCircle },
      { to: '/mi/terminar', get label() { return t('pantalla-textos-lib.secciones.terminar') }, icon: ListChecks },
      { to: '/mi/revisar', get label() { return t('pantalla-textos-lib.secciones.revisar') }, icon: FlaskConical },
      { to: '/mi/ciberseguridad', get label() { return t('pantalla-textos-lib.secciones.ciberseguridad') }, icon: ShieldCheck },
      { to: '/mi/equipo', get label() { return t('pantalla-equipo.titulo') }, icon: UsersRound },
      { to: '/mi/mapa', get label() { return t('pantalla-textos-lib.secciones.mapa_de_piezas') }, icon: Puzzle },
      { to: '/mi/mapa-app', get label() { return t('pantalla-textos-lib.secciones.arquitectura') }, icon: Network },
      { to: '/notas', get label() { return t('pantalla-textos-lib.secciones.notas') }, icon: StickyNote },
      { to: '/archivos', get label() { return t('pantalla-textos-lib.secciones.cambios_git') }, icon: Archive },
    ],
  },
  { get titulo() { return t('pantalla-textos-lib.secciones.para_tu_app') }, items: [{ to: '/book', get label() { return t('pantalla-textos-lib.secciones.piezas') }, icon: BookOpen }, { to: '/canvas', get label() { return t('pantalla-textos-lib.secciones.disenar_a_mano') }, icon: LayoutTemplate }, { to: '/hechas', get label() { return t('pantalla-textos-lib.secciones.apps_ya_hechas') }, icon: LayoutGrid }, { to: '/conexiones', get label() { return t('tienda.menu') }, icon: Store }] },
  { titulo: 'Puzel', items: [{ to: '/conectar', get label() { return t('pantalla-textos-lib.secciones.conectar') }, icon: Plug }, { to: '/computador', get label() { return t('pantalla-textos-lib.secciones.tu_computador') }, icon: Monitor }] },
]
