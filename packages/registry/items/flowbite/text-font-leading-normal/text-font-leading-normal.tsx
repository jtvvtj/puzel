export interface TextFontLeadingNormalProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextFontLeadingNormal({ text = "The Al-powered app will help you improve yourself by analysing your everyday life.", className }: TextFontLeadingNormalProps) {
  return (
    <p className={className ? "max-w-lg text-3xl font-semibold leading-normal text-gray-900 dark:text-white " + className : "max-w-lg text-3xl font-semibold leading-normal text-gray-900 dark:text-white"}>
      {text}
    </p>
  )
}
