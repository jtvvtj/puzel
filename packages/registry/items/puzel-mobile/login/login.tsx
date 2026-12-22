import { useState } from 'react'
import { Pressable, View } from 'react-native-web'
import { Btn, Field, PhoneScreen, Sym, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type LoginProps = {
  title?: string
  subtitle?: string
  accent?: string
  dark?: boolean
  buttonLabel?: string
  showSocial?: boolean
}

/** Inicio de sesión con correo/contraseña, mostrar contraseña, recordar y accesos sociales. */
export function Login({
  title = 'Hola de nuevo 👋',
  subtitle = 'Ingresa a tu cuenta para continuar donde lo dejaste.',
  accent = '#4f46e5',
  dark = false,
  buttonLabel = 'Iniciar sesión',
  showSocial = true,
}: LoginProps) {
  const p = pal(dark)
  const [email, setEmail] = useState('camila.rojas@correo.cl')
  const [pass, setPass] = useState('')
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(true)
  const [sent, setSent] = useState(false)
  return (
    <PhoneScreen bg={p.bg} dark={dark}>
      <View style={{ paddingHorizontal: 24, paddingTop: 28, gap: 28 }}>
        <View style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: accent, alignItems: 'center', justifyContent: 'center' }}>
          <Sym c="◆" size={26} color="#ffffff" />
        </View>
        <View style={{ gap: 8 }}>
          <Txt size={30} weight="800" color={p.text}>
            {title}
          </Txt>
          <Txt size={15} color={p.muted}>
            {subtitle}
          </Txt>
        </View>
        <View style={{ gap: 16 }}>
          <Field label="Correo electrónico" icon="✉" value={email} onChangeText={setEmail} placeholder="tu@correo.cl" keyboardType="email-address" dark={dark} accent={accent} />
          <Field
            label="Contraseña"
            icon="🔒"
            value={pass}
            onChangeText={setPass}
            placeholder="••••••••"
            secure={!show}
            dark={dark}
            accent={accent}
            right={
              <Pressable onPress={() => setShow(!show)}>
                <Txt size={13} weight="600" color={accent}>
                  {show ? 'Ocultar' : 'Mostrar'}
                </Txt>
              </Pressable>
            }
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Pressable onPress={() => setRemember(!remember)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: remember ? accent : p.border, backgroundColor: remember ? accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {remember ? <Sym c="✓" size={12} color="#ffffff" /> : null}
              </View>
              <Txt size={13} color={p.text}>
                Recordarme
              </Txt>
            </Pressable>
            <Txt size={13} weight="600" color={accent}>
              ¿Olvidaste tu contraseña?
            </Txt>
          </View>
        </View>
        <Btn label={sent ? 'Ingresando…' : buttonLabel} color={accent} onPress={() => setSent(!sent)} />
        {showSocial ? (
          <View style={{ gap: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: p.border }} />
              <Txt size={12} color={p.muted}>
                o continúa con
              </Txt>
              <View style={{ flex: 1, height: 1, backgroundColor: p.border }} />
            </View>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              {[
                { l: 'Google', i: 'G', c: '#ea4335' },
                { l: 'Apple', i: '', c: p.text },
              ].map((s) => (
                <Pressable key={s.l} style={{ flex: 1, height: 50, borderRadius: 14, borderWidth: 1.5, borderColor: p.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: dark ? p.surface : '#ffffff' }}>
                  <Txt size={17} weight="800" color={s.c}>
                    {s.i || '●'}
                  </Txt>
                  <Txt size={14} weight="600" color={p.text}>
                    {s.l}
                  </Txt>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
        <Txt size={14} color={p.muted} align="center">
          ¿No tienes cuenta? <Txt size={14} weight="700" color={accent}>Regístrate</Txt>
        </Txt>
        <View style={{ padding: 12, borderRadius: 12, backgroundColor: alpha(accent, 0.08) }}>
          <Txt size={12} color={p.muted} align="center">
            Protegemos tu cuenta con verificación en dos pasos.
          </Txt>
        </View>
      </View>
    </PhoneScreen>
  )
}
