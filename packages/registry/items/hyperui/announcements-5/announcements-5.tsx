export interface Announcements5Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Announcements5({ text = "sit amet consectetur", className }: Announcements5Props) {
  return (
    <div className={className ? "w-full " + className : "w-full"}>
      <div className="fixed inset-x-0 bottom-0 z-auto p-4">
        <div className="rounded border border-gray-200 bg-gray-100 px-4 py-2 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white">
          <p className="text-center font-medium">
            Lorem, ipsum dolor{" "}
            <a href="#" className="inline-block underline">{text}</a>
          </p>
        </div>
      </div>
    </div>
  )
}
