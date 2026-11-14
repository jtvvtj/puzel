export interface TableGrids01Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TableGrids01({ text = "personal_image.jpg", className }: TableGrids01Props) {
  return (
    <section className={className ? "bg-white pb-[84px] pt-[120px] dark:bg-[#111928] " + className : "bg-white pb-[84px] pt-[120px] dark:bg-[#111928]"}>
      <div className="mx-auto px-4 sm:container">
        <div className="mb-9">
          <h2 className="mb-2 text-2xl font-semibold text-[#111928] sm:text-[28px] dark:text-white">
            My Library
          </h2>
          <p className="text-base text-[#637381] dark:text-[#9CA3AF]">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit.
          </p>
        </div>
        <div className="-mx-4 flex flex-wrap">
          <div className="w-full px-4 sm:w-1/2 lg:w-1/3 xl:w-1/4">
            <div className="mb-9">
              <div className="mb-[10px] overflow-hidden rounded-sm">
                <img
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/application/images/table-grids/table-grid-01/image-01.jpg"
                  alt="table grids"
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <div>
                <a
                  href="#"
                  className="inline-block text-base font-medium text-[#111928] hover:text-[#3758F9] dark:text-white"
                >
                  family_photo.jpg
                </a>
                <p className="text-sm text-[#637381] dark:text-[#9CA3AF]">589KB</p>
              </div>
            </div>
          </div>
          <div className="w-full px-4 sm:w-1/2 lg:w-1/3 xl:w-1/4">
            <div className="mb-9">
              <div className="mb-[10px] overflow-hidden rounded-sm">
                <img
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/application/images/table-grids/table-grid-01/image-02.jpg"
                  alt="table grids"
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <div>
                <a
                  href="#"
                  className="inline-block text-base font-medium text-[#111928] hover:text-[#3758F9] dark:text-white"
                >
                  office_tour.png
                </a>
                <p className="text-sm text-[#637381] dark:text-[#9CA3AF]">985KB</p>
              </div>
            </div>
          </div>
          <div className="w-full px-4 sm:w-1/2 lg:w-1/3 xl:w-1/4">
            <div className="mb-9">
              <div className="mb-[10px] overflow-hidden rounded-sm">
                <img
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/application/images/table-grids/table-grid-01/image-03.jpg"
                  alt="table grids"
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <div>
                <a
                  href="#"
                  className="inline-block text-base font-medium text-[#111928] hover:text-[#3758F9] dark:text-white"
                >
                  {text}
                </a>
                <p className="text-sm text-[#637381] dark:text-[#9CA3AF]">4MB</p>
              </div>
            </div>
          </div>
          <div className="w-full px-4 sm:w-1/2 lg:w-1/3 xl:w-1/4">
            <div className="mb-9">
              <div className="mb-[10px] overflow-hidden rounded-sm">
                <img
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/application/images/table-grids/table-grid-01/image-04.jpg"
                  alt="table grids"
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <div>
                <a
                  href="#"
                  className="inline-block text-base font-medium text-[#111928] hover:text-[#3758F9] dark:text-white"
                >
                  my_photo.jpg
                </a>
                <p className="text-sm text-[#637381] dark:text-[#9CA3AF]">993KB</p>
              </div>
            </div>
          </div>
          <div className="w-full px-4 sm:w-1/2 lg:w-1/3 xl:w-1/4">
            <div className="mb-9">
              <div className="mb-[10px] overflow-hidden rounded-sm">
                <img
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/application/images/table-grids/table-grid-01/image-05.jpg"
                  alt="table grids"
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <div>
                <a
                  href="#"
                  className="inline-block text-base font-medium text-[#111928] hover:text-[#3758F9] dark:text-white"
                >
                  mother_image.jpg
                </a>
                <p className="text-sm text-[#637381] dark:text-[#9CA3AF]">7MB</p>
              </div>
            </div>
          </div>
          <div className="w-full px-4 sm:w-1/2 lg:w-1/3 xl:w-1/4">
            <div className="mb-9">
              <div className="mb-[10px] overflow-hidden rounded-sm">
                <img
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/application/images/table-grids/table-grid-01/image-06.jpg"
                  alt="table grids"
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <div>
                <a
                  href="#"
                  className="inline-block text-base font-medium text-[#111928] hover:text-[#3758F9] dark:text-white"
                >
                  father_image.jpg
                </a>
                <p className="text-sm text-[#637381] dark:text-[#9CA3AF]">2MB</p>
              </div>
            </div>
          </div>
          <div className="w-full px-4 sm:w-1/2 lg:w-1/3 xl:w-1/4">
            <div className="mb-9">
              <div className="mb-[10px] overflow-hidden rounded-sm">
                <img
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/application/images/table-grids/table-grid-01/image-07.jpg"
                  alt="table grids"
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <div>
                <a
                  href="#"
                  className="inline-block text-base font-medium text-[#111928] hover:text-[#3758F9] dark:text-white"
                >
                  brother_image.jpg
                </a>
                <p className="text-sm text-[#637381] dark:text-[#9CA3AF]">343KB</p>
              </div>
            </div>
          </div>
          <div className="w-full px-4 sm:w-1/2 lg:w-1/3 xl:w-1/4">
            <div className="mb-9">
              <div className="mb-[10px] overflow-hidden rounded-sm">
                <img
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/application/images/table-grids/table-grid-01/image-08.jpg"
                  alt="table grids"
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <div>
                <a
                  href="#"
                  className="inline-block text-base font-medium text-[#111928] hover:text-[#3758F9] dark:text-white"
                >
                  sister_image.jpg
                </a>
                <p className="text-sm text-[#637381] dark:text-[#9CA3AF]">5MB</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
