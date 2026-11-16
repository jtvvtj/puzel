import { AaveSwapComponent } from '@reg/watermelon/aave-swap-component/aave-swap-component'

const eth =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#fff" d="M16 3l-8 13.3 8 4.7 8-4.7z" opacity=".9"/><path fill="#fff" d="M16 22.5l-8-4.7L16 29l8-11.2z" opacity=".6"/></svg>',
  )
const usdc =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="#2775CA"/><text x="16" y="21" font-size="14" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="700">$</text></svg>',
  )

export default function Demo() {
  return (
    <AaveSwapComponent
      from={{ name: 'Ethereum', symbol: 'ETH', priceUSD: 3420.55, max: 12.5, logo: eth }}
      to={{ name: 'USD Coin', symbol: 'USDC', priceUSD: 1, logo: usdc }}
    />
  )
}
