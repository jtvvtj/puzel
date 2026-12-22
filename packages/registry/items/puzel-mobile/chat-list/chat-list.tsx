import { useState } from 'react'
import { Pressable, ScrollView, TextInput, View } from 'react-native-web'
import { Avatar, Chip, FONT, Header, PhoneScreen, Sym, TabBar, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type ChatListProps = {
  title?: string
  accent?: string
  dark?: boolean
}

const CHATS = [
  { n: 'Catalina Fuentes', m: 'Como 18 lucas. Si quieres te lo aparto 😉', t: '10:08', u: 2, c: '#ec4899', on: true },
  { n: 'Equipo Producto', m: 'Benjamín: subí el prototipo nuevo a Figma', t: '09:41', u: 7, c: '#6366f1', g: true },
  { n: 'Mamá', m: '¿Vienes a almorzar el domingo? Hago pastel de choclo', t: '09:12', u: 1, c: '#f59e0b' },
  { n: 'Tomás Riquelme', m: 'Tú: Dale, te transfiero hoy en la tarde', t: 'Ayer', u: 0, c: '#10b981', on: true },
  { n: 'Club de lectura 📚', m: 'Javiera: el próximo es "La amortajada"', t: 'Ayer', u: 0, c: '#0ea5e9', g: true },
  { n: 'Martina Castro', m: '🎤 Nota de voz (0:42)', t: 'Lun', u: 0, c: '#a855f7' },
  { n: 'Rodrigo Silva', m: 'Gracias por la recomendación 🙏', t: 'Dom', u: 0, c: '#ef4444' },
  { n: 'Arriendo Ñuñoa', m: 'Dueño: el depto se puede ver el jueves', t: '12 nov', u: 0, c: '#14b8a6' },
]

/** Bandeja de conversaciones con búsqueda, filtros, no leídos, grupos y tab bar. */
export function ChatList({ title = 'Mensajes', accent = '#16a34a', dark = false }: ChatListProps) {
  const p = pal(dark)
  const [q, setQ] = useState('')
  const [f, setF] = useState(0)
  const list = CHATS.filter((c) => c.n.toLowerCase().includes(q.toLowerCase())).filter((c) => (f === 1 ? c.u > 0 : f === 2 ? c.g : true))
  return (
    <PhoneScreen
      bg={p.bg}
      dark={dark}
      header={<Header title={title} large color={p.text} right="✎" />}
      footer={<TabBar accent={accent} bg={p.bg} border={p.border} active={0} items={[{ icon: '💬', label: 'Chats', badge: 10 }, { icon: '◎', label: 'Estados' }, { icon: '☎', label: 'Llamadas' }, { icon: '⚙', label: 'Ajustes' }]} />}
    >
      <View style={{ paddingHorizontal: 18, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 42, borderRadius: 12, backgroundColor: p.surface, paddingHorizontal: 12 }}>
          <Sym c="⌕" size={18} color={p.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Buscar conversaciones" placeholderTextColor={p.muted} style={{ flex: 1, fontSize: 15, color: p.text, fontFamily: FONT, ...({ outlineStyle: 'none' } as object) }} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {['Todos', 'No leídos', 'Grupos', 'Favoritos'].map((l, i) => (
            <Chip key={l} label={l} active={f === i} onPress={() => setF(i)} accent={accent} dark={dark} />
          ))}
        </ScrollView>
      </View>
      <View style={{ paddingHorizontal: 18, marginTop: 6 }}>
        {list.map((c) => (
          <Pressable key={c.n} style={({ pressed }: { pressed: boolean }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, opacity: pressed ? 0.7 : 1 })}>
            <Avatar name={c.n} color={c.c} size={52} online={c.on} />
            <View style={{ flex: 1, borderBottomWidth: 1, borderBottomColor: p.border, paddingBottom: 11 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Txt size={15} weight="700" color={p.text} lines={1} style={{ flex: 1 }}>
                  {c.n}
                </Txt>
                <Txt size={12} weight={c.u ? '700' : '400'} color={c.u ? accent : p.muted}>
                  {c.t}
                </Txt>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
                <Txt size={14} color={c.u ? p.text : p.muted} lines={1} style={{ flex: 1 }}>
                  {c.m}
                </Txt>
                {c.u ? (
                  <View style={{ minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: accent, alignItems: 'center', justifyContent: 'center' }}>
                    <Txt size={11} weight="700" color="#ffffff" style={{ lineHeight: 14 }}>
                      {String(c.u)}
                    </Txt>
                  </View>
                ) : null}
              </View>
            </View>
          </Pressable>
        ))}
        {list.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 40, gap: 8 }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: alpha(accent, 0.12), alignItems: 'center', justifyContent: 'center' }}>
              <Sym c="⌕" size={28} color={accent} />
            </View>
            <Txt size={14} color={p.muted}>
              Sin resultados para “{q}”
            </Txt>
          </View>
        ) : null}
      </View>
    </PhoneScreen>
  )
}
