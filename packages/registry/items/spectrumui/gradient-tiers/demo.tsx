'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { GradientTiers } from '@reg/spectrumui/gradient-tiers/gradient-tiers';
import { type Plan } from '@reg/spectrumui/gradient-tiers/types';

const CORMORANT_PLANS: Plan[] = [
  {
    id: 'developer',
    name: 'Developer',
    tagline: 'Metered from the first token.',
    price: { monthly: 0, annual: 0 },
    unit: 'pay as you go',
    cta: 'Get an API key',
    features: [
      '2M tokens included monthly',
      'All four models',
      '60 requests / minute',
      'Community Discord',
    ],
  },
  {
    id: 'team',
    name: 'Team',
    tagline: 'Shared quota and a real rate limit.',
    price: { monthly: 250, annual: 200 },
    unit: 'per month + usage',
    cta: 'Start on Team',
    featured: true,
    badge: 'Recommended',
    inherits: 'Developer',
    features: [
      '$250 usage credit included',
      '6,000 requests / minute',
      'Batch API at 50% off',
      'Prompt caching, 90% off reads',
      'Email support, 1 business day',
    ],
  },
  {
    id: 'scale',
    name: 'Scale',
    tagline: 'Committed volume, dedicated capacity.',
    price: null,
    unit: 'annual commitment',
    cta: 'Talk to sales',
    inherits: 'Team',
    features: [
      'Volume discounts from 20%',
      'Reserved H100 capacity',
      'Zero data retention option',
      '99.9% uptime SLA',
      'Slack Connect with the inference team',
    ],
  },
];

const GRADIENT_PLANS = [
  CORMORANT_PLANS[0],
  { ...CORMORANT_PLANS[1], badge: 'Most Popular' },
  CORMORANT_PLANS[2],
];

const render = (variant: string) => (
    <GradientTiers
      eyebrow="Plans and pricing"
      heading="Start free. Scale when it works."
      subheading="Metered from the first token, with volume discounts that apply themselves."
      plans={GRADIENT_PLANS}
      notes={[
        {
          price: 'Free',
          priceNote: 'Up to your first 2M tokens',
          footnote: 'Then, $1.10 per million tokens after your first 2M.',
        },
        { price: '$250 /mo', priceNote: 'Plus usage at listed rates' },
        { price: 'Custom pricing' },
      ]}
      variant={variant as 'Tinted' | 'Plain'}
    />
  );

export default function Demo() {
  return <div className="w-full">{render('Tinted')}</div>;
}
