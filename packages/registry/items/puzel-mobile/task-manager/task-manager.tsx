import { useState } from 'react'
import { Pressable, TextInput, View } from 'react-native-web'
import { Bar, Chip, FONT, Header, PhoneScreen, Sym, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type TaskManagerProps = {
  title?: string
  subtitle?: string
  accent?: string
  dark?: boolean
}

type Task = { id: number; t: string; tag: string; color: string; due: string; done: boolean; prio?: boolean }

const INITIAL: Task[] = [
  { id: 1, t: 'Enviar propuesta a cliente Andes', tag: 'Trabajo', color: '#6366f1', due: '10:00', done: true },
  { id: 2, t: 'Revisar wireframes del onboarding', tag: 'Diseño', color: '#ec4899', due: '12:30', done: false, prio: true },
  { id: 3, t: 'Pagar cuenta de la luz', tag: 'Hogar', color: '#f59e0b', due: '15:00', done: false },
  { id: 4, t: 'Llamar al dentista para hora', tag: 'Personal', color: '#10b981', due: '17:00', done: false },
  { id: 5, t: 'Comprar regalo para la Feña', tag: 'Personal', color: '#10b981', due: '19:00', done: false },
  { id: 6, t: 'Leer capítulo 4 de “La amortajada”', tag: 'Personal', color: '#10b981', due: '22:00', done: true },
]

/** Lista de tareas con progreso del día, filtros por etiqueta, completar y agregar nuevas. */
export function TaskManager({ title = 'Mis tareas', subtitle = 'Viernes, 14 de noviembre', accent = '#6366f1', dark = false }: TaskManagerProps) {
  const p = pal(dark)
  const [tasks, setTasks] = useState<Task[]>(INITIAL)
  const [filter, setFilter] = useState('Todas')
  const [draft, setDraft] = useState('')
  const done = tasks.filter((t) => t.done).length
  const list = tasks.filter((t) => filter === 'Todas' || t.tag === filter)
  const add = () => {
    if (!draft.trim()) return
    setTasks([...tasks, { id: Date.now(), t: draft.trim(), tag: 'Personal', color: '#10b981', due: 'Hoy', done: false }])
    setDraft('')
  }
  return (
    <PhoneScreen
      bg={p.bg}
      dark={dark}
      header={<Header title={title} subtitle={subtitle} large color={p.text} right="⋯" />}
      footer={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, paddingBottom: 8, borderTopWidth: 1, borderTopColor: p.border, backgroundColor: p.bg }}>
          <View style={{ flex: 1, height: 48, borderRadius: 14, backgroundColor: p.surface, paddingHorizontal: 14, justifyContent: 'center' }}>
            <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={add} placeholder="Nueva tarea…" placeholderTextColor={p.muted} style={{ fontSize: 15, color: p.text, fontFamily: FONT, ...({ outlineStyle: 'none' } as object) }} />
          </View>
          <Pressable onPress={add} style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: accent, alignItems: 'center', justifyContent: 'center' }}>
            <Sym c="＋" size={22} color="#ffffff" />
          </Pressable>
        </View>
      }
    >
      <View style={{ paddingHorizontal: 18, gap: 16 }}>
        <View style={{ padding: 18, borderRadius: 22, backgroundColor: accent, backgroundImage: `linear-gradient(135deg, ${accent}, #a855f7)`, gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Txt size={15} weight="700" color="#ffffff">
              Progreso de hoy
            </Txt>
            <Txt size={22} weight="800" color="#ffffff">
              {Math.round((done / Math.max(1, tasks.length)) * 100)}%
            </Txt>
          </View>
          <Bar value={(done / Math.max(1, tasks.length)) * 100} color="#ffffff" track="rgba(255,255,255,0.3)" />
          <Txt size={12} color="rgba(255,255,255,0.85)">
            {done} de {tasks.length} tareas completadas
          </Txt>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {['Todas', 'Trabajo', 'Diseño', 'Hogar', 'Personal'].map((f) => (
            <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} accent={accent} dark={dark} />
          ))}
        </View>
        <View style={{ gap: 10 }}>
          {list.map((t) => (
            <Pressable key={t.id} onPress={() => setTasks(tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: p.surface, opacity: t.done ? 0.6 : 1 }}>
              <View style={{ width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: t.done ? accent : p.muted, backgroundColor: t.done ? accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {t.done ? <Sym c="✓" size={13} color="#ffffff" /> : null}
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Txt size={15} weight="600" color={p.text} style={{ textDecorationLine: t.done ? 'line-through' : 'none' }}>
                  {t.t}
                </Txt>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, backgroundColor: alpha(t.color, 0.15) }}>
                    <Txt size={11} weight="700" color={t.color}>
                      {t.tag}
                    </Txt>
                  </View>
                  <Txt size={12} color={p.muted}>
                    🕒 {t.due}
                  </Txt>
                  {t.prio ? (
                    <Txt size={12} weight="700" color="#ef4444">
                      ⚑ Prioridad
                    </Txt>
                  ) : null}
                </View>
              </View>
            </Pressable>
          ))}
        </View>
      </View>
    </PhoneScreen>
  )
}
