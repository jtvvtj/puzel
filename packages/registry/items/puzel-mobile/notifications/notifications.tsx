import { useState } from 'react'
import { Pressable, View } from 'react-native-web'
import { Avatar, Header, PhoneScreen, Segmented, Sym, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type NotificationsProps = {
  title?: string
  accent?: string
  dark?: boolean
}

type N = { id: number; who?: string; icon?: string; color: string; text: string; strong: string; time: string; unread: boolean; group: 'Hoy' | 'Esta semana'; mention?: boolean; action?: string }

const ITEMS: N[] = [
  { id: 1, who: 'Valentina Soto', color: '#ec4899', strong: 'Valentina Soto', text: ' comenzó a seguirte', time: '2 min', unread: true, group: 'Hoy', action: 'Seguir' },
  { id: 2, who: 'Diego Muñoz', color: '#f59e0b', strong: 'Diego Muñoz', text: ' te mencionó: “@camila mira esta ruta 🏔️”', time: '25 min', unread: true, group: 'Hoy', mention: true },
  { id: 3, icon: '📦', color: '#16a34a', strong: 'Tu pedido #48213', text: ' fue entregado. ¡Que lo disfrutes!', time: '1 h', unread: true, group: 'Hoy' },
  { id: 4, icon: '💳', color: '#7c3aed', strong: 'Pago recibido', text: ' de Tomás Riquelme por $25.000', time: '3 h', unread: false, group: 'Hoy' },
  { id: 5, who: 'Fernanda Lagos', color: '#10b981', strong: 'Fernanda Lagos', text: ' y 24 personas más reaccionaron a tu foto', time: 'Lun', unread: false, group: 'Esta semana' },
  { id: 6, icon: '🔒', color: '#ef4444', strong: 'Nuevo inicio de sesión', text: ' desde Chrome en Windows · Concepción', time: 'Dom', unread: false, group: 'Esta semana' },
  { id: 7, who: 'Joaquín Pérez', color: '#3b82f6', strong: 'Joaquín Pérez', text: ' te invitó a “Asado de fin de año”', time: 'Sáb', unread: false, group: 'Esta semana', mention: true, action: 'Ver' },
]

/** Centro de notificaciones agrupado por fecha, con filtros, no leídas y marcar todo como leído. */
export function Notifications({ title = 'Notificaciones', accent = '#2563eb', dark = false }: NotificationsProps) {
  const p = pal(dark)
  const [tab, setTab] = useState(0)
  const [read, setRead] = useState<Record<number, boolean>>({})
  const list = ITEMS.filter((n) => (tab === 1 ? n.mention : tab === 2 ? n.unread && !read[n.id] : true))
  const unread = ITEMS.filter((n) => n.unread && !read[n.id]).length
  return (
    <PhoneScreen
      bg={p.bg}
      dark={dark}
      header={
        <Header
          left="‹"
          title={title}
          color={p.text}
          right={
            <Pressable onPress={() => setRead(Object.fromEntries(ITEMS.map((n) => [n.id, true])))}>
              <Sym c="✓✓" size={16} color={accent} />
            </Pressable>
          }
        />
      }
    >
      <View style={{ paddingHorizontal: 18, gap: 8 }}>
        <Segmented options={['Todas', 'Menciones', `No leídas${unread ? ` (${unread})` : ''}`]} value={tab} onChange={setTab} accent={accent} bg={p.surface} muted={p.muted} />
        {(['Hoy', 'Esta semana'] as const).map((g) => {
          const rows = list.filter((n) => n.group === g)
          if (!rows.length) return null
          return (
            <View key={g} style={{ marginTop: 10 }}>
              <Txt size={13} weight="700" color={p.muted} style={{ marginBottom: 4 }}>
                {g}
              </Txt>
              {rows.map((n) => {
                const isUnread = n.unread && !read[n.id]
                return (
                  <Pressable key={n.id} onPress={() => setRead({ ...read, [n.id]: true })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 10, marginHorizontal: -10, borderRadius: 14, backgroundColor: isUnread ? alpha(accent, dark ? 0.12 : 0.06) : 'transparent' }}>
                    {n.who ? (
                      <Avatar name={n.who} color={n.color} size={46} />
                    ) : (
                      <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: alpha(n.color, 0.15), alignItems: 'center', justifyContent: 'center' }}>
                        <Sym c={n.icon ?? '•'} size={20} />
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Txt size={14} color={p.text}>
                        <Txt size={14} weight="700" color={p.text}>
                          {n.strong}
                        </Txt>
                        {n.text}
                      </Txt>
                      <Txt size={12} color={p.muted}>
                        {n.time}
                      </Txt>
                    </View>
                    {n.action ? (
                      <View style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, backgroundColor: accent }}>
                        <Txt size={12} weight="700" color="#ffffff">
                          {n.action}
                        </Txt>
                      </View>
                    ) : isUnread ? (
                      <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: accent }} />
                    ) : null}
                  </Pressable>
                )
              })}
            </View>
          )
        })}
        {!list.length ? (
          <View style={{ alignItems: 'center', paddingVertical: 60, gap: 8 }}>
            <Sym c="🎉" size={44} />
            <Txt size={15} weight="700" color={p.text}>
              Estás al día
            </Txt>
            <Txt size={13} color={p.muted}>
              No tienes notificaciones pendientes.
            </Txt>
          </View>
        ) : null}
      </View>
    </PhoneScreen>
  )
}
