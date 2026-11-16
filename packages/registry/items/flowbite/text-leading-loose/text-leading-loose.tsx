export interface TextLeadingLooseProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextLeadingLoose({ text = "The Al-powered app will help you improve yourself by analysing your everyday life.", className }: TextLeadingLooseProps) {
  return (
    <p className={className ? "max-w-lg text-3xl font-semibold leading-loose text-gray-900 dark:text-white " + className : "max-w-lg text-3xl font-semibold leading-loose text-gray-900 dark:text-white"}>
      {text}
    </p>
  )
}
