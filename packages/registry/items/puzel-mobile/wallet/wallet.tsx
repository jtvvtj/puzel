import { useState } from 'react'
import { Pressable, View } from 'react-native-web'
import { Avatar, IconButton, PhoneScreen, SectionTitle, Sym, TabBar, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type WalletProps = {
  userName?: string
  balance?: string
  cardHolder?: string
  accent?: string
  dark?: boolean
}

const TX = [
  { n: 'Jumbo Costanera', c: 'Supermercado', a: -38420, t: 'Hoy, 18:20', e: '🛒', col: '#22c55e' },
  { n: 'Sueldo noviembre', c: 'Ingreso', a: 1450000, t: 'Hoy, 09:00', e: '💼', col: '#3b82f6' },
  { n: 'Spotify', c: 'Suscripción', a: -6390, t: 'Ayer', e: '🎵', col: '#10b981' },
  { n: 'Metro de Santiago', c: 'Transporte', a: -15000, t: 'Ayer', e: '🚇', col: '#ef4444' },
  { n: 'Transferencia a Tomás', c: 'Transferencia', a: -25000, t: '12 nov', e: '↗', col: '#8b5cf6' },
]

/** Billetera: saldo con ocultar, tarjeta, acciones rápidas, contactos y movimientos. */
export function Wallet({ userName = 'Camila', balance = '$1.284.530', cardHolder = 'CAMILA ROJAS', accent = '#7c3aed', dark = true }: WalletProps) {
  const p = pal(dark)
  const [hide, setHide] = useState(false)
  return (
    <PhoneScreen
      bg={p.bg}
      dark={dark}
      footer={<TabBar accent={accent} bg={p.bg} border={p.border} muted={p.muted} items={[{ icon: '⌂', label: 'Inicio' }, { icon: '📊', label: 'Análisis' }, { icon: '💳', label: 'Tarjetas' }, { icon: '◉', label: 'Perfil' }]} />}
    >
      <View style={{ paddingHorizontal: 18, gap: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar name={`${userName} Rojas`} color={accent} size={42} />
          <View style={{ flex: 1 }}>
            <Txt size={13} color={p.muted}>
              Bienvenida de vuelta
            </Txt>
            <Txt size={17} weight="800" color={p.text}>
              {userName}
            </Txt>
          </View>
          <IconButton icon="🔔" color={p.text} bg={p.surface} badge={1} />
        </View>
        <View style={{ borderRadius: 26, padding: 22, gap: 18, backgroundColor: accent, backgroundImage: `linear-gradient(135deg, ${accent} 0%, #db2777 100%)`, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', right: -40, top: -40, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.12)' }} />
          <View style={{ position: 'absolute', right: 30, bottom: -60, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.08)' }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Txt size={13} color="rgba(255,255,255,0.85)">
              Saldo disponible
            </Txt>
            <Pressable onPress={() => setHide(!hide)}>
              <Sym c={hide ? '🙈' : '👁'} size={16} />
            </Pressable>
          </View>
          <Txt size={34} weight="800" color="#ffffff">
            {hide ? '$ • • • • • •' : balance}
          </Txt>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <View>
              <Txt size={12} color="rgba(255,255,255,0.75)">
                •••• 7731
              </Txt>
              <Txt size={13} weight="700" color="#ffffff">
                {cardHolder}
              </Txt>
            </View>
            <View style={{ flexDirection: 'row' }}>
              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: '#ef4444', opacity: 0.9 }} />
              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: '#f59e0b', opacity: 0.9, marginLeft: -10 }} />
            </View>
          </View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {[
            ['↗', 'Enviar'],
            ['↙', 'Recibir'],
            ['＋', 'Recargar'],
            ['⋯', 'Más'],
          ].map(([i, l]) => (
            <View key={l} style={{ alignItems: 'center', gap: 6 }}>
              <IconButton icon={i!} color={accent} bg={alpha(accent, dark ? 0.22 : 0.12)} size={56} />
              <Txt size={12} weight="600" color={p.text}>
                {l}
              </Txt>
            </View>
          ))}
        </View>
        <View>
          <SectionTitle title="Movimientos" action="Ver todos" color={p.text} accent={accent} />
          {TX.map((t) => (
            <View key={t.n} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
              <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: alpha(t.col, 0.16), alignItems: 'center', justifyContent: 'center' }}>
                <Sym c={t.e} size={19} color={t.col} />
              </View>
              <View style={{ flex: 1 }}>
                <Txt size={15} weight="600" color={p.text}>
                  {t.n}
                </Txt>
                <Txt size={12} color={p.muted}>
                  {t.c} · {t.t}
                </Txt>
              </View>
              <Txt size={15} weight="700" color={t.a > 0 ? '#22c55e' : p.text}>
                {hide ? '•••' : `${t.a > 0 ? '+' : '−'}$${Math.abs(t.a).toLocaleString('es-CL')}`}
              </Txt>
            </View>
          ))}
        </View>
      </View>
    </PhoneScreen>
  )
}
