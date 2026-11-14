export interface TextOpacityProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextOpacity({ text = "Flowbite app will help you improve yourself by analysing your everyday life.", className }: TextOpacityProps) {
  return (
    <div className={className ? "space-y-3 " + className : "space-y-3"}>
      <p className="text-xl font-semibold text-blue-600/100 dark:text-blue-500/100">{text}</p>
      <p className="text-xl font-semibold text-blue-600/75 dark:text-blue-500/75">
        Flowbite app will help you improve yourself by analysing your everyday life.
      </p>
      <p className="text-xl font-semibold text-blue-600/50 dark:text-blue-500/50">
        Flowbite app will help you improve yourself by analysing your everyday life.
      </p>
      <p className="text-xl font-semibold text-blue-600/25 dark:text-blue-500/25">
        Flowbite app will help you improve yourself by analysing your everyday life.
      </p>
    </div>
  )
}
