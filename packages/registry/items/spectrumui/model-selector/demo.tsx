'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { ModelSelector } from '@reg/spectrumui/model-selector/model-selector';
import { type ModelOption } from '@reg/spectrumui/model-selector/types';

const PORTSIDE_MODELS: ModelOption[] = [
  { id: 'portside-reasoning', name: 'Portside Reasoning', description: 'Best for multi-step analysis', badge: 'Default' },
  { id: 'portside-fast', name: 'Portside Fast', description: 'Lower latency, shorter answers', badge: 'Fastest' },
  { id: 'portside-audit', name: 'Portside Audit', description: 'Cites every figure it reports' },
  { id: 'portside-vision', name: 'Portside Vision', description: 'Reads scanned bills of lading', disabled: true },
];

const render = (variant: string) => (
    <ModelSelector models={PORTSIDE_MODELS} variant={variant as 'List' | 'Segmented'} />
  );

export default function Demo() {
  return <div className="w-full">{render('List')}</div>;
}
