import { SwapCurrencyCard } from '@reg/watermelon/swap-currency-card/swap-currency-card';

export default function Demo() {
  return (
    <SwapCurrencyCard
      defaultFromCode="USD"
      defaultToCode="EUR"
      defaultAmount="250"
      currencies={[
        { code: 'USD', countryCode: 'us', flag: '🇺🇸', rate: 1, name: 'Dólar estadounidense' },
        { code: 'EUR', countryCode: 'eu', flag: '🇪🇺', rate: 0.92, name: 'Euro' },
        { code: 'MXN', countryCode: 'mx', flag: '🇲🇽', rate: 17.1, name: 'Peso mexicano' },
        { code: 'GBP', countryCode: 'gb', flag: '🇬🇧', rate: 0.79, name: 'Libra esterlina' },
        { code: 'JPY', countryCode: 'jp', flag: '🇯🇵', rate: 151.4, name: 'Yen japonés' },
      ]}
    />
  );
}
