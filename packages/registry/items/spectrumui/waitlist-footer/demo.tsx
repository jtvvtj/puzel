'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { WaitlistFooter } from '@reg/spectrumui/waitlist-footer/waitlist-footer';
import { SPECTRUM } from '@reg/spectrumui/waitlist-footer/footer-kit';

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

function WaitlistDemo({ variant }: { variant: 'Waitlist' | 'Launched' }) {
  return (
    <Frame>
      <WaitlistFooter
        brand={SPECTRUM.name}
        headline="Spectrum Pro. Get in before we open the doors."
        blurb="Templates, Figma kits and the private blocks. Invites go out in the order they were requested."
        avatars={SPECTRUM_WAITLIST_AVATARS}
        links={SPECTRUM_UTILITY}
        copyright={SPECTRUM.copyright}
        variant={variant}
      />
    </Frame>
  );
}

const render = (variant: string) => <WaitlistDemo variant={variant as 'Waitlist' | 'Launched'} />;

export default function Demo() {
  return <div className="w-full">{render('Waitlist')}</div>;
}
