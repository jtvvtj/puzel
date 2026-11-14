export interface HighlightedHeadingProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function HighlightedHeading({ text = "Get back to growth with", className }: HighlightedHeadingProps) {
  return (
    <div className={className ? "contents " + className : "contents"}>
      <h1 className="mb-4 text-4xl font-extrabold leading-none tracking-tight text-gray-900 md:text-5xl lg:text-6xl dark:text-white">
        {text}
        {" "}
        <span className="text-blue-600 dark:text-blue-500">the world's #1</span>
        {" "}CRM.
      </h1>
      <p className="text-lg font-normal text-gray-500 lg:text-xl dark:text-gray-400">
        Here at Flowbite we focus on markets where technology, innovation, and capital can unlock long-term value and drive economic growth.
      </p>
    </div>
  )
}
