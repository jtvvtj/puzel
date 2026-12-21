/** Las secciones de Puzel, con sus nombres: las usan el menú y el buscador. */
import { Archive, BookOpen, CloudUpload, FlaskConical, House, LayoutGrid, LayoutTemplate, ListChecks, MessageCircle, Monitor, Plug, Plus, Puzzle, ShieldCheck, Star, StickyNote, Type } from '@/components/icons'

export type Ir = { to: string; label: string; icon: typeof House }
export const GRUPOS: { titulo: string; items: Ir[] }[] = [
  { titulo: '', items: [{ to: '/', label: 'Inicio', icon: House }, { to: '/crear', label: 'Crear', icon: Plus }] },
  {
    titulo: 'Mi app',
    items: [
      { to: '/mi', label: 'Conversar', icon: MessageCircle },
      { to: '/mi/falta', label: 'Qué falta', icon: ListChecks },
      { to: '/mi/revisar', label: 'Revisar', icon: FlaskConical },
      { to: '/mi/agregar', label: 'Qué agregar', icon: Star },
      { to: '/mi/mapa', label: 'Mapa', icon: Puzzle },
      { to: '/mi/pruebas', label: 'Pruebas', icon: ShieldCheck },
      { to: '/notas', label: 'Notas', icon: StickyNote },
      { to: '/mi/copia', label: 'Guardar copia', icon: Archive },
      { to: '/mi/publicar', label: 'Publicar', icon: CloudUpload },
    ],
  },
  { titulo: 'Para tu app', items: [{ to: '/book', label: 'Piezas', icon: BookOpen }, { to: '/canvas', label: 'Diseñar a mano', icon: LayoutTemplate }, { to: '/hechas', label: 'Apps ya hechas', icon: LayoutGrid }, { to: '/letras', label: 'Íconos y letras', icon: Type }] },
  { titulo: 'Puzel', items: [{ to: '/conectar', label: 'Conectar', icon: Plug }, { to: '/computador', label: 'Mi computador', icon: Monitor }] },
]
