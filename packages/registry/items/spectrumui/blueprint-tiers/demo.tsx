'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { BlueprintTiers } from '@reg/spectrumui/blueprint-tiers/blueprint-tiers';
import { type Plan } from '@reg/spectrumui/blueprint-tiers/types';

const PORTSIDE_PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'One route, one dashboard, no card.',
    price: { monthly: 0, annual: 0 },
    unit: 'forever',
    cta: 'Start for free',
    features: [
      '1 tracked lane',
      '7-day shipment history',
      'Daily data refresh',
      'Community support',
    ],
  },
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'For a first operations hire.',
    price: { monthly: 15, annual: 12 },
    unit: 'per user / month',
    cta: 'Start free trial',
    inherits: 'Free',
    features: [
      '10 tracked lanes',
      '90-day shipment history',
      'Hourly data refresh',
      'CSV and Sheets export',
      'Email support',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'For teams running live freight.',
    price: { monthly: 25, annual: 20 },
    unit: 'per user / month',
    cta: 'Start free trial',
    featured: true,
    badge: 'Most popular',
    inherits: 'Starter',
    features: [
      'Unlimited tracked lanes',
      '3-year shipment history',
      'Live carrier webhooks',
      'Anomaly alerts and SLA breach rules',
      'API access, 100k calls / month',
      'Priority support, 4-hour first response',
    ],
    footnote: '14-day trial. No card required.',
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'For global networks and audit trails.',
    price: null,
    unit: 'annual contract',
    cta: 'Talk to sales',
    inherits: 'Pro',
    features: [
      'SAML SSO and SCIM provisioning',
      'Unlimited history and data residency',
      'Private carrier connectors',
      '99.99% uptime SLA',
      'Named solutions architect',
    ],
  },
];

const BLUEPRINT_PLANS = [
  PORTSIDE_PLANS[0],
  { ...PORTSIDE_PLANS[1], featured: true, badge: 'Most popular' },
  { ...PORTSIDE_PLANS[2], featured: false, badge: undefined },
];

const render = (variant: string) => (
    <BlueprintTiers
      plans={BLUEPRINT_PLANS}
      eyebrow="Simple and transparent"
      heading="Pricing that scales with growth"
      subheading="Flexible plans designed to support early teams today and complex freight operations as your company scales."
      variant={variant as 'Marks' | 'Clean'}
    />
  );

export default function Demo() {
  return <div className="w-full">{render('Marks')}</div>;
}
