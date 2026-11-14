'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { ReceiptTiers } from '@reg/spectrumui/receipt-tiers/receipt-tiers';
import { type Plan } from '@reg/spectrumui/receipt-tiers/types';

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

const PORTSIDE_LADDER: Plan[] = [
  PORTSIDE_PLANS[0],
  PORTSIDE_PLANS[1],
  PORTSIDE_PLANS[2],
  {
    id: 'business',
    name: 'Business',
    tagline: 'For multi-region operations teams.',
    price: { monthly: 50, annual: 40 },
    unit: 'per user / month',
    cta: 'Start free trial',
    inherits: 'Pro',
    features: [
      'Unlimited API calls',
      'Custom SLA rules per carrier',
      'Audit log with 2-year retention',
      'SAML SSO',
      'Sandbox environments',
    ],
  },
  PORTSIDE_PLANS[3],
];

const PAID_TRIO = [
  { ...PORTSIDE_PLANS[1], features: PORTSIDE_PLANS[1].features.slice(0, 5) },
  { ...PORTSIDE_PLANS[2], badge: 'Most popular', features: PORTSIDE_PLANS[2].features.slice(0, 5) },
  { ...PORTSIDE_LADDER[3], features: PORTSIDE_LADDER[3].features.slice(0, 5) },
];

const render = (variant: string) => (
    <ReceiptTiers
      plans={PAID_TRIO}
      eyebrow="Price list"
      heading="Pricing, printed plain"
      subheading="No hidden fees · No card on file · Cancel at the till any time"
      variant={variant as 'Tilted' | 'Straight'}
    />
  );

export default function Demo() {
  return <div className="w-full">{render('Tilted')}</div>;
}
