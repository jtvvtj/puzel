import { useState } from 'react'
import { Pressable, View } from 'react-native-web'
import { IconButton, PhoneScreen, Sym, TabBar, Txt, alpha } from '@reg/puzel-mobile/kit/kit'

export type PlaylistProps = {
  title?: string
  owner?: string
  description?: string
  accent?: string
}

const TRACKS = [
  { n: 'Luz de Valparaíso', a: 'Los Cerros', d: '3:34', e: true },
  { n: 'Mar adentro', a: 'Florencia Vidal', d: '4:02' },
  { n: 'Neblina en Chiloé', a: 'Austral Trío', d: '3:47', e: true },
  { n: 'Bicicleta', a: 'Club Domingo', d: '2:58' },
  { n: 'Cordillera', a: 'Los Cerros', d: '5:11' },
  { n: 'Ventana al sur', a: 'Amaro', d: '3:20' },
  { n: 'Ruta 5', a: 'Florencia Vidal', d: '4:15' },
]

/** Playlist estilo app de música: portada, acciones, lista de canciones y mini reproductor. */
export function Playlist({ title = 'Domingo lento', owner = 'Creada por Antonia · 7 canciones, 27 min', description = 'Indie chileno para una tarde de café y lluvia.', accent = '#22c55e' }: PlaylistProps) {
  const [cur, setCur] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [liked, setLiked] = useState<Record<number, boolean>>({ 0: true, 2: true })
  const track = TRACKS[cur]!
  return (
    <PhoneScreen
      bg="#0a0a0a"
      dark
      backgroundImage={`linear-gradient(180deg, ${alpha(accent, 0.5)} 0%, #0a0a0a 45%)`}
      footer={
        <View>
          <Pressable onPress={() => setPlaying(!playing)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 8, marginBottom: 6, padding: 8, borderRadius: 12, backgroundColor: '#3f1d2b' }}>
            <View style={{ width: 40, height: 40, borderRadius: 8, backgroundColor: accent, alignItems: 'center', justifyContent: 'center' }}>
              <Sym c="♪" size={18} color="#0a0a0a" />
            </View>
            <View style={{ flex: 1 }}>
              <Txt size={14} weight="700" color="#ffffff" lines={1}>
                {track.n}
              </Txt>
              <Txt size={12} color="rgba(255,255,255,0.7)">
                {track.a}
              </Txt>
            </View>
            <Sym c="🎧" size={18} color="#ffffff" />
            <Sym c={playing ? '❚❚' : '▶'} size={20} color="#ffffff" style={{ marginHorizontal: 8 }} />
          </Pressable>
          <TabBar accent="#ffffff" bg="#0a0a0a" border="#0a0a0a" muted="#a3a3a3" active={2} items={[{ icon: '⌂', label: 'Inicio' }, { icon: '⌕', label: 'Buscar' }, { icon: '▤', label: 'Biblioteca' }]} />
        </View>
      }
    >
      <View style={{ paddingHorizontal: 18, gap: 18 }}>
        <View style={{ flexDirection: 'row' }}>
          <IconButton icon="‹" color="#ffffff" />
        </View>
        <View style={{ alignSelf: 'center', width: 220, height: 220, borderRadius: 8, overflow: 'hidden', flexDirection: 'row', flexWrap: 'wrap', boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}>
          {[
            ['#f43f5e', '🌙'],
            ['#0ea5e9', '🌊'],
            ['#f59e0b', '☕'],
            ['#14b8a6', '🌿'],
          ].map(([c, e]) => (
            <View key={c} style={{ width: 110, height: 110, backgroundColor: c, alignItems: 'center', justifyContent: 'center' }}>
              <Sym c={e!} size={44} />
            </View>
          ))}
        </View>
        <View style={{ gap: 4 }}>
          <Txt size={26} weight="800" color="#ffffff">
            {title}
          </Txt>
          <Txt size={13} color="rgba(255,255,255,0.7)">
            {description}
          </Txt>
          <Txt size={12} weight="600" color="rgba(255,255,255,0.6)">
            {owner}
          </Txt>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <IconButton icon="♡" color="#ffffff" />
          <IconButton icon="⤓" color="#ffffff" />
          <IconButton icon="⋯" color="#ffffff" />
          <View style={{ flex: 1 }} />
          <IconButton icon="⤮" color={accent} />
          <Pressable onPress={() => setPlaying(!playing)} style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: accent, alignItems: 'center', justifyContent: 'center' }}>
            <Sym c={playing ? '❚❚' : '▶'} size={22} color="#0a0a0a" />
          </Pressable>
        </View>
        <View>
          {TRACKS.map((tr, i) => (
            <Pressable key={tr.n} onPress={() => { setCur(i); setPlaying(true) }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 }}>
              <View style={{ flex: 1 }}>
                <Txt size={15} weight="600" color={i === cur ? accent : '#ffffff'} lines={1}>
                  {tr.n}
                </Txt>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {tr.e ? (
                    <View style={{ paddingHorizontal: 4, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.6)' }}>
                      <Txt size={9} weight="800" color="#0a0a0a">
                        E
                      </Txt>
                    </View>
                  ) : null}
                  <Txt size={13} color="rgba(255,255,255,0.6)">
                    {tr.a} · {tr.d}
                  </Txt>
                </View>
              </View>
              <IconButton icon={liked[i] ? '♥' : '♡'} size={34} color={liked[i] ? accent : 'rgba(255,255,255,0.6)'} onPress={() => setLiked({ ...liked, [i]: !liked[i] })} />
            </Pressable>
          ))}
        </View>
      </View>
    </PhoneScreen>
  )
}
