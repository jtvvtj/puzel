export interface Brands01Props {
  /** Clase CSS */
  className?: string
}

export function Brands01({ className }: Brands01Props) {
  return (
    <section className={className ? "bg-white py-20 dark:bg-[#111928] lg:py-[120px] " + className : "bg-white py-20 dark:bg-[#111928] lg:py-[120px]"}>
      <div className="container mx-auto px-4">
        <div className="-mx-4 flex flex-wrap">
          <div className="w-full px-4">
            <div className="flex flex-wrap items-center justify-center">
              <a
                href="#"
                className="mx-4 flex w-[150px] items-center justify-center py-5 2xl:w-[180px]"
              >
                <img
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/assets/images/brands/graygrids.svg"
                  alt="image"
                  className="h-10 w-full dark:hidden"
                />
                {" "}
                <img
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/assets/images/brands/graygrids-white.svg"
                  alt="image"
                  className="hidden h-10 w-full dark:block"
                />
              </a>
              {" "}
              <a
                href="#"
                className="mx-4 flex w-[150px] items-center justify-center py-5 2xl:w-[180px]"
              >
                <img
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/assets/images/brands/lineicons.svg"
                  alt="image"
                  className="h-10 w-full dark:hidden"
                />
                {" "}
                <img
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/assets/images/brands/lineIcons-white.svg"
                  alt="image"
                  className="hidden h-10 w-full dark:block"
                />
              </a>
              {" "}
              <a
                href="#"
                className="mx-4 flex w-[150px] items-center justify-center py-5 2xl:w-[180px]"
              >
                <img
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/assets/images/brands/uideck.svg"
                  alt="image"
                  className="h-10 w-full dark:hidden"
                />
                {" "}
                <img
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/assets/images/brands/uideck-white.svg"
                  alt="image"
                  className="hidden h-10 w-full dark:block"
                />
              </a>
              {" "}
              <a
                href="#"
                className="mx-4 flex w-[150px] items-center justify-center py-5 2xl:w-[180px]"
              >
                <img
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/assets/images/brands/ayroui.svg"
                  alt="image"
                  className="h-10 w-full dark:hidden"
                />
                {" "}
                <img
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/assets/images/brands/ayroui-white.svg"
                  alt="image"
                  className="hidden h-10 w-full dark:block"
                />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
