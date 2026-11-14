'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { RegionPickerFooter } from '@reg/spectrumui/region-picker-footer/region-picker-footer';
import { SPECTRUM, type FooterLinkGroup } from '@reg/spectrumui/region-picker-footer/footer-kit';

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

const SHORT_GROUPS = SPECTRUM_SITEMAP.slice(0, 4).map((group) => ({
  title: group.title,
  links: group.links.slice(0, 5),
}));

function RegionPickerDemo({ variant }: { variant: 'Popover' | 'Inline' }) {
  return (
    <Frame>
      <RegionPickerFooter
        brand={SPECTRUM.name}
        regions={SPECTRUM_REGIONS}
        groups={SHORT_GROUPS}
        note="Docs and registry are served from the edge in every region. Nothing you install leaves your machine."
        links={SPECTRUM_UTILITY}
        copyright={SPECTRUM.copyright}
        variant={variant}
      />
    </Frame>
  );
}

const render = (variant: string) => (
    <RegionPickerDemo variant={variant as 'Popover' | 'Inline'} />
  );

export default function Demo() {
  return <div className="w-full">{render('Popover')}</div>;
}
