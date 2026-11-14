export interface PageTitle03Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function PageTitle03({ text = "Add New Item", className }: PageTitle03Props) {
  return (
    <section className={className ? "bg-white py-[70px] dark:bg-[#111928] " + className : "bg-white py-[70px] dark:bg-[#111928]"}>
      <div className="mx-auto px-4 sm:container">
        <div className="items-center justify-between border-b border-[#DFE4EA] md:flex dark:border-[#374151]">
          <div className="mb-6 w-full">
            <h2 className="mb-2 text-2xl font-semibold text-[#111928] dark:text-white">
              Your Favorite Items
            </h2>
            <p className="text-sm font-medium text-[#637381] dark:text-[#9CA3AF]">
              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Cras ultrices lectus sem.
            </p>
          </div>
          <div className="mb-6">
            <button className="inline-flex items-center justify-center whitespace-nowrap rounded-sm bg-[#3758F9] px-5 py-[10px] text-sm font-medium text-white hover:bg-[#3758F9]/90">
              {text}
              {" "}
              <span className="pl-2">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 18 18"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M8.99961 2.39961C5.35453 2.39961 2.39961 5.35453 2.39961 8.99961C2.39961 12.6447 5.35453 15.5996 8.99961 15.5996C12.6447 15.5996 15.5996 12.6447 15.5996 8.99961C15.5996 5.35453 12.6447 2.39961 8.99961 2.39961ZM0.599609 8.99961C0.599609 4.36042 4.36042 0.599609 8.99961 0.599609C13.6388 0.599609 17.3996 4.36042 17.3996 8.99961C17.3996 13.6388 13.6388 17.3996 8.99961 17.3996C4.36042 17.3996 0.599609 13.6388 0.599609 8.99961Z"
                    fill="white"
                  />
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M8.99961 5.09961C9.49667 5.09961 9.89961 5.50255 9.89961 5.99961V11.9996C9.89961 12.4967 9.49667 12.8996 8.99961 12.8996C8.50255 12.8996 8.09961 12.4967 8.09961 11.9996V5.99961C8.09961 5.50255 8.50255 5.09961 8.99961 5.09961Z"
                    fill="white"
                  />
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M5.09961 8.99961C5.09961 8.50255 5.50255 8.09961 5.99961 8.09961H11.9996C12.4967 8.09961 12.8996 8.50255 12.8996 8.99961C12.8996 9.49667 12.4967 9.89961 11.9996 9.89961H5.99961C5.50255 9.89961 5.09961 9.49667 5.09961 8.99961Z"
                    fill="white"
                  />
                </svg>
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
