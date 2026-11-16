'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { ContactCardFooter } from '@reg/spectrumui/contact-card-footer/contact-card-footer';
import { SPECTRUM } from '@reg/spectrumui/contact-card-footer/footer-kit';

const SPECTRUM_UTILITY = [
  { label: 'Privacy', href: '/privacy-policy' },
  { label: 'Terms', href: '/tos' },
  { label: 'License', href: '/docs/license' },
  { label: 'Status', href: '/blocks/footers' },
];

const SPECTRUM_CONTACT = {
  email: 'hello@spectrumhq.in',
  phone: '+91 80 4567 2210',
  address: 'Indiranagar, Bengaluru, KA',
  hours: 'Mon–Fri, 10:00–18:00 IST',
  utcOffset: 5.5,
};

function Frame({ children }: { children: React.ReactNode }) {
  return <div className="w-full">{children}</div>;
}

function ContactCardDemo({ variant }: { variant: 'Card' | 'Row' }) {
  return (
    <Frame>
      <ContactCardFooter
        brand={SPECTRUM.name}
        blurb="Real people answer. Usually within a working day."
        email={SPECTRUM_CONTACT.email}
        phone={SPECTRUM_CONTACT.phone}
        address={SPECTRUM_CONTACT.address}
        hours={SPECTRUM_CONTACT.hours}
        utcOffset={SPECTRUM_CONTACT.utcOffset}
        links={SPECTRUM_UTILITY}
        copyright={SPECTRUM.copyright}
        variant={variant}
      />
    </Frame>
  );
}

const render = (variant: string) => <ContactCardDemo variant={variant as 'Card' | 'Row'} />;

export default function Demo() {
  return <div className="w-full">{render('Card')}</div>;
}
