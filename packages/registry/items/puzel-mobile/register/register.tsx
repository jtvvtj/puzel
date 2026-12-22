import { useState } from 'react'
import { Pressable, View } from 'react-native-web'
import { Bar, Btn, Field, Header, PhoneScreen, Sym, Txt, pal } from '@reg/puzel-mobile/kit/kit'

export type RegisterProps = {
  title?: string
  subtitle?: string
  accent?: string
  dark?: boolean
  buttonLabel?: string
  termsText?: string
}

function strength(p: string): number {
  let s = 0
  if (p.length >= 8) s++
  if (/[A-Z]/.test(p)) s++
  if (/\d/.test(p)) s++
  if (/[^A-Za-z0-9]/.test(p)) s++
  return s
}

/** Registro con nombre, correo, contraseña con medidor de seguridad y aceptación de términos. */
export function Register({
  title = 'Crea tu cuenta',
  subtitle = 'Solo te tomará un minuto. Sin tarjeta de crédito.',
  accent = '#0d9488',
  dark = false,
  buttonLabel = 'Crear cuenta',
  termsText = 'Acepto los Términos de servicio y la Política de privacidad',
}: RegisterProps) {
  const p = pal(dark)
  const [name, setName] = useState('Matías González')
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('Viaje2026')
  const [ok, setOk] = useState(false)
  const st = strength(pass)
  const label = ['Muy débil', 'Débil', 'Aceptable', 'Buena', 'Excelente'][st]!
  const color = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#16a34a'][st]!
  return (
    <PhoneScreen bg={p.bg} dark={dark} header={<Header left="‹" color={p.text} />}>
      <View style={{ paddingHorizontal: 24, gap: 24 }}>
        <View style={{ gap: 6 }}>
          <Txt size={28} weight="800" color={p.text}>
            {title}
          </Txt>
          <Txt size={15} color={p.muted}>
            {subtitle}
          </Txt>
        </View>
        <View style={{ gap: 14 }}>
          <Field label="Nombre completo" icon="👤" value={name} onChangeText={setName} placeholder="Tu nombre" dark={dark} accent={accent} />
          <Field label="Correo electrónico" icon="✉" value={email} onChangeText={setEmail} placeholder="tu@correo.cl" keyboardType="email-address" dark={dark} accent={accent} />
          <Field label="Contraseña" icon="🔒" value={pass} onChangeText={setPass} placeholder="Mínimo 8 caracteres" secure dark={dark} accent={accent} />
          <View style={{ gap: 6 }}>
            <Bar value={(st / 4) * 100} color={color} track={p.border} height={6} />
            <Txt size={12} weight="600" color={color}>
              Seguridad: {label}
            </Txt>
          </View>
        </View>
        <View style={{ gap: 8 }}>
          {[
            ['Al menos 8 caracteres', pass.length >= 8],
            ['Una mayúscula', /[A-Z]/.test(pass)],
            ['Un número', /\d/.test(pass)],
          ].map(([t, v]) => (
            <View key={String(t)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Sym c={v ? '✓' : '○'} size={13} color={v ? '#16a34a' : p.muted} />
              <Txt size={13} color={v ? p.text : p.muted}>
                {String(t)}
              </Txt>
            </View>
          ))}
        </View>
        <Pressable onPress={() => setOk(!ok)} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
          <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: ok ? accent : p.border, backgroundColor: ok ? accent : 'transparent', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
            {ok ? <Sym c="✓" size={12} color="#ffffff" /> : null}
          </View>
          <View style={{ flex: 1 }}>
            <Txt size={13} color={p.muted}>
              {termsText}
            </Txt>
          </View>
        </Pressable>
        <Btn label={buttonLabel} color={accent} disabled={!ok} />
        <Txt size={14} color={p.muted} align="center">
          ¿Ya tienes cuenta? <Txt size={14} weight="700" color={accent}>Inicia sesión</Txt>
        </Txt>
      </View>
    </PhoneScreen>
  )
}
