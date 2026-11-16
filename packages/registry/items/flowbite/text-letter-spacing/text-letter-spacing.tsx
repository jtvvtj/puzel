export interface TextLetterSpacingProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextLetterSpacing({ text = "Flowbite app will help you improve yourself by analysing your everyday life.", className }: TextLetterSpacingProps) {
  return (
    <div className={className ? "space-y-3 " + className : "space-y-3"}>
      <p className="tracking-tighter text-gray-500 md:text-lg dark:text-gray-400">{text}</p>
      <p className="tracking-tight text-gray-500 md:text-lg dark:text-gray-400">
        Flowbite app will help you improve yourself by analysing your everyday life.
      </p>
      <p className="tracking-normal text-gray-500 md:text-lg dark:text-gray-400">
        Flowbite app will help you improve yourself by analysing your everyday life.
      </p>
      <p className="tracking-wide text-gray-500 md:text-lg dark:text-gray-400">
        Flowbite app will help you improve yourself by analysing your everyday life.
      </p>
      <p className="tracking-wider text-gray-500 md:text-lg dark:text-gray-400">
        Flowbite app will help you improve yourself by analysing your everyday life.
      </p>
      <p className="tracking-widest text-gray-500 md:text-lg dark:text-gray-400">
        Flowbite app will help you improve yourself by analysing your everyday life.
      </p>
    </div>
  )
}
