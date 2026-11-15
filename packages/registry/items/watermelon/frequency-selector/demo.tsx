import { useState } from 'react';
import {
  FrequencySelector,
  type FrequencyData,
} from '@reg/watermelon/frequency-selector/frequency-selector';

export default function Demo() {
  const [value, setValue] = useState<FrequencyData>({ type: 'Weekly', subValue: 'Mon' });
  return <FrequencySelector value={value} onChange={setValue} />;
}
