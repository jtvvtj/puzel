export interface Ratings03Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Ratings03({ text = "Customer reviews", className }: Ratings03Props) {
  return (
    <section className={className ? "bg-[#F3F4F6] py-20 dark:bg-[#111928] " + className : "bg-[#F3F4F6] py-20 dark:bg-[#111928]"}>
      <div className="container mx-auto px-4">
        <div className="mx-auto w-full max-w-[470px]">
          <div className="overflow-hidden rounded-lg bg-white px-8 py-10 text-center shadow-[0px_1px_5px_rgba(0,0,0,0.14)] lg:mb-0 xl:px-[60px] dark:bg-[#1F2A37] dark:shadow-[0px_10px_15px_0px_rgba(5,13,29,0.18)]">
            <h3 className="mb-5 font-semibold text-[#111928] lg:text-2xl xl:text-[28px] xl:leading-[1.43] dark:text-white">
              {text}
            </h3>
            <div className="inline-flex flex-wrap items-center justify-center gap-4 rounded-md border-[.5px] border-[#DFE4EA] bg-[#F9FAFB] px-6 py-[10px] dark:border-[#374151] dark:bg-[#111928]">
              <div className="flex items-center">
                <span className="mr-1">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <g clipPath="url(#clip0_1008_11877)">
                      <path
                        d="M18.6562 7.46875L12.9999 6.59375L10.4375 1.21875C10.25 0.84375 9.74995 0.84375 9.56245 1.21875L6.99995 6.625L1.37495 7.46875C0.9687 7.53125 0.81245 8.0625 1.12495 8.34375L5.2187 12.5625L4.24995 18.4687C4.18745 18.875 4.5937 19.2188 4.9687 18.9688L10.0624 16.1875L15.1249 18.9688C15.4687 19.1563 15.9062 18.8437 15.8124 18.4687L14.8437 12.5625L18.9374 8.34375C19.1874 8.0625 19.0624 7.53125 18.6562 7.46875Z"
                        fill="#FFA645"
                      />
                    </g>
                    <defs>
                      <clipPath id="clip0_1008_11877">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}
                <span className="mr-1">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <g clipPath="url(#clip0_1008_11877)">
                      <path
                        d="M18.6562 7.46875L12.9999 6.59375L10.4375 1.21875C10.25 0.84375 9.74995 0.84375 9.56245 1.21875L6.99995 6.625L1.37495 7.46875C0.9687 7.53125 0.81245 8.0625 1.12495 8.34375L5.2187 12.5625L4.24995 18.4687C4.18745 18.875 4.5937 19.2188 4.9687 18.9688L10.0624 16.1875L15.1249 18.9688C15.4687 19.1563 15.9062 18.8437 15.8124 18.4687L14.8437 12.5625L18.9374 8.34375C19.1874 8.0625 19.0624 7.53125 18.6562 7.46875Z"
                        fill="#FFA645"
                      />
                    </g>
                    <defs>
                      <clipPath id="clip0_1008_11877">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}
                <span className="mr-1">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <g clipPath="url(#clip0_1008_11877)">
                      <path
                        d="M18.6562 7.46875L12.9999 6.59375L10.4375 1.21875C10.25 0.84375 9.74995 0.84375 9.56245 1.21875L6.99995 6.625L1.37495 7.46875C0.9687 7.53125 0.81245 8.0625 1.12495 8.34375L5.2187 12.5625L4.24995 18.4687C4.18745 18.875 4.5937 19.2188 4.9687 18.9688L10.0624 16.1875L15.1249 18.9688C15.4687 19.1563 15.9062 18.8437 15.8124 18.4687L14.8437 12.5625L18.9374 8.34375C19.1874 8.0625 19.0624 7.53125 18.6562 7.46875Z"
                        fill="#FFA645"
                      />
                    </g>
                    <defs>
                      <clipPath id="clip0_1008_11877">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}
                <span className="mr-1">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <g clipPath="url(#clip0_1008_11877)">
                      <path
                        d="M18.6562 7.46875L12.9999 6.59375L10.4375 1.21875C10.25 0.84375 9.74995 0.84375 9.56245 1.21875L6.99995 6.625L1.37495 7.46875C0.9687 7.53125 0.81245 8.0625 1.12495 8.34375L5.2187 12.5625L4.24995 18.4687C4.18745 18.875 4.5937 19.2188 4.9687 18.9688L10.0624 16.1875L15.1249 18.9688C15.4687 19.1563 15.9062 18.8437 15.8124 18.4687L14.8437 12.5625L18.9374 8.34375C19.1874 8.0625 19.0624 7.53125 18.6562 7.46875Z"
                        fill="#FFA645"
                      />
                    </g>
                    <defs>
                      <clipPath id="clip0_1008_11877">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}
                <span className="mr-1">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <g clipPath="url(#clip0_1008_11877)">
                      <path
                        d="M18.6562 7.46875L12.9999 6.59375L10.4375 1.21875C10.25 0.84375 9.74995 0.84375 9.56245 1.21875L6.99995 6.625L1.37495 7.46875C0.9687 7.53125 0.81245 8.0625 1.12495 8.34375L5.2187 12.5625L4.24995 18.4687C4.18745 18.875 4.5937 19.2188 4.9687 18.9688L10.0624 16.1875L15.1249 18.9688C15.4687 19.1563 15.9062 18.8437 15.8124 18.4687L14.8437 12.5625L18.9374 8.34375C19.1874 8.0625 19.0624 7.53125 18.6562 7.46875Z"
                        fill="#FFA645"
                      />
                    </g>
                    <defs>
                      <clipPath id="clip0_1008_11877">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
              </div>
              <span className="text-base font-medium text-[#111928] dark:text-white">4.7 out of 5</span>
            </div>
            <p className="pb-10 pt-3 text-base font-medium text-[#637381] dark:text-[#9CA3AF]">
              40 customer ratings
            </p>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="whitespace-nowrap text-base font-medium text-[#111928] dark:text-white">
                  5 star
                </span>
                <div className="relative mx-3 h-[14px] w-full rounded-full bg-[#F3F4F6] dark:bg-[#111928]">
                  <div className="absolute left-0 top-0 h-full w-[84%] rounded-full bg-[#FFA645]" />
                </div>
                <span className="whitespace-nowrap text-base font-medium text-[#111928] dark:text-white">
                  84%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="whitespace-nowrap text-base font-medium text-[#111928] dark:text-white">
                  4 star
                </span>
                <div className="relative mx-3 h-[14px] w-full rounded-full bg-[#F3F4F6] dark:bg-[#111928]">
                  <div className="absolute left-0 top-0 h-full w-[50%] rounded-full bg-[#FFA645]" />
                </div>
                <span className="whitespace-nowrap text-base font-medium text-[#111928] dark:text-white">
                  9%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="whitespace-nowrap text-base font-medium text-[#111928] dark:text-white">
                  3 star
                </span>
                <div className="relative mx-3 h-[14px] w-full rounded-full bg-[#F3F4F6] dark:bg-[#111928]">
                  <div className="absolute left-0 top-0 h-full w-[40%] rounded-full bg-[#FFA645]" />
                </div>
                <span className="whitespace-nowrap text-base font-medium text-[#111928] dark:text-white">
                  4%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="whitespace-nowrap text-base font-medium text-[#111928] dark:text-white">
                  2 star
                </span>
                <div className="relative mx-3 h-[14px] w-full rounded-full bg-[#F3F4F6] dark:bg-[#111928]">
                  <div className="absolute left-0 top-0 h-full w-[20%] rounded-full bg-[#FFA645]" />
                </div>
                <span className="whitespace-nowrap text-base font-medium text-[#111928] dark:text-white">
                  2%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="whitespace-nowrap text-base font-medium text-[#111928] dark:text-white">
                  1 star
                </span>
                <div className="relative mx-3 h-[14px] w-full rounded-full bg-[#F3F4F6] dark:bg-[#111928]">
                  <div className="absolute left-0 top-0 h-full w-[10%] rounded-full bg-[#FFA645]" />
                </div>
                <span className="whitespace-nowrap text-base font-medium text-[#111928] dark:text-white">
                  1%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
