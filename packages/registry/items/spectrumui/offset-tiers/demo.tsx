'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { OffsetTiers } from '@reg/spectrumui/offset-tiers/offset-tiers';
import { type Plan } from '@reg/spectrumui/offset-tiers/types';

const NORTHGATE_TIERS: Plan[] = [
  {
    id: 'core',
    name: 'Core',
    tagline: 'For teams bringing structure to their data estate for the first time.',
    price: { monthly: 2400, annual: 2400 },
    unit: '/month',
    cta: 'Talk to an expert',
    features: [
      'Designated infrastructure lead partnered with 1 team',
      'Quarterly capacity reviews to align the next priorities',
      'Northgate console used by a single lead to centralise pipelines, lineage, and evidence in one place',
    ],
  },
  {
    id: 'managed',
    name: 'Managed',
    tagline: 'For platform owners embedding governance across teams and systems.',
    price: null,
    unit: '',
    cta: 'Talk to an expert',
    inherits: 'Core',
    features: [
      'Registered platform architect collaborating with up to 10 teams',
      'Monthly operations workshops',
      'Company-wide runbook wiki and e-training',
      'Northgate console used collaboratively across teams to manage reviews, actions, and evidence in real time',
    ],
  },
  {
    id: 'sovereign',
    name: 'Sovereign',
    tagline: 'For large estates with higher-maturity and legally demanding residency obligations.',
    price: null,
    unit: '',
    cta: 'Talk to an expert',
    inherits: 'Managed',
    features: [
      'Registered platform architect collaborating with unlimited teams',
      'Live training',
      'Tabletop failover exercises',
      'Independent attestations',
      'Northgate embedded across company-wide workflows — delivering continuous assurance',
    ],
  },
];

const render = (variant: string) => (
    <OffsetTiers
      plans={NORTHGATE_TIERS}
      eyebrow="Engagements"
      heading="Three ways to run Northgate."
      subheading="Every engagement starts on the same platform — choose how much of it we operate for you."
      variant={variant as 'Staggered' | 'Level'}
    />
  );

export default function Demo() {
  return <div className="w-full">{render('Staggered')}</div>;
}
