import { TradeSummary } from '@reg/watermelon/trade-summary/trade-summary';

export default function Demo() {
  return (
    <TradeSummary
      date="Viernes, 14 de noviembre"
      trades={[
        {
          id: 't1',
          asset: 'ES',
          session: 'Apertura NY',
          market: 'Futuros S&P 500',
          strategy: 'Ruptura de rango',
          description: 'Entrada tras romper el máximo de la primera hora con volumen.',
          pnl: 420.5,
          sparklineData: [2, 3, 2.5, 4, 5, 4.6, 6],
          tags: ['Tendencia', 'A+'],
          contracts: 2,
          side: 'LONG',
        },
        {
          id: 't2',
          asset: 'NQ',
          session: 'Media sesión',
          market: 'Futuros Nasdaq 100',
          strategy: 'Reversión a la media',
          description: 'Corto en rechazo del VWAP superior; salida parcial antes del cierre.',
          pnl: -135,
          sparklineData: [5, 4.8, 5.2, 4.4, 4.9, 3.8, 3.5],
          tags: ['Contra tendencia'],
          contracts: 1,
          side: 'SHORT',
        },
        {
          id: 't3',
          asset: 'CL',
          session: 'Cierre',
          market: 'Petróleo WTI',
          strategy: 'Pullback',
          description: 'Compra en retroceso al soporte diario con objetivo en máximos.',
          pnl: 268,
          sparklineData: [1, 1.4, 1.2, 1.9, 2.3, 2.1, 2.8],
          tags: ['Swing', 'B'],
          contracts: 3,
          side: 'LONG',
        },
      ]}
    />
  );
}
