export interface HeadingSecondaryProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function HeadingSecondary({ text = "This is secondary text", className }: HeadingSecondaryProps) {
  return (
    <h1 className={className ? "text-5xl font-extrabold dark:text-white " + className : "text-5xl font-extrabold dark:text-white"}>
      Flowbite
      <small className="ms-2 font-semibold text-gray-500 dark:text-gray-400">{text}</small>
    </h1>
  )
}
