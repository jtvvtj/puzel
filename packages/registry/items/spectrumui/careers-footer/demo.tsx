'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { CareersFooter } from '@reg/spectrumui/careers-footer/careers-footer';
import { SPECTRUM, type FooterLinkGroup } from '@reg/spectrumui/careers-footer/footer-kit';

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

interface OpenRole {
  title: string;
  department: string;
  location: string;
  type: string;
}

const SPECTRUM_ROLES: OpenRole[] = [
  { title: 'Design Engineer', department: 'Design', location: 'Remote', type: 'Full-time' },
  {
    title: 'Component Library Maintainer',
    department: 'Engineering',
    location: 'Bengaluru',
    type: 'Full-time',
  },
  { title: 'Docs and DX Writer', department: 'Design', location: 'Remote', type: 'Contract' },
  { title: 'Motion Designer', department: 'Design', location: 'Remote', type: 'Part-time' },
  { title: 'Developer Advocate', department: 'Growth', location: 'Remote (US)', type: 'Full-time' },
  {
    title: 'Accessibility Engineer',
    department: 'Engineering',
    location: 'Berlin',
    type: 'Full-time',
  },
  { title: 'Community Manager', department: 'Growth', location: 'Remote', type: 'Part-time' },
];

function Frame({ children }: { children: React.ReactNode }) {
  return <div className="w-full">{children}</div>;
}

const SHORT_GROUPS = SPECTRUM_SITEMAP.slice(0, 4).map((group) => ({
  title: group.title,
  links: group.links.slice(0, 5),
}));

function CareersDemo({ variant }: { variant: 'Ticker' | 'List' }) {
  return (
    <Frame>
      <CareersFooter
        brand={SPECTRUM.name}
        headline="We are hiring design engineers who read the source."
        roles={SPECTRUM_ROLES}
        groups={SHORT_GROUPS}
        links={SPECTRUM_UTILITY}
        copyright={SPECTRUM.copyright}
        variant={variant}
      />
    </Frame>
  );
}

const render = (variant: string) => <CareersDemo variant={variant as 'Ticker' | 'List'} />;

export default function Demo() {
  return <div className="w-full">{render('Ticker')}</div>;
}
