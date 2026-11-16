/* Galería de los logos SVG de marcas incluidos en Tailark (registry/core/ui/svgs). Cada logo es un componente
   que acepta props de <svg> (width, height, className). Los bloques los importan desde aquí. */
import type { ComponentType, SVGProps } from 'react'
import { cn } from '@reg/lib/utils'
import { Beacon } from './beacon'
import { Bolt } from './bolt'
import { Cisco } from './cisco'
import { ClaudeAI } from './claude-ai'
import { Claude } from './claude'
import {  } from './clerk'
import {  } from './figma'
import {  } from './firebase'
import {  } from './g2'
import { Gemini } from './gemini'
import { GooglePaLM } from './google-palm'
import {  } from './google'
import { Hulu } from './hulu'
import {  } from './linear'
import { MagicUI } from './magic-ui'
import { MediaWiki } from './media-wiki'
import {  } from './neon'
import { Openai } from './openai'
import { Perplexity } from './perplexity'
import { Replit } from './replit'
import {  } from './slack'
import { Spotify } from './spotify'
import {  } from './supabase'
import {  } from './trustpilot'
import {  } from './twilio'
import { Vercel, VercelFull } from './vercel'
import { VSCodium } from './vs-codium'

const LOGOS: { name: string; C: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { name: 'Beacon', C: Beacon },
  { name: 'Bolt', C: Bolt },
  { name: 'Cisco', C: Cisco },
  { name: 'ClaudeAI', C: ClaudeAI },
  { name: 'Claude', C: Claude },
  { name: 'Gemini', C: Gemini },
  { name: 'GooglePaLM', C: GooglePaLM },
  { name: 'Hulu', C: Hulu },
  { name: 'MagicUI', C: MagicUI },
  { name: 'MediaWiki', C: MediaWiki },
  { name: 'Openai', C: Openai },
  { name: 'Perplexity', C: Perplexity },
  { name: 'Replit', C: Replit },
  { name: 'Spotify', C: Spotify },
  { name: 'Vercel', C: Vercel },
  { name: 'VercelFull', C: VercelFull },
  { name: 'VSCodium', C: VSCodium },
]

export type BrandLogosProps = {
  /** Alto de cada logo en píxeles */
  size?: number
  /** Muestra el nombre del componente bajo cada logo */
  showNames?: boolean
  className?: string
}

export function BrandLogos({ size = 28, showNames = true, className }: BrandLogosProps) {
  return (
    <div className={cn('grid w-full max-w-3xl grid-cols-3 gap-3 sm:grid-cols-5', className)}>
      {LOGOS.map(({ name, C }) => (
        <div key={name} className="flex flex-col items-center justify-center gap-2 rounded-lg border bg-card p-4 text-card-foreground">
          <C height={size} width={size * 3} className="max-w-full" />
          {showNames && <span className="text-[10px] text-muted-foreground">{name}</span>}
        </div>
      ))}
    </div>
  )
}
