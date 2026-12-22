import { useState } from 'react'
import { Pressable, TextInput, View } from 'react-native-web'
import { Avatar, FONT, IconButton, PhoneScreen, Sym, Thumb, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type ChatProps = {
  contactName?: string
  status?: string
  accent?: string
  dark?: boolean
  placeholder?: string
}

type Msg = { me: boolean; text: string; time: string; img?: boolean }

const INITIAL: Msg[] = [
  { me: false, text: '¡Hola! ¿Al final vamos el sábado a la feria de Bellavista?', time: '10:02' },
  { me: true, text: 'Sí, demás 🙌 ¿Nos juntamos en metro Baquedano a las 11?', time: '10:04' },
  { me: false, text: 'Perfecto. Mira lo que encontré ayer, es justo para tu depa', time: '10:05' },
  { me: false, text: '', time: '10:05', img: true },
  { me: true, text: '¡Qué lindo! ¿Cuánto costaba?', time: '10:07' },
  { me: false, text: 'Como 18 lucas. Si quieres te lo aparto 😉', time: '10:08' },
]

/** Conversación 1 a 1 con burbujas, imagen adjunta, indicador de escritura y envío funcional. */
export function Chat({ contactName = 'Catalina Fuentes', status = 'en línea', accent = '#2563eb', dark = false, placeholder = 'Escribe un mensaje…' }: ChatProps) {
  const p = pal(dark)
  const [msgs, setMsgs] = useState<Msg[]>(INITIAL)
  const [text, setText] = useState('')
  const send = () => {
    if (!text.trim()) return
    setMsgs([...msgs, { me: true, text: text.trim(), time: 'ahora' }])
    setText('')
  }
  return (
    <PhoneScreen
      bg={dark ? '#0b0b10' : '#f1f5f9'}
      dark={dark}
      header={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingBottom: 10, backgroundColor: p.bg, borderBottomWidth: 1, borderBottomColor: p.border }}>
          <IconButton icon="‹" color={p.text} />
          <Avatar name={contactName} color="#ec4899" size={40} online />
          <View style={{ flex: 1 }}>
            <Txt size={16} weight="700" color={p.text} lines={1}>
              {contactName}
            </Txt>
            <Txt size={12} color="#22c55e">
              {status}
            </Txt>
          </View>
          <IconButton icon="📞" color={accent} />
          <IconButton icon="🎥" color={accent} />
        </View>
      }
      footer={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: p.bg, borderTopWidth: 1, borderTopColor: p.border }}>
          <IconButton icon="＋" color={p.muted} size={36} />
          <View style={{ flex: 1, height: 42, borderRadius: 21, backgroundColor: p.surface, justifyContent: 'center', paddingHorizontal: 16 }}>
            <TextInput value={text} onChangeText={setText} onSubmitEditing={send} placeholder={placeholder} placeholderTextColor={p.muted} style={{ fontSize: 15, color: p.text, fontFamily: FONT, ...({ outlineStyle: 'none' } as object) }} />
          </View>
          <Pressable onPress={send} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: accent, alignItems: 'center', justifyContent: 'center' }}>
            <Sym c={text ? '➤' : '🎤'} size={17} color="#ffffff" />
          </Pressable>
        </View>
      }
    >
      <View style={{ paddingHorizontal: 14, paddingTop: 12, gap: 8 }}>
        <View style={{ alignSelf: 'center', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 10, backgroundColor: alpha(p.muted, 0.15), marginBottom: 4 }}>
          <Txt size={11} weight="600" color={p.muted}>
            Hoy
          </Txt>
        </View>
        {msgs.map((m, i) => (
          <View key={i} style={{ alignSelf: m.me ? 'flex-end' : 'flex-start', maxWidth: '78%' }}>
            <View
              style={{
                backgroundColor: m.me ? accent : p.card,
                borderRadius: 18,
                borderBottomRightRadius: m.me ? 6 : 18,
                borderBottomLeftRadius: m.me ? 18 : 6,
                padding: m.img ? 4 : 0,
                paddingHorizontal: m.img ? 4 : 14,
                paddingVertical: m.img ? 4 : 9,
              }}
            >
              {m.img ? <Thumb color="#f59e0b" emoji="🪴" w={200} h={150} radius={14} /> : null}
              {m.text ? (
                <Txt size={15} color={m.me ? '#ffffff' : p.text}>
                  {m.text}
                </Txt>
              ) : null}
            </View>
            <Txt size={10} color={p.muted} align={m.me ? 'right' : 'left'} style={{ marginTop: 2, marginHorizontal: 6 }}>
              {m.time}
              {m.me ? ' ✓✓' : ''}
            </Txt>
          </View>
        ))}
        <View style={{ alignSelf: 'flex-start', flexDirection: 'row', gap: 4, backgroundColor: p.card, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12 }}>
          {[0.9, 0.6, 0.3].map((o) => (
            <View key={o} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: p.muted, opacity: o }} />
          ))}
        </View>
      </View>
    </PhoneScreen>
  )
}
