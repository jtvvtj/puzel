'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { TrustCenterFooter } from '@reg/spectrumui/trust-center-footer/trust-center-footer';
import { SPECTRUM, type FooterLinkGroup } from '@reg/spectrumui/trust-center-footer/footer-kit';

const SPECTRUM_SITEMAP: FooterLinkGroup[] = [
  {
    title: 'Library',
    links: [
      { label: 'Components', href: '/docs/components' },
      { label: 'Blocks', href: '/blocks' },
      { label: 'Charts', href: '/blocks/charts' },
      { label: 'Tables', href: '/blocks/tables' },
      { label: 'Footers', href: '/blocks/footers', badge: 'New' },
      { label: 'AI assistants', href: '/blocks/ai-assistants' },
      { label: 'Pricing sections', href: '/blocks/pricing' },
    ],
  },
  {
    title: 'Docs',
    links: [
      { label: 'Introduction', href: '/docs' },
      { label: 'Installation', href: '/docs/installation' },
      { label: 'CLI', href: '/docs/cli' },
      { label: 'MCP server', href: '/docs/mcp' },
      { label: 'Theming', href: '/docs/theming' },
      { label: 'Dark mode', href: '/docs/dark-mode' },
    ],
  },
  {
    title: 'Build with',
    links: [
      { label: 'Next.js', href: '/nextjs-ui-library' },
      { label: 'Tailwind CSS', href: '/tailwind-component-library' },
      { label: 'shadcn/ui', href: '/design-system-integration' },
      { label: 'Motion', href: '/animation-library' },
      { label: 'TypeScript', href: '/react-component-library' },
      { label: 'v0 and Cursor', href: '/llm-info' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Blog', href: '/blog' },
      { label: 'Guides', href: '/docs/guides' },
      { label: 'Comparisons', href: '/compare' },
      { label: 'Templates', href: '/templates' },
      { label: 'Colors', href: '/colors' },
      { label: 'Brand kit', href: '/brandkit' },
    ],
  },
  {
    title: 'Project',
    links: [
      { label: 'GitHub', href: 'https://github.com/arihantcodes/spectrum-ui' },
      { label: 'Changelog', href: '/changelog' },
      { label: 'Sponsor', href: '/sponsor' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'FAQs', href: '/faqs' },
      { label: 'Founder story', href: '/founder-story' },
    ],
  },
];

const SPECTRUM_UTILITY = [
  { label: 'Privacy', href: '/privacy-policy' },
  { label: 'Terms', href: '/tos' },
  { label: 'License', href: '/docs/license' },
  { label: 'Status', href: '/blocks/footers' },
];

interface ComplianceBadge {
  id: string;
  label: string;
  scope: string;
  issued: string;
  href: string;
}

const SPECTRUM_COMPLIANCE: ComplianceBadge[] = [
  {
    id: 'soc2',
    label: 'SOC 2 Type II',
    scope: 'Registry, docs and preview infrastructure',
    issued: 'Report issued 12 Mar 2026',
    href: '/privacy-policy',
  },
  {
    id: 'iso27001',
    label: 'ISO 27001',
    scope: 'Information security management system',
    issued: 'Certified 28 Jan 2026',
    href: '/privacy-policy',
  },
  {
    id: 'gdpr',
    label: 'GDPR',
    scope: 'EU data processing and sub-processor register',
    issued: 'DPA updated 04 Feb 2026',
    href: '/privacy-policy',
  },
  {
    id: 'hipaa',
    label: 'HIPAA',
    scope: 'BAA available for enterprise plans',
    issued: 'Attested 19 Dec 2025',
    href: '/pricing',
  },
  {
    id: 'pci',
    label: 'PCI DSS 4.0',
    scope: 'Payments handled by a Level 1 processor',
    issued: 'SAQ-A filed 07 Jan 2026',
    href: '/pricing',
  },
];

function Frame({ children }: { children: React.ReactNode }) {
  return <div className="w-full">{children}</div>;
}

const SHORT_GROUPS = SPECTRUM_SITEMAP.slice(0, 4).map((group) => ({
  title: group.title,
  links: group.links.slice(0, 5),
}));

function TrustCenterDemo({ variant }: { variant: 'Badges' | 'Detailed' }) {
  return (
    <Frame>
      <TrustCenterFooter
        brand={SPECTRUM.name}
        badges={SPECTRUM_COMPLIANCE}
        groups={SHORT_GROUPS}
        links={SPECTRUM_UTILITY}
        copyright={SPECTRUM.copyright}
        variant={variant}
      />
    </Frame>
  );
}

const render = (variant: string) => (
    <TrustCenterDemo variant={variant as 'Badges' | 'Detailed'} />
  );

export default function Demo() {
  return <div className="w-full">{render('Badges')}</div>;
}
