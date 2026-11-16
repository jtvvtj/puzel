export interface HeadingGradientProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function HeadingGradient({ text = "Scalable AI.", className }: HeadingGradientProps) {
  return (
    <div className={className ? "contents " + className : "contents"}>
      <h1 className="mb-4 text-3xl font-extrabold text-gray-900 dark:text-white md:text-5xl lg:text-6xl">
        <span className="text-transparent bg-clip-text bg-gradient-to-r to-emerald-600 from-sky-400">
          Better Data
        </span>
        {" "}
        {text}
      </h1>
      <p className="text-lg font-normal text-gray-500 lg:text-xl dark:text-gray-400">
        Here at Flowbite we focus on markets where technology, innovation, and capital can unlock long-term value and drive economic growth.
      </p>
    </div>
  )
}
