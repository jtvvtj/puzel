import { BlockStateProvider } from '@reg/dashboardblocks/block-state/block-state'
import {
  TokenSplitBar,
  formatTokens,
  formatUsd,
  getCacheHitRate,
  getTokenCost,
  tokenPartColors,
  type TokenCounts,
  type TokenPrices,
} from '@reg/dashboardblocks/ai-usage/ai-usage'

const modelos: { name: string; tokens: TokenCounts; prices: TokenPrices }[] = [
  {
    name: 'Asistente de soporte',
    tokens: { input: 4_820_000, cached: 2_310_000, output: 1_140_000 },
    prices: { input: 3, cached: 0.3, output: 15 },
  },
  {
    name: 'Resúmenes de tickets',
    tokens: { input: 1_250_000, cached: 180_000, output: 410_000 },
    prices: { input: 0.8, cached: 0.08, output: 4 },
  },
]

const leyenda = [
  { label: 'Entrada', color: tokenPartColors.input },
  { label: 'Caché', color: tokenPartColors.cached },
  { label: 'Salida', color: tokenPartColors.output },
]

export default function Demo() {
  return (
    <div className='flex w-full max-w-3xl flex-col gap-4 p-6'>
      <ul className='text-muted-foreground flex gap-4 text-xs'>
        {leyenda.map((item) => (
          <li key={item.label} className='flex items-center gap-1.5'>
            <span className='size-2 rounded-full' style={{ backgroundColor: item.color }} />
            {item.label}
          </li>
        ))}
      </ul>
      {modelos.map((modelo) => {
        const total = modelo.tokens.input + (modelo.tokens.cached ?? 0) + modelo.tokens.output
        return (
          <div key={modelo.name} className='bg-card flex flex-col gap-2 rounded-xl border p-4'>
            <div className='flex items-baseline justify-between gap-2 text-sm'>
              <span className='font-medium'>{modelo.name}</span>
              <span className='tabular-nums'>
                {formatUsd(getTokenCost(modelo.tokens, modelo.prices))}
              </span>
            </div>
            <TokenSplitBar tokens={modelo.tokens} />
            <p className='text-muted-foreground text-xs tabular-nums'>
              {formatTokens(total)} tokens · {Math.round(getCacheHitRate(modelo.tokens) * 100)} %
              de aciertos de caché
            </p>
          </div>
        )
      })}
      <div className='bg-card flex flex-col gap-2 rounded-xl border p-4'>
        <span className='text-sm font-medium'>Cargando…</span>
        <BlockStateProvider state='loading'>
          <TokenSplitBar tokens={{ input: 0, output: 0 }} />
        </BlockStateProvider>
      </div>
    </div>
  )
}
