import { FlowbiteScope } from "@reg/flowbite/flowbite-scope/flowbite-scope"

export interface ChatBubbleCleanImageGalleryProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ChatBubbleCleanImageGallery({ text = "Download image", className }: ChatBubbleCleanImageGalleryProps) {
  return (
    <FlowbiteScope
      className={className ? "flex justify-center " + className : "flex justify-center"}
    >
      <div className="flex items-start gap-2.5">
        <img
          className="h-8 w-8 rounded-full"
          src="https://flowbite.com/docs/images/people/profile-picture-3.jpg"
          alt="Jese image"
        />
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <span className="text-sm font-semibold text-gray-900 dark:text-white">Bonnie Green</span>
            {" "}
            <span className="text-sm font-normal text-gray-500 dark:text-gray-400">11:46</span>
          </div>
          <div className="leading-1.5 flex w-full max-w-[320px] flex-col">
            <p className="text-sm font-normal text-gray-900 dark:text-white">
              This is the new office &lt;3
            </p>
            <div className="grid gap-4 grid-cols-2 mt-2">
              <div className="group relative">
                <div className="absolute w-full h-full bg-gray-900/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-lg flex items-center justify-center">
                  <button
                    data-tooltip-target="download-image-1"
                    className="inline-flex items-center justify-center rounded-full h-8 w-8 bg-white/30 hover:bg-white/50 focus:ring-4 focus:outline-none dark:text-white focus:ring-gray-50"
                  >
                    <svg
                      className="w-4 h-4 text-white"
                      aria-hidden="true"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 16 18"
                    >
                      <path
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M8 1v11m0 0 4-4m-4 4L4 8m11 4v3a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-3"
                      />
                    </svg>
                  </button>
                  <div
                    id="download-image-1"
                    role="tooltip"
                    className="absolute z-10 invisible inline-block px-3 py-2 text-sm font-medium text-white transition-opacity duration-300 bg-gray-900 rounded-lg shadow-xs opacity-0 tooltip dark:bg-gray-700"
                  >
                    Download image
                    <div className="tooltip-arrow" data-popper-arrow="" />
                  </div>
                </div>
                <img src="https://flowbite.com/docs/images/blog/image-1.jpg" className="rounded-lg" />
              </div>
              <div className="group relative">
                <div className="absolute w-full h-full bg-gray-900/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-lg flex items-center justify-center">
                  <button
                    data-tooltip-target="download-image-2"
                    className="inline-flex items-center justify-center rounded-full h-8 w-8 bg-white/30 hover:bg-white/50 focus:ring-4 focus:outline-none dark:text-white focus:ring-gray-50"
                  >
                    <svg
                      className="w-4 h-4 text-white"
                      aria-hidden="true"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 16 18"
                    >
                      <path
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M8 1v11m0 0 4-4m-4 4L4 8m11 4v3a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-3"
                      />
                    </svg>
                  </button>
                  <div
                    id="download-image-2"
                    role="tooltip"
                    className="absolute z-10 invisible inline-block px-3 py-2 text-sm font-medium text-white transition-opacity duration-300 bg-gray-900 rounded-lg shadow-xs opacity-0 tooltip dark:bg-gray-700"
                  >
                    Download image
                    <div className="tooltip-arrow" data-popper-arrow="" />
                  </div>
                </div>
                <img src="https://flowbite.com/docs/images/blog/image-2.jpg" className="rounded-lg" />
              </div>
              <div className="group relative">
                <div className="absolute w-full h-full bg-gray-900/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-lg flex items-center justify-center">
                  <button
                    data-tooltip-target="download-image-3"
                    className="inline-flex items-center justify-center rounded-full h-8 w-8 bg-white/30 hover:bg-white/50 focus:ring-4 focus:outline-none dark:text-white focus:ring-gray-50"
                  >
                    <svg
                      className="w-4 h-4 text-white"
                      aria-hidden="true"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 16 18"
                    >
                      <path
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M8 1v11m0 0 4-4m-4 4L4 8m11 4v3a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-3"
                      />
                    </svg>
                  </button>
                  <div
                    id="download-image-3"
                    role="tooltip"
                    className="absolute z-10 invisible inline-block px-3 py-2 text-sm font-medium text-white transition-opacity duration-300 bg-gray-900 rounded-lg shadow-xs opacity-0 tooltip dark:bg-gray-700"
                  >
                    Download image
                    <div className="tooltip-arrow" data-popper-arrow="" />
                  </div>
                </div>
                <img src="https://flowbite.com/docs/images/blog/image-3.jpg" className="rounded-lg" />
              </div>
              <div className="group relative">
                <button className="absolute w-full h-full bg-gray-900/90 hover:bg-gray-900/50 transition-all duration-300 rounded-lg flex items-center justify-center">
                  <span className="text-xl font-medium text-white">+7</span>
                  <div
                    id="download-image"
                    role="tooltip"
                    className="absolute z-10 invisible inline-block px-3 py-2 text-sm font-medium text-white transition-opacity duration-300 bg-gray-900 rounded-lg shadow-xs opacity-0 tooltip dark:bg-gray-700"
                  >
                    {text}
                    <div className="tooltip-arrow" data-popper-arrow="" />
                  </div>
                </button>
                {" "}
                <img src="https://flowbite.com/docs/images/blog/image-1.jpg" className="rounded-lg" />
              </div>
            </div>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm font-normal text-gray-500 dark:text-gray-400">Delivered</span>
            {" "}
            <button className="text-sm text-blue-700 dark:text-blue-500 font-medium inline-flex items-center hover:underline">
              <svg
                className="w-3 h-3 me-1.5"
                aria-hidden="true"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 16 18"
              >
                <path
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M8 1v11m0 0 4-4m-4 4L4 8m11 4v3a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-3"
                />
              </svg>
              {" "}Save all
            </button>
          </div>
        </div>
      </div>
    </FlowbiteScope>
  )
}
