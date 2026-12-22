import { useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native-web'
import { Avatar, IconButton, PhoneScreen, Sym, TabBar, Thumb, Txt, pal } from '@reg/puzel-mobile/kit/kit'

export type HomeFeedProps = {
  appName?: string
  accent?: string
  dark?: boolean
  showStories?: boolean
}

const STORIES = [
  { n: 'Tu historia', c: '#94a3b8' },
  { n: 'Valentina Soto', c: '#ec4899' },
  { n: 'Diego Muñoz', c: '#f59e0b' },
  { n: 'Fernanda Lagos', c: '#10b981' },
  { n: 'Joaquín Pérez', c: '#3b82f6' },
  { n: 'Isidora Vera', c: '#8b5cf6' },
]

const POSTS = [
  { user: 'Valentina Soto', place: 'Valparaíso', time: '2 h', color: '#f97316', emoji: '🌅', likes: 248, text: 'Atardecer desde el Cerro Alegre. Nunca me canso de esta vista 🧡', comments: 18 },
  { user: 'Diego Muñoz', place: 'Torres del Paine', time: '5 h', color: '#0ea5e9', emoji: '🏔️', likes: 1093, text: 'Día 3 del circuito W. Las piernas no dan más, pero valió cada paso.', comments: 64 },
]

/** Feed social con historias, publicaciones con me gusta/guardar y tab bar. */
export function HomeFeed({ appName = 'Momentos', accent = '#e11d48', dark = false, showStories = true }: HomeFeedProps) {
  const p = pal(dark)
  const [liked, setLiked] = useState<Record<number, boolean>>({ 1: true })
  const [saved, setSaved] = useState<Record<number, boolean>>({})
  return (
    <PhoneScreen
      bg={p.bg}
      dark={dark}
      header={
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingBottom: 8 }}>
          <Txt size={24} weight="800" color={p.text} style={{ flex: 1, fontStyle: 'italic' }}>
            {appName}
          </Txt>
          <IconButton icon="♡" color={p.text} badge={3} />
          <IconButton icon="✈" color={p.text} />
        </View>
      }
      footer={<TabBar accent={accent} bg={p.bg} border={p.border} items={[{ icon: '⌂', label: 'Inicio' }, { icon: '⌕', label: 'Buscar' }, { icon: '⊕', label: 'Crear' }, { icon: '▶', label: 'Reels' }, { icon: '◉', label: 'Perfil' }]} />}
    >
      {showStories ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, gap: 14, paddingVertical: 8 }} style={{ borderBottomWidth: 1, borderBottomColor: p.border }}>
          {STORIES.map((s, i) => (
            <View key={s.n} style={{ alignItems: 'center', gap: 4, width: 70 }}>
              <View style={{ padding: 2.5, borderRadius: 40, backgroundColor: i === 0 ? 'transparent' : accent, backgroundImage: i === 0 ? undefined : `linear-gradient(45deg, #f59e0b, ${accent}, #8b5cf6)` }}>
                <View style={{ padding: 2, borderRadius: 40, backgroundColor: p.bg }}>
                  <Avatar name={s.n} color={s.c} size={58} />
                </View>
              </View>
              <Txt size={11} color={p.text} lines={1}>
                {s.n.split(' ')[0]}
              </Txt>
            </View>
          ))}
        </ScrollView>
      ) : null}
      {POSTS.map((post, i) => (
        <View key={post.user} style={{ paddingVertical: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, marginBottom: 10 }}>
            <Avatar name={post.user} color={STORIES[i + 1]!.c} size={36} />
            <View style={{ flex: 1 }}>
              <Txt size={14} weight="700" color={p.text}>
                {post.user}
              </Txt>
              <Txt size={12} color={p.muted}>
                {post.place} · {post.time}
              </Txt>
            </View>
            <Sym c="⋯" size={20} color={p.text} />
          </View>
          <Thumb color={post.color} emoji={post.emoji} w="100%" h={300} radius={0} />
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingTop: 6 }}>
            <IconButton icon={liked[i] ? '♥' : '♡'} color={liked[i] ? accent : p.text} onPress={() => setLiked({ ...liked, [i]: !liked[i] })} />
            <IconButton icon="💬" color={p.text} />
            <IconButton icon="↗" color={p.text} />
            <View style={{ flex: 1 }} />
            <IconButton icon={saved[i] ? '★' : '☆'} color={p.text} onPress={() => setSaved({ ...saved, [i]: !saved[i] })} />
          </View>
          <View style={{ paddingHorizontal: 14, gap: 4 }}>
            <Txt size={14} weight="700" color={p.text}>
              {(post.likes + (liked[i] ? 1 : 0)).toLocaleString('es-CL')} me gusta
            </Txt>
            <Txt size={14} color={p.text}>
              <Txt size={14} weight="700" color={p.text}>
                {post.user.split(' ')[0]!.toLowerCase()}
              </Txt>{' '}
              {post.text}
            </Txt>
            <Pressable>
              <Txt size={13} color={p.muted}>
                Ver los {post.comments} comentarios
              </Txt>
            </Pressable>
          </View>
        </View>
      ))}
    </PhoneScreen>
  )
}
