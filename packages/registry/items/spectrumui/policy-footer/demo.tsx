'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { PolicyFooter } from '@reg/spectrumui/policy-footer/policy-footer';
import { SPECTRUM } from '@reg/spectrumui/policy-footer/footer-kit';

const SPECTRUM_UTILITY = [
  { label: 'Privacy', href: '/privacy-policy' },
  { label: 'Terms', href: '/tos' },
  { label: 'License', href: '/docs/license' },
  { label: 'Status', href: '/blocks/footers' },
];

const SPECTRUM_COOKIES = [
  {
    id: 'essential',
    label: 'Essential',
    blurb: 'Session, theme and auth. Cannot be switched off.',
    required: true,
  },
  {
    id: 'analytics',
    label: 'Analytics',
    blurb: 'Which components get copied, in aggregate.',
    required: false,
  },
  {
    id: 'preferences',
    label: 'Preferences',
    blurb: 'Your package manager and code style choices.',
    required: false,
  },
  {
    id: 'marketing',
    label: 'Marketing',
    blurb: 'Not used. Listed so the register stays complete.',
    required: false,
  },
];

function Frame({ children }: { children: React.ReactNode }) {
  return <div className="w-full">{children}</div>;
}

function PolicyDemo({ variant }: { variant: 'Bar' | 'Panel' }) {
  return (
    <Frame>
      <PolicyFooter
        brand={SPECTRUM.name}
        legalName={SPECTRUM.name}
        categories={SPECTRUM_COOKIES.map((category) => ({
          id: category.id,
          label: category.label,
          description: category.blurb,
          locked: category.required,
        }))}
        legal={SPECTRUM_UTILITY}
        entities={['Spectrum UI', 'ui.spectrumhq.in', 'Registry CDN']}
        copyright={SPECTRUM.copyright}
        variant={variant}
      />
    </Frame>
  );
}

const render = (variant: string) => <PolicyDemo variant={variant as 'Bar' | 'Panel'} />;

export default function Demo() {
  return <div className="w-full">{render('Bar')}</div>;
}
