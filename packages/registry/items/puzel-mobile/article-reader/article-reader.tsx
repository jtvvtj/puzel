import { useState } from 'react'
import { Pressable, View } from 'react-native-web'
import { Avatar, Header, IconButton, PhoneScreen, Sym, Thumb, Txt, alpha } from '@reg/puzel-mobile/kit/kit'

export type ArticleReaderProps = {
  category?: string
  title?: string
  author?: string
  readTime?: string
  accent?: string
  dark?: boolean
}

/** Lector de artículos: portada, autor, tamaño de letra ajustable, modo sepia/oscuro y guardar. */
export function ArticleReader({
  category = 'Ciencia',
  title = 'Lo que los glaciares de la Patagonia nos están diciendo',
  author = 'Daniela Briones',
  readTime = '7 min de lectura',
  accent = '#0369a1',
  dark = false,
}: ArticleReaderProps) {
  const [size, setSize] = useState(17)
  const [mode, setMode] = useState<'claro' | 'sepia' | 'oscuro'>(dark ? 'oscuro' : 'claro')
  const [saved, setSaved] = useState(false)
  const theme = { claro: { bg: '#ffffff', fg: '#0f172a', mu: '#64748b' }, sepia: { bg: '#f6efe1', fg: '#3b2f22', mu: '#8a7660' }, oscuro: { bg: '#0b0b10', fg: '#e5e7eb', mu: '#94a3b8' } }[mode]
  const para = (t: string) => (
    <Txt size={size} color={theme.fg} style={{ lineHeight: Math.round(size * 1.65), fontFamily: 'Georgia, "Times New Roman", serif' }}>
      {t}
    </Txt>
  )
  return (
    <PhoneScreen
      bg={theme.bg}
      dark={mode === 'oscuro'}
      header={<Header left="‹" color={theme.fg} right={<IconButton icon={saved ? '★' : '☆'} color={saved ? '#f59e0b' : theme.fg} onPress={() => setSaved(!saved)} />} />}
      footer={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1, borderTopColor: alpha(theme.mu, 0.25), backgroundColor: theme.bg }}>
          <Pressable onPress={() => setSize(Math.max(14, size - 1))} style={{ paddingHorizontal: 10, paddingVertical: 6 }}>
            <Txt size={13} weight="700" color={theme.fg}>
              A−
            </Txt>
          </Pressable>
          <Pressable onPress={() => setSize(Math.min(22, size + 1))} style={{ paddingHorizontal: 10, paddingVertical: 6 }}>
            <Txt size={18} weight="700" color={theme.fg}>
              A+
            </Txt>
          </Pressable>
          <View style={{ flex: 1 }} />
          {(['claro', 'sepia', 'oscuro'] as const).map((m) => (
            <Pressable key={m} onPress={() => setMode(m)} style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: mode === m ? accent : alpha(theme.mu, 0.3), backgroundColor: { claro: '#ffffff', sepia: '#f6efe1', oscuro: '#0b0b10' }[m] }} />
          ))}
          <IconButton icon="↗" color={theme.fg} size={36} />
        </View>
      }
    >
      <View style={{ paddingHorizontal: 22, gap: 16 }}>
        <View style={{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: alpha(accent, 0.12) }}>
          <Txt size={12} weight="800" color={accent}>
            {category.toUpperCase()}
          </Txt>
        </View>
        <Txt size={28} weight="800" color={theme.fg} style={{ lineHeight: 34 }}>
          {title}
        </Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Avatar name={author} color={accent} size={38} />
          <View style={{ flex: 1 }}>
            <Txt size={14} weight="700" color={theme.fg}>
              {author}
            </Txt>
            <Txt size={12} color={theme.mu}>
              14 nov 2026 · {readTime}
            </Txt>
          </View>
          <Sym c="🎧" size={18} color={theme.fg} />
        </View>
        <Thumb color="#0e7490" emoji="🧊" w="100%" h={190} radius={20} />
        <Txt size={12} color={theme.mu} style={{ marginTop: -8 }}>
          Glaciar Grey, Parque Nacional Torres del Paine.
        </Txt>
        {para('En los últimos veinte años, el Campo de Hielo Sur ha perdido una masa equivalente a varios lagos del sur de Chile. Las mediciones satelitales confirman lo que los guardaparques ven a simple vista: el hielo retrocede cada temporada.')}
        <View style={{ borderLeftWidth: 4, borderLeftColor: accent, paddingLeft: 14 }}>
          <Txt size={size + 2} weight="700" color={theme.fg} style={{ lineHeight: Math.round((size + 2) * 1.5), fontStyle: 'italic' }}>
            “No estamos frente a un cambio lento: lo que antes tomaba un siglo hoy ocurre en una década.”
          </Txt>
        </View>
        {para('Para los investigadores, entender este proceso es clave para anticipar cambios en el caudal de los ríos y en el abastecimiento de agua de las comunidades australes.')}
      </View>
    </PhoneScreen>
  )
}
