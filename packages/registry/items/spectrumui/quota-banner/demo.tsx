'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { QuotaBanner } from '@reg/spectrumui/quota-banner/quota-banner';



const render = (variant: string) => (
    <QuotaBanner
      used={18}
      limit={20}
      resetsInSeconds={252}
      variant={variant as 'Banner' | 'Compact'}
    />
  );

export default function Demo() {
  return <div className="w-full">{render('Banner')}</div>;
}
