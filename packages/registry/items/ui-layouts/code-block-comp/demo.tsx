import { CodeBlock } from '@reg/ui-layouts/code-block-comp/code-block';

const ejemplo = `import { useState } from 'react';

export function Contador() {
  const [cuenta, setCuenta] = useState(0);
  return (
    <button onClick={() => setCuenta((c) => c + 1)}>
      Clics: {cuenta}
    </button>
  );
}`;

export default function CodeBlockDemo() {
  return <CodeBlock code={ejemplo} lang='tsx' className='w-full max-w-lg' />;
}
