'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { useState } from 'react';
import { MemoryChips, type MemoryItem } from '@reg/spectrumui/memory-chips/memory-chips';

const MEMORIES: MemoryItem[] = [
  { id: 'm1', fact: 'Prefers weekly digests on Monday' },
  { id: 'm2', fact: 'Meridian Lines is the primary carrier' },
  { id: 'm3', fact: 'Escalate breaches over 48h' },
  { id: 'm4', fact: 'Reports in metric units' },
];

function MemoryChipsDemo({ variant }: { variant: 'Panel' | 'Row' }) {
  const [memories, setMemories] = useState(MEMORIES);

  return (
    <MemoryChips
      key={memories.length}
      memories={memories}
      variant={variant}
      onAdd={() =>
        setMemories((previous) =>
          previous.some((memory) => memory.id === 'm5')
            ? previous
            : [...previous, { id: 'm5', fact: 'Flag Rotterdam lanes first' }],
        )
      }
    />
  );
}

const render = (variant: string) => <MemoryChipsDemo variant={variant as 'Panel' | 'Row'} />;

export default function Demo() {
  return <div className="w-full">{render('Panel')}</div>;
}
