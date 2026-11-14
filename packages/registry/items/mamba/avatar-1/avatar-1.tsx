export interface Avatar1Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Avatar1({ text = "+3", className }: Avatar1Props) {
  return (
    <div className={className ? "flex flex-col items-center justify-center " + className : "flex flex-col items-center justify-center"}>
      <div className="flex -space-x-4">
        <img
          className="w-12 h-12 border rounded-full bg-gray-500 border-gray-300 dark:border-gray-700"
          src="https://picsum.photos/seed/mamba4/40/40"
          alt=""
        />
        {" "}
        <img
          className="w-12 h-12 border rounded-full bg-gray-500 border-gray-300 dark:border-gray-700"
          src="https://picsum.photos/seed/mamba5/40/40"
          alt=""
        />
        {" "}
        <img
          className="w-12 h-12 border rounded-full bg-gray-500 border-gray-300 dark:border-gray-700"
          src="https://picsum.photos/seed/mamba6/40/40"
          alt=""
        />
        {" "}
        <img
          className="w-12 h-12 border rounded-full bg-gray-500 border-gray-300 dark:border-gray-700"
          src="https://picsum.photos/seed/mamba7/40/40"
          alt=""
        />
        {" "}
        <span className="flex items-center justify-center w-12 h-12 font-semibold border rounded-full bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 border-gray-300 dark:border-gray-700">
          {text}
        </span>
      </div>
    </div>
  )
}
