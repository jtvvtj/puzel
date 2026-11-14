'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { MegaSitemapFooter } from '@reg/spectrumui/mega-sitemap-footer/mega-sitemap-footer';
import { SPECTRUM, type FooterLinkGroup } from '@reg/spectrumui/mega-sitemap-footer/footer-kit';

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

const SPECTRUM_COLUMNS: { groups: FooterLinkGroup[] }[] = [
  {
    groups: [
      SPECTRUM_SITEMAP[0],
      {
        title: 'Install',
        links: [
          { label: 'shadcn CLI', href: '/docs/cli' },
          { label: 'Copy and paste', href: '/copy-paste-react-components' },
          { label: 'Registry JSON', href: '/llm-info' },
          { label: 'MCP', href: '/docs/mcp' },
        ],
      },
    ],
  },
  {
    groups: [
      SPECTRUM_SITEMAP[1],
      {
        title: 'Patterns',
        links: [
          { label: 'Hero sections', href: '/hero-sections' },
          { label: 'Auth', href: '/authentication-components' },
          { label: 'Dashboards', href: '/dashboard-components' },
          { label: 'Landing pages', href: '/landing-page-components' },
        ],
      },
    ],
  },
  { groups: [SPECTRUM_SITEMAP[2]] },
  {
    groups: [
      SPECTRUM_SITEMAP[3],
      {
        title: 'Compare',
        links: [
          { label: 'vs MUI', href: '/compare' },
          { label: 'vs Chakra', href: '/compare' },
          { label: 'vs Mantine', href: '/compare' },
          { label: 'vs Flowbite', href: '/compare' },
        ],
      },
    ],
  },
  { groups: [SPECTRUM_SITEMAP[4]] },
];

const SPECTRUM_UTILITY = [
  { label: 'Privacy', href: '/privacy-policy' },
  { label: 'Terms', href: '/tos' },
  { label: 'License', href: '/docs/license' },
  { label: 'Status', href: '/blocks/footers' },
];

interface FooterRegion {
  id: string;
  name: string;
  flag: string;
  locale: string;
  currency: string;
  residency: string;
  utcOffset: number;
}

const SPECTRUM_REGIONS: FooterRegion[] = [
  {
    id: 'us',
    name: 'United States',
    flag: '🇺🇸',
    locale: 'English (US)',
    currency: 'USD',
    residency: 'us-east-1',
    utcOffset: -4,
  },
  {
    id: 'in',
    name: 'India',
    flag: '🇮🇳',
    locale: 'English (IN)',
    currency: 'INR',
    residency: 'ap-south-1',
    utcOffset: 5.5,
  },
  {
    id: 'de',
    name: 'Germany',
    flag: '🇩🇪',
    locale: 'Deutsch',
    currency: 'EUR',
    residency: 'eu-central-1',
    utcOffset: 2,
  },
  {
    id: 'gb',
    name: 'United Kingdom',
    flag: '🇬🇧',
    locale: 'English (UK)',
    currency: 'GBP',
    residency: 'eu-west-2',
    utcOffset: 1,
  },
  {
    id: 'jp',
    name: 'Japan',
    flag: '🇯🇵',
    locale: '日本語',
    currency: 'JPY',
    residency: 'ap-northeast-1',
    utcOffset: 9,
  },
  {
    id: 'br',
    name: 'Brazil',
    flag: '🇧🇷',
    locale: 'Português',
    currency: 'BRL',
    residency: 'sa-east-1',
    utcOffset: -3,
  },
];

function Frame({ children }: { children: React.ReactNode }) {
  return <div className="w-full">{children}</div>;
}

function MegaSitemapDemo({ variant }: { variant: 'Expanded' | 'Compact' }) {
  return (
    <Frame>
      <MegaSitemapFooter
        brand={SPECTRUM.name}
        tagline={`${SPECTRUM.tagline} Fifty-eight components and ninety-three blocks, installed with the shadcn CLI or copied straight out of the page.`}
        columns={SPECTRUM_COLUMNS}
        legal={SPECTRUM_UTILITY}
        regions={SPECTRUM_REGIONS.map((region) => region.name)}
        languages={['English (US)', 'Deutsch', '日本語', 'Português']}
        newsletter={{
          eyebrow: 'The Spectrum brief',
          blurb: 'New blocks, breaking changes and the occasional teardown. Once a month.',
          cta: 'Subscribe',
        }}
        copyright={SPECTRUM.copyright}
        variant={variant}
      />
    </Frame>
  );
}

const render = (variant: string) => (
    <MegaSitemapDemo variant={variant as 'Expanded' | 'Compact'} />
  );

export default function Demo() {
  return <div className="w-full">{render('Expanded')}</div>;
}
