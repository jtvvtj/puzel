import { useState } from 'react';
import { ColorSwatchSelector } from '@reg/watermelon/color-watch-selector/color-watch-selector';

const colors = [
  { name: 'Grafito', value: '#3f3f46' },
  { name: 'Arena', value: '#d6c7a1' },
  { name: 'Salvia', value: '#8fa98b' },
  { name: 'Océano', value: '#3b82f6' },
  { name: 'Coral', value: '#f87171' },
];

export default function Demo() {
  const [selected, setSelected] = useState(colors[3].value);
  const name = colors.find((c) => c.value === selected)?.name ?? '';
  return (
    <div className="w-80">
      <ColorSwatchSelector.Root value={selected} onValueChange={setSelected}>
        <ColorSwatchSelector.Label value={name} />
        <ColorSwatchSelector.Content>
          {colors.map((c) => (
            <ColorSwatchSelector.Item key={c.value} value={c.value} aria-label={c.name} />
          ))}
        </ColorSwatchSelector.Content>
      </ColorSwatchSelector.Root>
    </div>
  );
}
