import { useState } from 'react'
import { Pressable, View } from 'react-native-web'
import { Btn, Header, PhoneScreen, Sym, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type OtpVerificationProps = {
  title?: string
  phone?: string
  accent?: string
  dark?: boolean
  length?: number
}

/** Verificación por código SMS con teclado numérico propio y reenvío. */
export function OtpVerification({ title = 'Verifica tu número', phone = '+56 9 8765 4321', accent = '#7c3aed', dark = false, length = 4 }: OtpVerificationProps) {
  const p = pal(dark)
  const n = Math.max(4, Math.min(6, Math.round(length)))
  const [code, setCode] = useState('27')
  const press = (k: string) => {
    if (k === '⌫') setCode(code.slice(0, -1))
    else if (code.length < n) setCode(code + k)
  }
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫']
  return (
    <PhoneScreen bg={p.bg} dark={dark} scroll={false} header={<Header left="‹" color={p.text} />}>
      <View style={{ paddingHorizontal: 24, gap: 10, alignItems: 'center' }}>
        <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: alpha(accent, 0.12), alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
          <Sym c="💬" size={32} />
        </View>
        <Txt size={26} weight="800" color={p.text} align="center">
          {title}
        </Txt>
        <Txt size={14} color={p.muted} align="center">
          Enviamos un código de {n} dígitos a{'\n'}
          <Txt size={14} weight="700" color={p.text}>
            {phone}
          </Txt>
        </Txt>
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 22 }}>
          {Array.from({ length: n }).map((_, i) => {
            const ch = code[i]
            const active = i === code.length
            return (
              <View key={i} style={{ width: n > 4 ? 46 : 60, height: 64, borderRadius: 16, borderWidth: 2, borderColor: active ? accent : ch ? alpha(accent, 0.4) : p.border, backgroundColor: dark ? p.surface : '#f8fafc', alignItems: 'center', justifyContent: 'center' }}>
                <Txt size={26} weight="800" color={p.text}>
                  {ch ?? ''}
                </Txt>
              </View>
            )
          })}
        </View>
        <Txt size={13} color={p.muted} style={{ marginTop: 14 }}>
          ¿No te llegó? <Txt size={13} weight="700" color={accent}>Reenviar en 0:42</Txt>
        </Txt>
      </View>
      <View style={{ flex: 1 }} />
      <View style={{ paddingHorizontal: 24, paddingBottom: 8 }}>
        <Btn label="Verificar" color={accent} disabled={code.length < n} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 20, paddingTop: 10, backgroundColor: dark ? p.surface : '#f1f5f9' }}>
        {keys.map((k, i) => (
          <Pressable key={i} onPress={() => k && press(k)} style={({ pressed }: { pressed: boolean }) => ({ width: '33.33%', height: 54, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: pressed && k ? alpha(accent, 0.12) : 'transparent' })}>
            <Txt size={24} weight="600" color={p.text}>
              {k}
            </Txt>
          </Pressable>
        ))}
      </View>
    </PhoneScreen>
  )
}
