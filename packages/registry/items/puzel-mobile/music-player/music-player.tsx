import { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native-web'
import { Header, IconButton, PhoneScreen, Sym, Txt, alpha } from '@reg/puzel-mobile/kit/kit'

export type MusicPlayerProps = {
  song?: string
  artist?: string
  album?: string
  accent?: string
  duration?: number
  autoplay?: boolean
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** Reproductor a pantalla completa: carátula, barra de progreso que avanza, controles y letra. */
export function MusicPlayer({ song = 'Luz de Valparaíso', artist = 'Los Cerros', album = 'Puerto de noche', accent = '#f43f5e', duration = 214, autoplay = false }: MusicPlayerProps) {
  const [playing, setPlaying] = useState(autoplay)
  const [t, setT] = useState(71)
  const [liked, setLiked] = useState(true)
  const [shuffle, setShuffle] = useState(false)
  const [repeat, setRepeat] = useState(true)
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => setT((v) => (v + 1 >= duration ? 0 : v + 1)), 1000)
    return () => clearInterval(id)
  }, [playing, duration])
  const pct = (t / duration) * 100
  return (
    <PhoneScreen bg="#120a10" dark scroll={false} backgroundImage={`linear-gradient(180deg, ${alpha(accent, 0.55)} 0%, #120a10 62%)`}>
      <Header left="⌄" title="Reproduciendo desde" subtitle={album} right="⋯" color="#ffffff" />
      <View style={{ paddingHorizontal: 28, gap: 26, flex: 1, justifyContent: 'center' }}>
        <View
          style={{
            alignSelf: 'center',
            width: 300,
            height: 300,
            borderRadius: 24,
            backgroundColor: accent,
            backgroundImage: `linear-gradient(145deg, #fbbf24 0%, ${accent} 48%, #4c1d95 100%)`,
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: `0 30px 60px -10px ${alpha(accent, 0.6)}`,
            transform: [{ scale: playing ? 1 : 0.94 }],
            ...({ transitionDuration: '300ms' } as object),
          }}
        >
          <Sym c="🌙" size={90} />
          <Txt size={13} weight="800" color="rgba(255,255,255,0.85)" style={{ position: 'absolute', bottom: 18, letterSpacing: 4 }}>
            {album.toUpperCase()}
          </Txt>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Txt size={24} weight="800" color="#ffffff" lines={1}>
              {song}
            </Txt>
            <Txt size={16} color="rgba(255,255,255,0.7)">
              {artist}
            </Txt>
          </View>
          <IconButton icon={liked ? '♥' : '♡'} color={liked ? accent : '#ffffff'} onPress={() => setLiked(!liked)} />
        </View>
        <View style={{ gap: 8 }}>
          <Pressable
            onPress={(e: { nativeEvent: { locationX?: number } }) => {
              const x = e.nativeEvent.locationX
              if (typeof x === 'number') setT(Math.round((x / 334) * duration))
            }}
            style={{ height: 16, justifyContent: 'center' }}
          >
            <View style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.25)' }}>
              <View style={{ width: `${pct}%`, height: 4, borderRadius: 2, backgroundColor: '#ffffff' }} />
            </View>
            <View style={{ position: 'absolute', left: `${pct}%`, width: 14, height: 14, borderRadius: 7, backgroundColor: '#ffffff', transform: [{ translateX: -7 }] }} />
          </Pressable>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt size={12} color="rgba(255,255,255,0.6)">
              {fmt(t)}
            </Txt>
            <Txt size={12} color="rgba(255,255,255,0.6)">
              −{fmt(duration - t)}
            </Txt>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <IconButton icon="⤮" color={shuffle ? accent : 'rgba(255,255,255,0.7)'} onPress={() => setShuffle(!shuffle)} />
          <IconButton icon="⏮" color="#ffffff" size={52} onPress={() => setT(0)} />
          <Pressable onPress={() => setPlaying(!playing)} style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' }}>
            <Sym c={playing ? '❚❚' : '▶'} size={28} color="#120a10" />
          </Pressable>
          <IconButton icon="⏭" color="#ffffff" size={52} onPress={() => setT(0)} />
          <IconButton icon="↻" color={repeat ? accent : 'rgba(255,255,255,0.7)'} onPress={() => setRepeat(!repeat)} />
        </View>
      </View>
      <View style={{ marginHorizontal: 18, marginBottom: 6, padding: 16, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.08)', gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt size={13} weight="800" color="#ffffff">
            Letra
          </Txt>
          <Sym c="⤢" size={14} color="#ffffff" />
        </View>
        <Txt size={16} weight="700" color="#ffffff">
          Subo los cerros con la noche encima,
        </Txt>
        <Txt size={16} weight="700" color="rgba(255,255,255,0.45)">
          las luces del puerto me guían de vuelta…
        </Txt>
      </View>
    </PhoneScreen>
  )
}
