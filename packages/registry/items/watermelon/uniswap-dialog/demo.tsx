import { useState } from 'react';
import { UniSwapDialog, type Country } from '@reg/watermelon/uniswap-dialog/uniswap-dialog';

export default function Demo() {
  const [country, setCountry] = useState<Country>({ name: 'Andorra', code: 'AD' });
  return <UniSwapDialog value={country} onChange={setCountry} title="Selecciona tu región" />;
}
