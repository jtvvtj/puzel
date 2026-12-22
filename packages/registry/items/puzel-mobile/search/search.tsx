import { useState } from 'react'
import { Pressable, TextInput, View } from 'react-native-web'
import { Chip, FONT, PhoneScreen, SectionTitle, Sym, Thumb, Txt, pal } from '@reg/puzel-mobile/kit/kit'

export type SearchProps = {
  placeholder?: string
  accent?: string
  dark?: boolean
  initialQuery?: string
}

const RECENT = ['empanadas de pino', 'café de especialidad', 'sushi delivery', 'pizzería napolitana']
const TRENDING = ['🔥 Completos', '🥟 Dumplings', '🌮 Tacos', '🍦 Helados', '🥗 Vegano', '🍔 Smash burger']
const PLACES = [
  { n: 'Fuente Alemana', d: 'Sándwiches · Plaza Italia', r: 4.7, e: '🥪', c: '#f59e0b', tags: 'sandwich lomito completos' },
  { n: 'Café Altura', d: 'Café de especialidad · Lastarria', r: 4.8, e: '☕', c: '#92400e', tags: 'café de especialidad' },
  { n: 'Kintaro Sushi', d: 'Japonesa · Providencia', r: 4.6, e: '🍣', c: '#ef4444', tags: 'sushi delivery japonesa' },
  { n: 'Masa Madre', d: 'Pizzería napolitana · Ñuñoa', r: 4.9, e: '🍕', c: '#16a34a', tags: 'pizza pizzería napolitana' },
  { n: 'La Empanadería', d: 'Chilena · Barrio Italia', r: 4.5, e: '🥟', c: '#ea580c', tags: 'empanadas de pino chilena' },
]

/** Búsqueda con historial, tendencias como chips y resultados filtrados en vivo. */
export function Search({ placeholder = 'Restaurantes, platos o barrios', accent = '#dc2626', dark = false, initialQuery = '' }: SearchProps) {
  const p = pal(dark)
  const [q, setQ] = useState(initialQuery)
  const [recent, setRecent] = useState(RECENT)
  const query = q.trim().toLowerCase()
  const results = PLACES.filter((x) => `${x.n} ${x.d} ${x.tags}`.toLowerCase().includes(query))
  return (
    <PhoneScreen bg={p.bg} dark={dark}>
      <View style={{ paddingHorizontal: 18, gap: 20, paddingTop: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, borderRadius: 14, borderWidth: 1.5, borderColor: query ? accent : p.border, backgroundColor: p.surface, paddingHorizontal: 14 }}>
            <Sym c="⌕" size={18} color={query ? accent : p.muted} />
            <TextInput value={q} onChangeText={setQ} placeholder={placeholder} placeholderTextColor={p.muted} style={{ flex: 1, fontSize: 15, color: p.text, fontFamily: FONT, ...({ outlineStyle: 'none' } as object) }} />
            {q ? (
              <Pressable onPress={() => setQ('')}>
                <Sym c="✕" size={13} color={p.muted} />
              </Pressable>
            ) : null}
          </View>
          <Txt size={14} weight="600" color={accent}>
            Cancelar
          </Txt>
        </View>
        {!query ? (
          <>
            <View>
              <SectionTitle title="Búsquedas recientes" action={recent.length ? 'Borrar' : undefined} onAction={() => setRecent([])} color={p.text} accent={accent} />
              {recent.map((r) => (
                <Pressable key={r} onPress={() => setQ(r)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
                  <Sym c="🕘" size={15} color={p.muted} />
                  <Txt size={15} color={p.text} style={{ flex: 1 }}>
                    {r}
                  </Txt>
                  <Sym c="↖" size={15} color={p.muted} />
                </Pressable>
              ))}
              {!recent.length ? (
                <Txt size={13} color={p.muted}>
                  Sin búsquedas recientes.
                </Txt>
              ) : null}
            </View>
            <View>
              <SectionTitle title="Tendencias en Santiago" color={p.text} />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {TRENDING.map((t) => (
                  <Chip key={t} label={t} dark={dark} onPress={() => setQ(t.slice(3).toLowerCase())} />
                ))}
              </View>
            </View>
          </>
        ) : (
          <View>
            <Txt size={13} color={p.muted} style={{ marginBottom: 8 }}>
              {results.length} resultado{results.length === 1 ? '' : 's'} para “{q}”
            </Txt>
            {results.map((x) => (
              <View key={x.n} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 }}>
                <Thumb color={x.c} emoji={x.e} size={64} radius={16} />
                <View style={{ flex: 1 }}>
                  <Txt size={16} weight="700" color={p.text}>
                    {x.n}
                  </Txt>
                  <Txt size={13} color={p.muted}>
                    {x.d}
                  </Txt>
                  <Txt size={12} weight="700" color="#f59e0b">
                    ★ {x.r} · 20–30 min
                  </Txt>
                </View>
                <Sym c="›" size={22} color={p.muted} />
              </View>
            ))}
            {!results.length ? (
              <View style={{ alignItems: 'center', paddingVertical: 50, gap: 8 }}>
                <Sym c="🔍" size={42} />
                <Txt size={15} weight="700" color={p.text}>
                  No encontramos nada
                </Txt>
                <Txt size={13} color={p.muted} align="center">
                  Prueba con otro plato o revisa la ortografía.
                </Txt>
              </View>
            ) : null}
          </View>
        )}
      </View>
    </PhoneScreen>
  )
}
