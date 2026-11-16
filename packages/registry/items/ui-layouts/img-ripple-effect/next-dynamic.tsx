/* Shim de next/dynamic para el registry (sin Next.js): React.lazy + Suspense. */
import { Suspense, lazy, type ComponentType } from 'react'

type Loader<P> = () => Promise<ComponentType<P> | { default: ComponentType<P> }>

export default function dynamic<P extends object>(loader: Loader<P>, opts?: { ssr?: boolean; loading?: ComponentType }) {
  const Lazy = lazy(async () => {
    const m = await loader()
    return 'default' in m ? m : { default: m }
  })
  const Fallback = opts?.loading
  return function Dynamic(props: P) {
    return (
      <Suspense fallback={Fallback ? <Fallback /> : null}>
        <Lazy {...(props as P & JSX.IntrinsicAttributes)} />
      </Suspense>
    )
  }
}
