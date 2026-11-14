import { Logo, LogoIcon } from './logo'

export default function Demo() {
  return (
    <div className="flex flex-col items-center gap-6 p-6">
      <Logo className="h-8 w-auto" />
      <Logo uniColor className="h-8 w-auto" />
      <LogoIcon className="size-10" />
    </div>
  )
}
