import { useState } from 'react'
import { View } from 'react-native-web'
import { Avatar as GsAvatar, AvatarBadge, AvatarFallbackText } from '@reg/gluestack/avatar/avatar'
import { Btn, Header, PhoneScreen, Segmented, Thumb, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type ProfileProps = {
  name?: string
  handle?: string
  bio?: string
  accent?: string
  dark?: boolean
  followers?: number
  following?: number
}

const GRID = [
  ['#f97316', '☕'],
  ['#0ea5e9', '🌊'],
  ['#22c55e', '🌿'],
  ['#a855f7', '🎧'],
  ['#ef4444', '🍕'],
  ['#eab308', '🌻'],
  ['#14b8a6', '🚲'],
  ['#6366f1', '📚'],
  ['#ec4899', '🌸'],
] as const

/** Perfil de usuario con portada, avatar (gluestack), estadísticas, seguir y grilla de publicaciones. */
export function Profile({
  name = 'Antonia Herrera',
  handle = '@anto.herrera',
  bio = 'Diseñadora UX en Santiago 🇨🇱 · Fotografía análoga, café de especialidad y bici los domingos.',
  accent = '#2563eb',
  dark = false,
  followers = 12480,
  following = 318,
}: ProfileProps) {
  const p = pal(dark)
  const [follow, setFollow] = useState(false)
  const [tab, setTab] = useState(0)
  const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace('.', ',')} mil` : String(n))
  return (
    <PhoneScreen bg={p.bg} dark={dark}>
      <View style={{ height: 130, marginHorizontal: 14, borderRadius: 24, backgroundColor: accent, backgroundImage: `linear-gradient(120deg, ${accent}, ${alpha(accent, 0.45)}, #f472b6)` }}>
        <Header left="‹" right="⋯" color="#ffffff" />
      </View>
      <View style={{ alignItems: 'center', marginTop: -46, gap: 6, paddingHorizontal: 24 }}>
        <View style={{ borderRadius: 60, borderWidth: 4, borderColor: p.bg }}>
          <GsAvatar size="xl" color={accent}>
            <AvatarFallbackText>{name}</AvatarFallbackText>
            <AvatarBadge />
          </GsAvatar>
        </View>
        <Txt size={22} weight="800" color={p.text}>
          {name}
        </Txt>
        <Txt size={14} color={p.muted}>
          {handle}
        </Txt>
        <Txt size={14} color={p.text} align="center" style={{ marginTop: 4 }}>
          {bio}
        </Txt>
      </View>
      <View style={{ flexDirection: 'row', marginHorizontal: 24, marginTop: 18, paddingVertical: 14, borderRadius: 18, backgroundColor: p.surface }}>
        {[
          ['Publicaciones', '214'],
          ['Seguidores', fmt(followers + (follow ? 1 : 0))],
          ['Siguiendo', fmt(following)],
        ].map(([l, v]) => (
          <View key={l} style={{ flex: 1, alignItems: 'center' }}>
            <Txt size={18} weight="800" color={p.text}>
              {v}
            </Txt>
            <Txt size={12} color={p.muted}>
              {l}
            </Txt>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 10, marginHorizontal: 24, marginTop: 16 }}>
        <View style={{ flex: 1 }}>
          <Btn size="md" label={follow ? 'Siguiendo' : 'Seguir'} variant={follow ? 'outline' : 'solid'} color={accent} onPress={() => setFollow(!follow)} />
        </View>
        <View style={{ flex: 1 }}>
          <Btn size="md" label="Mensaje" variant="soft" color={accent} />
        </View>
      </View>
      <View style={{ marginHorizontal: 24, marginTop: 20, marginBottom: 12 }}>
        <Segmented options={['Fotos', 'Guardados', 'Etiquetas']} value={tab} onChange={setTab} accent={accent} bg={p.surface} muted={p.muted} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, paddingHorizontal: 14 }}>
        {(tab === 0 ? GRID : [...GRID].reverse()).map(([c, e], i) => (
          <View key={i} style={{ width: '32.4%' }}>
            <Thumb color={c} emoji={e} w="100%" h={110} radius={10} />
          </View>
        ))}
      </View>
    </PhoneScreen>
  )
}
