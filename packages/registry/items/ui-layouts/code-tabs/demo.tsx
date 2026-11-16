import { CodeTabs } from '@reg/ui-layouts/code-tabs/code-tabs';

export default function CodeTabsDemo() {
  return (
    <CodeTabs
      className='w-full max-w-lg'
      defaultValue='pnpm'
      tabs={[
        { id: 'npm', label: 'npm', code: 'npm install motion lucide-react', lang: 'bash' },
        { id: 'pnpm', label: 'pnpm', code: 'pnpm add motion lucide-react', lang: 'bash' },
        { id: 'yarn', label: 'yarn', code: 'yarn add motion lucide-react', lang: 'bash' },
        { id: 'bun', label: 'bun', code: 'bun add motion lucide-react', lang: 'bash' },
      ]}
    />
  );
}
