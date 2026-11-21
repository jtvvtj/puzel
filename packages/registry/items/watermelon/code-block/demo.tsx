import { CodeBlock } from './code-block'

const CODIGO = `import { useState } from 'react'

export function Contador() {
  const [n, setN] = useState(0)
  return <button onClick={() => setN(n + 1)}>Clics: {n}</button>
}`

export default function CodeBlockDemo() {
  return (
    <div className="w-full max-w-2xl p-4">
      <CodeBlock id="contador" code={CODIGO} language="tsx" filename="contador.tsx" highlightLines={[4]} />
    </div>
  )
}
