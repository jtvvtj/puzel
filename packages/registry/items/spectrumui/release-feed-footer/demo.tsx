'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { ReleaseFeedFooter } from '@reg/spectrumui/release-feed-footer/release-feed-footer';
import { SPECTRUM, type FooterLinkGroup } from '@reg/spectrumui/release-feed-footer/footer-kit';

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

interface ReleaseEntry {
  version: string;
  date: string;
  title: string;
  kind: 'model' | 'api' | 'platform';
}

const SPECTRUM_RELEASES: ReleaseEntry[] = [
  {
    version: 'v2.4.0',
    date: '12 Sep 2026',
    title: 'Footers — eighteen page-width blocks',
    kind: 'platform',
  },
  {
    version: 'v2.3.2',
    date: '09 Sep 2026',
    title: 'Charts moved into the Blocks section',
    kind: 'platform',
  },
  {
    version: 'v2.3.0',
    date: '02 Sep 2026',
    title: 'Typed data-table engine and fifteen table blocks',
    kind: 'api',
  },
  {
    version: 'v2.2.4',
    date: '21 Aug 2026',
    title: 'MCP server: search, install and read any block',
    kind: 'api',
  },
  {
    version: 'v2.2.0',
    date: '08 Aug 2026',
    title: 'Next 16, React 19 and Tailwind v4',
    kind: 'model',
  },
];

function Frame({ children }: { children: React.ReactNode }) {
  return <div className="w-full">{children}</div>;
}

const SHORT_GROUPS = SPECTRUM_SITEMAP.slice(0, 4).map((group) => ({
  title: group.title,
  links: group.links.slice(0, 5),
}));

function ReleaseFeedDemo({ variant }: { variant: 'Feed' | 'Compact' }) {
  return (
    <Frame>
      <ReleaseFeedFooter
        brand={SPECTRUM.name}
        releases={SPECTRUM_RELEASES}
        changelogHref="/changelog"
        groups={SHORT_GROUPS.slice(0, 3)}
        links={SPECTRUM_UTILITY}
        copyright={SPECTRUM.copyright}
        variant={variant}
      />
    </Frame>
  );
}

const render = (variant: string) => <ReleaseFeedDemo variant={variant as 'Feed' | 'Compact'} />;

export default function Demo() {
  return <div className="w-full">{render('Feed')}</div>;
}
