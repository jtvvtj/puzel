import { useState } from 'react';
import { LabelSelector } from '@reg/watermelon/label-selector/label-selector';

const sizes = ['XS', 'S', 'M', 'L', 'XL'];

export default function Demo() {
  const [size, setSize] = useState('M');
  return (
    <div className="w-96">
      <LabelSelector.Root value={size} onValueChange={setSize}>
        <LabelSelector.Label value="Talla" />
        <LabelSelector.Content>
          {sizes.map((s) => (
            <LabelSelector.Item key={s} value={s} size="sm" rounded="full" />
          ))}
        </LabelSelector.Content>
      </LabelSelector.Root>
    </div>
  );
}
