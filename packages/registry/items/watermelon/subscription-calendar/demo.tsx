import type { ReactNode } from 'react';
import { SiNetflix, SiSpotify, SiYoutube, SiFigma, SiNotion, SiGithub } from 'react-icons/si';
import { SubscriptionCalendar, type SubscriptionDay } from '@reg/watermelon/subscription-calendar/subscription-calendar';

const dot = (color: string, key: string) => (
  <span key={key} className="size-1.5 rounded-full" style={{ backgroundColor: color }} />
);

const logos: Record<number, ReactNode[]> = {
  3: [<SiNetflix key="netflix" className="size-3.5 text-[#E50914]" />],
  8: [<SiSpotify key="spotify" className="size-3.5 text-[#1DB954]" />],
  12: [<SiNotion key="notion" className="size-3.5" />],
  15: [<SiYoutube key="youtube" className="size-3.5 text-[#FF0000]" />],
  21: [<SiFigma key="figma" className="size-3.5 text-[#A259FF]" />],
  28: [<SiGithub key="github" className="size-3.5" />],
};

const indicators: Record<number, ReactNode[]> = {
  15: [dot('#22c55e', 'nuevo')],
  21: [dot('#f97316', 'aumento')],
};

// Noviembre 2026: comienza en domingo (semana de lunes a domingo).
const days: SubscriptionDay[] = [
  ...[26, 27, 28, 29, 30, 31].map((date) => ({ date, isMuted: true })),
  ...Array.from({ length: 30 }, (_, i) => ({
    date: i + 1,
    isLogo: logos[i + 1],
    indicators: indicators[i + 1],
  })),
  ...[1, 2, 3, 4, 5, 6].map((date) => ({ date, isMuted: true })),
];

export default function Demo() {
  return (
    <div className="w-[420px] max-w-full">
      <SubscriptionCalendar
        month="Noviembre"
        year={2026}
        days={days}
        monthlyTotal={68.94}
        subscriptionsCount={6}
        newCount={1}
      />
    </div>
  );
}
