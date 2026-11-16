'use client';

// Demo adaptada de Spectrum UI (Apache-2.0): https://github.com/arihantcodes/spectrum-ui
import { ConversationList } from '@reg/spectrumui/conversation-list/conversation-list';

const CONVERSATION_ENTRIES = [
  { id: 'v1', title: 'Rotterdam lane slip', group: 'Today', pinned: true },
  { id: 'v2', title: 'Carrier SLA comparison', group: 'Today' },
  { id: 'v3', title: 'Q3 air freight budget', group: 'Yesterday' },
  { id: 'v4', title: 'Customs delay playbook', group: 'Yesterday' },
  { id: 'v5', title: 'APAC reroute options', group: 'Previous 7 days' },
];

const render = (variant: string) => (
    <ConversationList
      conversations={CONVERSATION_ENTRIES}
      variant={variant as 'Default' | 'Compact'}
    />
  );

export default function Demo() {
  return <div className="w-full">{render('Default')}</div>;
}
