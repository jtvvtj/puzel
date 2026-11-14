export interface Announcements3Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Announcements3({ text = "sit amet consectetur", className }: Announcements3Props) {
  return (
    <div className={className ? "w-full " + className : "w-full"}>
      <div className="fixed inset-x-0 bottom-0 z-auto border-t border-gray-200 bg-gray-100 px-4 py-2 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white">
        <p className="text-center font-medium">
          Lorem, ipsum dolor{" "}
          <a href="#" className="inline-block underline">{text}</a>
        </p>
      </div>
    </div>
  )
}
