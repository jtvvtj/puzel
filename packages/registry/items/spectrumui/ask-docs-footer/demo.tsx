'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { AskDocsFooter } from '@reg/spectrumui/ask-docs-footer/ask-docs-footer';
import { SPECTRUM, type FooterLinkGroup } from '@reg/spectrumui/ask-docs-footer/footer-kit';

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

const SPECTRUM_ANSWER =
  'Run `npx shadcn add @spectrumui/<name>` and the CLI writes the source into your project — no runtime package, no wrapper. Every block is plain React and Tailwind, so you own the file the moment it lands and can edit it like anything else in your codebase.';

const SPECTRUM_CITATIONS = [
  { label: 'Installation', href: '/docs/installation' },
  { label: 'CLI reference', href: '/docs/cli' },
  { label: 'Registry JSON', href: '/llm-info' },
];

const SPECTRUM_PROMPTS = [
  'How do I install a block?',
  'Does it support dark mode?',
  'Can I use it with v0?',
];

function Frame({ children }: { children: React.ReactNode }) {
  return <div className="w-full">{children}</div>;
}

const SHORT_GROUPS = SPECTRUM_SITEMAP.slice(0, 4).map((group) => ({
  title: group.title,
  links: group.links.slice(0, 5),
}));

function AskDocsDemo({ variant }: { variant: 'Inline' | 'Expanded' }) {
  return (
    <Frame>
      <AskDocsFooter
        brand={SPECTRUM.name}
        headline="Ask the docs anything."
        placeholder="How do I install a block?"
        suggestions={SPECTRUM_PROMPTS}
        groups={SHORT_GROUPS}
        answer={SPECTRUM_ANSWER}
        citations={SPECTRUM_CITATIONS.map((citation, index) => ({
          index: index + 1,
          title: citation.label,
          href: citation.href,
        }))}
        links={SPECTRUM_UTILITY}
        copyright={SPECTRUM.copyright}
        variant={variant}
      />
    </Frame>
  );
}

const render = (variant: string) => <AskDocsDemo variant={variant as 'Inline' | 'Expanded'} />;

export default function Demo() {
  return <div className="w-full">{render('Inline')}</div>;
}
