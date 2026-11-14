'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { NewsletterFooter } from '@reg/spectrumui/newsletter-footer/newsletter-footer';
import { SPECTRUM, type FooterLinkGroup } from '@reg/spectrumui/newsletter-footer/footer-kit';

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

const SPECTRUM_WAITLIST_AVATARS = [
  { initials: 'AR', src: '/avatars/people/02.jpg' },
  { initials: 'MK', src: '/avatars/people/05.jpg' },
  { initials: 'JT', src: '/avatars/people/08.jpg' },
  { initials: 'LN', src: '/avatars/people/11.jpg' },
  { initials: 'PV', src: '/avatars/people/13.jpg' },
];

function Frame({ children }: { children: React.ReactNode }) {
  return <div className="w-full">{children}</div>;
}

const SHORT_GROUPS = SPECTRUM_SITEMAP.slice(0, 4).map((group) => ({
  title: group.title,
  links: group.links.slice(0, 5),
}));

function NewsletterDemo({ variant }: { variant: 'Panel' | 'Inline' }) {
  return (
    <Frame>
      <NewsletterFooter
        brand={SPECTRUM.name}
        headline="One short email when something worth copying ships."
        blurb="New blocks, breaking changes and the occasional teardown. No drip sequence."
        cadence="Roughly monthly · 2,400 readers"
        readers={SPECTRUM_WAITLIST_AVATARS}
        groups={SHORT_GROUPS}
        links={SPECTRUM_UTILITY}
        copyright={SPECTRUM.copyright}
        variant={variant}
      />
    </Frame>
  );
}

const render = (variant: string) => <NewsletterDemo variant={variant as 'Panel' | 'Inline'} />;

export default function Demo() {
  return <div className="w-full">{render('Panel')}</div>;
}
