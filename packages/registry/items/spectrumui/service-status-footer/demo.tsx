'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { ServiceStatusFooter } from '@reg/spectrumui/service-status-footer/service-status-footer';
import { SPECTRUM } from '@reg/spectrumui/service-status-footer/footer-kit';

const SPECTRUM_UTILITY = [
  { label: 'Privacy', href: '/privacy-policy' },
  { label: 'Terms', href: '/tos' },
  { label: 'License', href: '/docs/license' },
  { label: 'Status', href: '/blocks/footers' },
];

type ServiceHealth = 'operational' | 'degraded' | 'outage' | 'maintenance';

interface ServiceStatus {
  name: string;
  health: ServiceHealth;
  history: number[];
  uptime: string;
}

const ok = (n: number) => Array.from({ length: n }, () => 1);

const days = (spec: number[]) => [...ok(30 - spec.length), ...spec];

const SPECTRUM_SERVICES: ServiceStatus[] = [
  {
    name: 'Registry API',
    health: 'operational',
    history: days([0.99, 1, 1, 1, 1, 1]),
    uptime: '99.99%',
  },
  {
    name: 'Docs site',
    health: 'operational',
    history: days([1, 0.994, 1, 1, 1, 1, 1, 1]),
    uptime: '99.97%',
  },
  {
    name: 'MCP server',
    health: 'degraded',
    history: days([0.96, 0.82, 0.74, 0.88, 0.91, 0.93, 0.9, 0.97, 1, 1, 1, 1]),
    uptime: '99.42%',
  },
  { name: 'CDN', health: 'operational', history: ok(30), uptime: '100%' },
  {
    name: 'Preview builds',
    health: 'maintenance',
    history: days([1, 1, 0.99, 1, 1, 0.6, 0.6, 0.6]),
    uptime: '99.81%',
  },
];

const SPECTRUM_INCIDENTS = [
  'MCP server — elevated latency on search, mitigation deployed',
  'Preview builds — scheduled maintenance until 04:00 UTC',
  'Registry API — all regions nominal for 14 days',
];

function Frame({ children }: { children: React.ReactNode }) {
  return <div className="w-full">{children}</div>;
}

function ServiceStatusDemo({ variant }: { variant: 'Grid' | 'Bar' }) {
  return (
    <Frame>
      <ServiceStatusFooter
        brand={SPECTRUM.name}
        services={SPECTRUM_SERVICES}
        incidents={SPECTRUM_INCIDENTS}
        links={SPECTRUM_UTILITY}
        copyright={SPECTRUM.copyright}
        variant={variant}
      />
    </Frame>
  );
}

const render = (variant: string) => <ServiceStatusDemo variant={variant as 'Grid' | 'Bar'} />;

export default function Demo() {
  return <div className="w-full">{render('Grid')}</div>;
}
