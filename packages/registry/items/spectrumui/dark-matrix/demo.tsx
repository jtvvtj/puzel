'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { DarkMatrix } from '@reg/spectrumui/dark-matrix/dark-matrix';
import { type FeatureGroup, type Plan } from '@reg/spectrumui/dark-matrix/types';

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

const PORTSIDE_COMPARISON: FeatureGroup[] = [
  {
    label: 'Tracking',
    rows: [
      { label: 'Tracked lanes', values: ['1', '10', 'Unlimited', 'Unlimited'] },
      { label: 'Shipment history', values: ['7 days', '90 days', '3 years', 'Unlimited'] },
      {
        label: 'Data refresh',
        hint: 'How often carrier feeds are pulled.',
        values: ['Daily', 'Hourly', 'Live webhooks', 'Live webhooks'],
      },
      { label: 'Carrier connectors', values: ['4', '24', 'All 60', 'All 60 + private'] },
    ],
  },
  {
    label: 'Alerting',
    rows: [
      { label: 'SLA breach alerts', values: [false, true, true, true] },
      { label: 'Anomaly detection', values: [false, false, true, true] },
      { label: 'Alert routing rules', values: ['—', '3', 'Unlimited', 'Unlimited'] },
      { label: 'Slack and Teams delivery', values: [false, true, true, true] },
    ],
  },
  {
    label: 'Platform',
    rows: [
      { label: 'API calls / month', values: ['—', '10k', '100k', 'Unlimited'] },
      { label: 'Seats', values: ['1', '5', 'Unlimited', 'Unlimited'] },
      { label: 'SAML SSO and SCIM', values: [false, false, false, true] },
      { label: 'Data residency', values: [false, false, 'EU or US', 'Any region'] },
      { label: 'Audit log', values: [false, false, '90 days', '2 years'] },
    ],
  },
  {
    label: 'Support',
    rows: [
      { label: 'Channel', values: ['Community', 'Email', 'Priority email', 'Slack Connect'] },
      { label: 'First response', values: ['—', '2 days', '4 hours', '1 hour'] },
      { label: 'Uptime SLA', values: [false, false, '99.9%', '99.99%'] },
      { label: 'Named architect', values: [false, false, false, true] },
    ],
  },
];

const MATRIX_PLANS = [
  { ...PORTSIDE_PLANS[1], cta: 'Try for free' },
  { ...PORTSIDE_PLANS[2], cta: 'Get started' },
  { ...PORTSIDE_PLANS[3], cta: 'Contact us' },
];

const MATRIX_GROUPS = PORTSIDE_COMPARISON.map((group) => ({
  ...group,
  rows: group.rows.map((row) => ({ ...row, values: row.values.slice(1) })),
}));

const render = (variant: string) => (
    <DarkMatrix
      eyebrow="Compare"
      heading="Every plan, line by line."
      subheading="The full feature matrix — no asterisks, no fine print."
      plans={MATRIX_PLANS}
      groups={MATRIX_GROUPS}
      hints={{
        'Tracked lanes': 'One origin-destination pair on one carrier.',
        'Data refresh': 'How often carrier feeds are pulled.',
      }}
      variant={variant as 'Sections' | 'Flat'}
    />
  );

export default function Demo() {
  return <div className="w-full">{render('Sections')}</div>;
}
