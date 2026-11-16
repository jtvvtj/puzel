export interface Cards8Props {
  /** Descripción */
  description?: string
  /** Clase CSS */
  className?: string
}

export function Cards8({ description = "Lorem ipsum, dolor sit amet consectetur adipisicing elit. Ipsam nulla amet voluptatum sit rerum, atque, quo culpa ut necessitatibus eius suscipit eum accusamus, aperiam voluptas exercitationem facere aliquid fuga. Sint.", className }: Cards8Props) {
  return (
    <div className={className ? "mx-auto max-w-3xl w-full " + className : "mx-auto max-w-3xl w-full"}>
      <article className="rounded-xl bg-white p-4 ring-3 ring-indigo-50 sm:p-6 lg:p-8">
        <div className="flex items-start sm:gap-8">
          <div
            className="hidden sm:grid sm:size-20 sm:shrink-0 sm:place-content-center sm:rounded-full sm:border-2 sm:border-indigo-500"
            aria-hidden="true"
          >
            <div className="flex items-center gap-1">
              <span className="h-8 w-0.5 rounded-full bg-indigo-500" />
              {" "}
              <span className="h-6 w-0.5 rounded-full bg-indigo-500" />
              {" "}
              <span className="h-4 w-0.5 rounded-full bg-indigo-500" />
              {" "}
              <span className="h-6 w-0.5 rounded-full bg-indigo-500" />
              {" "}
              <span className="h-8 w-0.5 rounded-full bg-indigo-500" />
            </div>
          </div>
          <div>
            <strong className="rounded-sm border border-indigo-500 bg-indigo-500 px-3 py-1.5 text-[10px] font-medium text-white">
              Episode #101
            </strong>
            <h3 className="mt-4 text-lg font-medium sm:text-xl">
              <a href="#" className="hover:underline">Some Interesting Podcast Title</a>
            </h3>
            <p className="mt-1 text-sm text-gray-700">{description}</p>
            <div className="mt-4 sm:flex sm:items-center sm:gap-2">
              <div className="flex items-center gap-1 text-gray-500">
                <svg
                  aria-hidden="true"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <p className="text-xs font-medium">48:32 minutes</p>
              </div>
              <span className="hidden sm:block" aria-hidden="true">·</span>
              <p className="mt-2 text-xs font-medium text-gray-500 sm:mt-0">
                Featuring-3{" "}
                <a href="#" className="underline hover:text-gray-700">Barry</a>
                ,{" "}
                <a href="#" className="underline hover:text-gray-700">Sandra</a>
                {" "}and{" "}
                <a href="#" className="underline hover:text-gray-700">August</a>
              </p>
            </div>
          </div>
        </div>
      </article>
    </div>
  )
}
