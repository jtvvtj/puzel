import { AlpineScope } from "@reg/tailgrids/alpine-scope/alpine-scope"

export interface Galleries05Props {
  /** Clase CSS */
  className?: string
}

export function Galleries05({ className }: Galleries05Props) {
  return (
    <AlpineScope className={className ? "contents " + className : "contents"}>
      <section className="bg-white py-20 dark:bg-[#111928]">
        <div className="container mx-auto px-4">
          <div data-x-data="{activeIndex: 1}">
            <div className="mb-6">
              <div className="overflow-hidden rounded-xl">
                <img
                  data-x-show="activeIndex === 1"
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-05/image-1.jpg"
                  alt="gallery image"
                  className="w-full object-cover object-center"
                />
                {" "}
                <img
                  data-x-show="activeIndex === 2"
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-05/image-2.jpg"
                  alt="gallery image"
                  className="w-full object-cover object-center"
                />
                {" "}
                <img
                  data-x-show="activeIndex === 3"
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-05/image-3.jpg"
                  alt="gallery image"
                  className="w-full object-cover object-center"
                />
                {" "}
                <img
                  data-x-show="activeIndex === 4"
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-05/image-4.jpg"
                  alt="gallery image"
                  className="w-full object-cover object-center"
                />
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-4 md:gap-6">
              <button
                data-x-click="activeIndex = 1"
                data-x-class="activeIndex === 1 ? 'border-[#3758F9]' : 'border-transparent'"
                className="overflow-hidden rounded-lg border lg:rounded-xl"
              >
                <img
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-05/thumbnail-1.jpg"
                  alt="thumbnail-1"
                  className="w-full object-cover object-center"
                />
              </button>
              {" "}
              <button
                data-x-click="activeIndex = 2"
                data-x-class="activeIndex === 2 ? 'border-[#3758F9]' : 'border-transparent'"
                className="overflow-hidden rounded-lg border lg:rounded-xl"
              >
                <img
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-05/thumbnail-2.jpg"
                  alt="thumbnail-2"
                  className="w-full object-cover object-center"
                />
              </button>
              {" "}
              <button
                data-x-click="activeIndex = 3"
                data-x-class="activeIndex === 3 ? 'border-[#3758F9]' : 'border-transparent'"
                className="overflow-hidden rounded-lg border lg:rounded-xl"
              >
                <img
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-05/thumbnail-3.jpg"
                  alt="thumbnail-3"
                  className="w-full object-cover object-center"
                />
              </button>
              {" "}
              <button
                data-x-click="activeIndex = 4"
                data-x-class="activeIndex === 4 ? 'border-[#3758F9]' : 'border-transparent'"
                className="overflow-hidden rounded-lg border lg:rounded-xl"
              >
                <img
                  src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-05/thumbnail-4.jpg"
                  alt="thumbnail-4"
                  className="w-full object-cover object-center"
                />
              </button>
            </div>
          </div>
        </div>
      </section>
    </AlpineScope>
  )
}
