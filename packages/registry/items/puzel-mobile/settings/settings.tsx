import { useState, type ReactNode } from 'react'
import { View } from 'react-native-web'
import { Switch } from '@reg/gluestack/switch/switch'
import { Avatar, Card, Header, ListRow, PhoneScreen, Sym, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type SettingsProps = {
  title?: string
  userName?: string
  userEmail?: string
  accent?: string
  dark?: boolean
  appVersion?: string
}

/** Ajustes agrupados estilo iOS con interruptores (gluestack Switch), cuenta y cierre de sesión. */
export function Settings({
  title = 'Ajustes',
  userName = 'Sofía Morales',
  userEmail = 'sofia.morales@correo.cl',
  accent = '#4f46e5',
  dark = false,
  appVersion = '3.4.1',
}: SettingsProps) {
  const p = pal(dark)
  const [push, setPush] = useState(true)
  const [mail, setMail] = useState(false)
  const [face, setFace] = useState(true)
  const [darkMode, setDarkMode] = useState(dark)
  const group = (label: string, children: ReactNode) => (
    <View style={{ gap: 8 }}>
      <Txt size={12} weight="700" color={p.muted} style={{ textTransform: 'uppercase', letterSpacing: 0.6, marginLeft: 6 }}>
        {label}
      </Txt>
      <Card bg={p.card} border={p.border} pad={0} style={{ paddingHorizontal: 14 }}>
        {children}
      </Card>
    </View>
  )
  const sw = (v: boolean, set: (b: boolean) => void) => <Switch value={v} onToggle={set} trackColor={accent} />
  return (
    <PhoneScreen bg={p.surface} dark={dark} header={<Header title={title} large color={p.text} />}>
      <View style={{ paddingHorizontal: 18, gap: 22 }}>
        <Card bg={p.card} border={p.border}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Avatar name={userName} color={accent} size={58} />
            <View style={{ flex: 1 }}>
              <Txt size={17} weight="700" color={p.text}>
                {userName}
              </Txt>
              <Txt size={13} color={p.muted}>
                {userEmail}
              </Txt>
              <View style={{ alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, backgroundColor: alpha(accent, 0.12) }}>
                <Txt size={11} weight="700" color={accent}>
                  Plan Pro
                </Txt>
              </View>
            </View>
            <Sym c="›" size={24} color={p.muted} />
          </View>
        </Card>
        {group(
          'Preferencias',
          <>
            <ListRow dark={dark} icon="🔔" iconBg={alpha('#ef4444', 0.12)} title="Notificaciones push" chevron={false} right={sw(push, setPush)} />
            <ListRow dark={dark} icon="✉" iconBg={alpha('#0ea5e9', 0.12)} title="Resumen semanal por correo" chevron={false} right={sw(mail, setMail)} />
            <ListRow dark={dark} icon="🌙" iconBg={alpha('#6366f1', 0.14)} title="Modo oscuro" chevron={false} right={sw(darkMode, setDarkMode)} />
            <ListRow dark={dark} icon="🌐" iconBg={alpha('#10b981', 0.12)} title="Idioma" right={<Txt size={14} color={p.muted}>Español</Txt>} last />
          </>,
        )}
        {group(
          'Seguridad',
          <>
            <ListRow dark={dark} icon="🙂" iconBg={alpha('#22c55e', 0.12)} title="Desbloqueo con Face ID" chevron={false} right={sw(face, setFace)} />
            <ListRow dark={dark} icon="🔑" iconBg={alpha('#f59e0b', 0.14)} title="Cambiar contraseña" />
            <ListRow dark={dark} icon="📱" iconBg={alpha('#64748b', 0.14)} title="Dispositivos conectados" subtitle="iPhone 16 · MacBook Air" last />
          </>,
        )}
        {group(
          'Soporte',
          <>
            <ListRow dark={dark} icon="❓" iconBg={alpha(accent, 0.12)} title="Centro de ayuda" />
            <ListRow dark={dark} icon="⭐" iconBg={alpha('#eab308', 0.14)} title="Califica la app" last />
          </>,
        )}
        <Card bg={p.card} border={p.border} pad={14} onPress={() => {}}>
          <Txt size={15} weight="700" color="#ef4444" align="center">
            Cerrar sesión
          </Txt>
        </Card>
        <Txt size={12} color={p.muted} align="center">
          Versión {appVersion}
        </Txt>
      </View>
    </PhoneScreen>
  )
}
