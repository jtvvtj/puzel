export interface Announcements1Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Announcements1({ text = "sit amet consectetur", className }: Announcements1Props) {
  return (
    <div className={className ? "w-full " + className : "w-full"}>
      <div className="border-b border-gray-200 bg-gray-100 px-4 py-2 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white">
        <p className="text-center font-medium">
          Lorem, ipsum dolor{" "}
          <a href="#" className="inline-block underline">{text}</a>
        </p>
      </div>
    </div>
  )
}
