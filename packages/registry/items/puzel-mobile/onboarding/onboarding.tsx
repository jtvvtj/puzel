import { useState } from 'react'
import { Pressable, View } from 'react-native-web'
import { Btn, PhoneScreen, Sym, Txt, alpha } from '@reg/puzel-mobile/kit/kit'

export type OnboardingProps = {
  appName?: string
  accent?: string
  dark?: boolean
  slide1Title?: string
  slide1Text?: string
  slide2Title?: string
  slide2Text?: string
  slide3Title?: string
  slide3Text?: string
  ctaLabel?: string
}

/** Onboarding de 3 pasos con ilustración, indicadores y botones Saltar/Siguiente. */
export function Onboarding({
  appName = 'Rumbo',
  accent = '#4f46e5',
  dark = false,
  slide1Title = 'Planifica tus viajes en minutos',
  slide1Text = 'Itinerarios, reservas y mapas en un solo lugar, incluso sin conexión.',
  slide2Title = 'Comparte gastos sin enredos',
  slide2Text = 'Divide cuentas con tu grupo y sabe al instante quién le debe a quién.',
  slide3Title = 'Descubre lugares únicos',
  slide3Text = 'Recomendaciones de viajeros reales según tus gustos y tu presupuesto.',
  ctaLabel = 'Comenzar',
}: OnboardingProps) {
  const [step, setStep] = useState(0)
  const slides = [
    { t: slide1Title, d: slide1Text, e: '🗺️', c: accent },
    { t: slide2Title, d: slide2Text, e: '💸', c: '#0ea5e9' },
    { t: slide3Title, d: slide3Text, e: '🏝️', c: '#f59e0b' },
  ]
  const s = slides[step]!
  const fg = dark ? '#f8fafc' : '#0f172a'
  const muted = dark ? '#94a3b8' : '#64748b'
  const last = step === slides.length - 1
  return (
    <PhoneScreen bg={dark ? '#0b0b10' : '#ffffff'} dark={dark} scroll={false}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingTop: 6 }}>
        <Txt size={18} weight="800" color={fg}>
          {appName}
        </Txt>
        {!last ? (
          <Pressable onPress={() => setStep(slides.length - 1)}>
            <Txt size={14} weight="600" color={muted}>
              Saltar
            </Txt>
          </Pressable>
        ) : null}
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 }}>
        <View style={{ width: 260, height: 260, borderRadius: 130, backgroundColor: alpha(s.c, 0.12), alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 190, height: 190, borderRadius: 95, backgroundColor: alpha(s.c, 0.2), alignItems: 'center', justifyContent: 'center' }}>
            <Sym c={s.e} size={92} />
          </View>
          <View style={{ position: 'absolute', top: 24, right: 18, width: 46, height: 46, borderRadius: 14, backgroundColor: s.c, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '12deg' }] }}>
            <Sym c="✦" size={20} color="#ffffff" />
          </View>
        </View>
        <View style={{ marginTop: 44, gap: 12 }}>
          <Txt size={28} weight="800" color={fg} align="center">
            {s.t}
          </Txt>
          <Txt size={15} color={muted} align="center">
            {s.d}
          </Txt>
        </View>
      </View>
      <View style={{ paddingHorizontal: 24, paddingBottom: 18, gap: 22 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
          {slides.map((_, i) => (
            <Pressable key={i} onPress={() => setStep(i)}>
              <View style={{ width: i === step ? 28 : 8, height: 8, borderRadius: 4, backgroundColor: i === step ? accent : alpha(accent, 0.25) }} />
            </Pressable>
          ))}
        </View>
        <Btn label={last ? ctaLabel : 'Siguiente'} iconRight="→" color={accent} onPress={() => setStep(last ? 0 : step + 1)} />
        <Txt size={13} color={muted} align="center">
          ¿Ya tienes cuenta? <Txt size={13} weight="700" color={accent}>Inicia sesión</Txt>
        </Txt>
      </View>
    </PhoneScreen>
  )
}
