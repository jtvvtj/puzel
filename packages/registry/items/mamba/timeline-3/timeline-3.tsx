export interface Timeline3Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Timeline3({ title = "December, 2020", description = "Over the years, I’ve been curating my list of favorite tools, apps, and independent software. Let me know what else I should try!", buttonText = "Do something", className }: Timeline3Props) {
  return (
    <section className={className ? "text-gray-800 dark:text-gray-100 bg-gray-100 dark:bg-gray-800 " + className : "text-gray-800 dark:text-gray-100 bg-gray-100 dark:bg-gray-800"}>
      <div className="container flex flex-col px-4 py-12 mx-auto space-y-12 md:py-16 lg:max-w-3xl">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-px bg-gray-300 dark:bg-gray-700" />
          <h2 className="text-lg font-bold text-gray-700 dark:text-gray-300">{title}</h2>
          <div className="flex-1 h-px bg-gray-300 dark:bg-gray-700" />
        </div>
        <div className="flex space-x-4">
          <div className="flex flex-col items-center">
            <div className="flex justify-center p-3 border-4 rounded-full align-center bg-violet-500 dark:bg-violet-300 border-gray-100 dark:border-gray-800">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-5 h-5 stroke-current text-gray-50 dark:text-gray-900"
              >
                <circle cx="12" cy="12" r="4" />
                <line x1="1.05" y1="12" x2="7" y2="12" />
                <line x1="17.01" y1="12" x2="22.96" y2="12" />
              </svg>
            </div>
            <div className="flex-1 w-px -mb-12 bg-gray-300 dark:bg-gray-700" />
          </div>
          <div className="flex flex-col flex-1 mt-1 space-y-4">
            <div className="flex flex-col">
              <h3 className="font-medium text-gray-800 dark:text-gray-100">Published my stack</h3>
              <span className="text-sm text-gray-600 dark:text-gray-400">December 21, 2020</span>
            </div>
            <p className="text-gray-700 dark:text-gray-300">{description}</p>
            <div className="flex flex-col w-full text-center sm:flex-row sm:space-x-4">
              <a
                className="px-4 py-2 mb-2 text-sm border rounded-sm sm:mb-0 bg-gray-100 dark:bg-gray-800 border-gray-400 dark:border-gray-600 hover:border-gray-50 dark:hover:border-gray-900"
                rel="noopener noreferrer"
                href="#"
              >
                {buttonText}
              </a>
              {" "}
              <a
                className="px-4 py-2 text-sm border rounded-sm bg-gray-100 dark:bg-gray-800 border-gray-400 dark:border-gray-600 hover:border-gray-50 dark:hover:border-gray-900"
                rel="noopener noreferrer"
                href="#"
              >
                Do something else
              </a>
            </div>
          </div>
        </div>
        <div className="flex mb-12 space-x-4 md:mb-12">
          <div className="flex flex-col items-center">
            <div className="flex justify-center p-3 border-4 rounded-full align-center bg-violet-500 dark:bg-violet-300 border-gray-100 dark:border-gray-800">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-5 h-5 stroke-current text-gray-50 dark:text-gray-900"
              >
                <circle cx="12" cy="12" r="4" />
                <line x1="1.05" y1="12" x2="7" y2="12" />
                <line x1="17.01" y1="12" x2="22.96" y2="12" />
              </svg>
            </div>
            <div className="flex-1 w-px -mb-12 bg-gray-300 dark:bg-gray-700" />
          </div>
          <div className="flex flex-col flex-1 space-y-4">
            <div className="flex flex-col">
              <h3 className="font-medium text-gray-800 dark:text-gray-100">Published new post</h3>
              <span className="text-sm text-gray-600 dark:text-gray-400">December 20, 2020</span>
            </div>
            <div className="flex -ml-16 md:ml-0">
              <a
                className="px-4 py-6 rounded-md shadow-sm bg-gray-50 dark:bg-gray-900"
                rel="noopener noreferrer"
                href="#"
              >
                <div className="flex flex-col space-y-4">
                  <div className="flex flex-col space-y-1">
                    <p className="font-semibold">Design to Save People from Themselves</p>
                    <p className="font-normal text-gray-600 dark:text-gray-400">
                      How software can prevent people from making mistakes, causing permanent damage, or bringing about the collapse of democracy.
                    </p>
                  </div>
                </div>
              </a>
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-4">
          <div className="w-12 h-0 bg-gray-300 dark:bg-gray-700" />
          <h2 className="text-lg font-bold text-gray-700 dark:text-gray-300">November, 2020</h2>
          <div className="flex-1 h-px bg-gray-300 dark:bg-gray-700" />
        </div>
        <div className="flex mb-12 space-x-4 md:mb-12">
          <div className="flex flex-col items-center">
            <div className="flex justify-center p-3 border-4 rounded-full align-center bg-violet-500 dark:bg-violet-300 border-gray-100 dark:border-gray-800">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-5 h-5 stroke-current text-gray-50 dark:text-gray-900"
              >
                <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z" />
              </svg>
            </div>
            <div className="flex-1 w-px -mb-12 bg-gray-300 dark:bg-gray-700" />
          </div>
          <div className="flex flex-col flex-1 space-y-4">
            <div className="flex flex-col">
              <h3 className="font-medium text-gray-800 dark:text-gray-100">Twitter quote</h3>
              <span className="text-sm text-gray-600 dark:text-gray-400">December 20, 2020</span>
            </div>
            <div className="flex flex-col space-y-4">
              <div className="-mt-2 prose dark:prose-invert">
                <div className="p-2 border-l-4 border-gray-400 dark:border-gray-600">
                  <span className="italic text-gray-700 dark:text-gray-300">
                    Are any designers out there making good passive income outside of your day job? What are you trying?
                  </span>
                </div>
                <p className="text-gray-800 dark:text-gray-100">
                  There were some really inspiring ideas in this thread about how to generate passive income as a designer. I didn’t realize there were real businesses being built on top of Figma plugins.
                </p>
              </div>
              <div className="flex flex-wrap space-y-3 md:space-y-0 md:space-x-3">
                <a
                  rel="noopener noreferrer"
                  href="https://twitter.com/brian_lovin/status/1327734503142354945?s=21"
                  target="_blank"
                  className="px-4 py-2 text-sm rounded-md shadow-sm bg-gray-50 dark:bg-gray-900"
                >
                  View tweet
                </a>
              </div>
            </div>
          </div>
        </div>
        <div className="flex mb-12 space-x-4 md:mb-12">
          <div className="flex flex-col items-center">
            <div className="flex justify-center p-3 border-4 rounded-full align-center bg-violet-500 dark:bg-violet-300 border-gray-100 dark:border-gray-800">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 512 512"
                fill="currentColor"
                className="w-5 h-5 stroke-current text-gray-50 dark:text-gray-900"
              >
                <path d="M494,198.671a40.536,40.536,0,0,0-32.174-27.592L345.917,152.242,292.185,47.828a40.7,40.7,0,0,0-72.37,0L166.083,152.242,50.176,171.079a40.7,40.7,0,0,0-22.364,68.827l82.7,83.368-17.9,116.055a40.672,40.672,0,0,0,58.548,42.538L256,428.977l104.843,52.89a40.69,40.69,0,0,0,58.548-42.538l-17.9-116.055,82.7-83.368A40.538,40.538,0,0,0,494,198.671Zm-32.53,18.7L367.4,312.2l20.364,132.01a8.671,8.671,0,0,1-12.509,9.088L256,393.136,136.744,453.3a8.671,8.671,0,0,1-12.509-9.088L144.6,312.2,50.531,217.37a8.7,8.7,0,0,1,4.778-14.706L187.15,181.238,248.269,62.471a8.694,8.694,0,0,1,15.462,0L324.85,181.238l131.841,21.426A8.7,8.7,0,0,1,461.469,217.37Z" />
              </svg>
            </div>
            <div className="flex-1 w-px -mb-12 bg-gray-300 dark:bg-gray-700" />
          </div>
          <div className="flex flex-col flex-1 space-y-4">
            <div className="flex flex-col">
              <h3 className="font-medium text-gray-800 dark:text-gray-100">Published project</h3>
              <span className="text-sm text-gray-600 dark:text-gray-400">November 3, 2020</span>
            </div>
            <div className="flex flex-col -ml-16 space-y-4 md:ml-0">
              <div className="flex flex-col px-4 py-6 space-y-4 text-center rounded-md shadow-sm bg-gray-50 dark:bg-gray-900">
                <h4 className="px-2 pt-2 text-lg font-semibold">Consectetur adipisicing elit</h4>
                <p className="flex-1 text-xs tracking-wider uppercase md:text-center text-gray-600 dark:text-gray-400">
                  Coming January, 2021
                </p>
                <p className="mx-auto font-normal md:text-center md:max-w-sm">
                  Voluptatem sunt placeat mollitia rerum adipisci deleniti perferendis minus reiciendis quis.
                </p>
                <a rel="noopener noreferrer" href="#" className="mt-6 hover:underlin focus:underline">
                  View the project
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
