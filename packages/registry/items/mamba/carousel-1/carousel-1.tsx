export interface Carousel1Props {
  /** Clase CSS */
  className?: string
}

export function Carousel1({ className }: Carousel1Props) {
  return (
    <div className={className ? "relative flex items-center justify-center w-full text-gray-900 dark:text-gray-50 " + className : "relative flex items-center justify-center w-full text-gray-900 dark:text-gray-50"}>
      <button
        aria-label="Slide back"
        type="button"
        className="absolute left-0 z-30 p-2 ml-10 rounded-full focus:outline-hidden focus:bg-gray-400 focus:ring-2 focus:ring-offset-2 focus:ring-gray-400 bg-gray-50/50 dark:bg-gray-900"
      >
        <svg
          className="w-4 h-4"
          width="8"
          height="14"
          fill="none"
          viewBox="0 0 8 14"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M7 1L1 7L7 13"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <div className="flex items-center justify-start w-full h-full gap-6 py-4 mx-auto overflow-auto lg:gap-8">
        <div className="relative flex shrink-0 w-full sm:w-auto">
          <img
            src="https://picsum.photos/seed/mamba32/240/360"
            alt="Image 1"
            className="object-cover object-center bg-gray-500 h-96 aspect-square"
          />
        </div>
        <div className="relative flex shrink-0 w-full sm:w-auto">
          <img
            src="https://picsum.photos/seed/mamba33/240/360"
            alt="Image 2"
            className="object-cover object-center bg-gray-500 h-96 aspect-square"
          />
        </div>
        <div className="relative flex shrink-0 w-full sm:w-auto">
          <img
            src="https://picsum.photos/seed/mamba34/240/360"
            alt="Image 3"
            className="object-cover object-center bg-gray-500 h-96 aspect-square"
          />
        </div>
        <div className="relative flex shrink-0 w-full sm:w-auto">
          <img
            src="https://picsum.photos/seed/mamba35/240/360"
            alt="Image 4"
            className="object-cover object-center bg-gray-500 h-96 aspect-square"
          />
        </div>
        <div className="relative flex shrink-0 w-full sm:w-auto">
          <img
            src="https://picsum.photos/seed/mamba36/240/360"
            alt="Image 5"
            className="object-cover object-center bg-gray-500 h-96 aspect-square"
          />
        </div>
      </div>
      <button
        aria-label="Slide forward"
        className="absolute right-0 z-30 p-2 mr-10 rounded-full focus:outline-hidden focus:bg-gray-400 focus:ring-2 focus:ring-offset-2 focus:ring-gray-400 bg-gray-50/50 dark:bg-gray-900"
        id="next"
      >
        <svg
          className="w-4 h-4"
          width="8"
          height="14"
          viewBox="0 0 8 14"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M1 1L7 7L1 13"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  )
}
