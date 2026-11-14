export interface TextLeadingRelaxedProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextLeadingRelaxed({ text = "The Al-powered app will help you improve yourself by analysing your everyday life.", className }: TextLeadingRelaxedProps) {
  return (
    <p className={className ? "max-w-lg text-3xl font-semibold leading-relaxed text-gray-900 dark:text-white " + className : "max-w-lg text-3xl font-semibold leading-relaxed text-gray-900 dark:text-white"}>
      {text}
    </p>
  )
}
