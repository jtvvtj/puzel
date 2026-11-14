export interface Galleries04Props {
  /** Clase CSS */
  className?: string
}

export function Galleries04({ className }: Galleries04Props) {
  return (
    <section className={className ? "bg-white py-20 dark:bg-[#111928] " + className : "bg-white py-20 dark:bg-[#111928]"}>
      <div className="container mx-auto px-4">
        <div className="break-inside-avoid gap-8 md:columns-2 lg:columns-3">
          <div className="mb-8 overflow-hidden rounded-xl">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-04/image-1.jpg"
              alt="gallery image"
              className="w-full object-cover object-center"
            />
          </div>
          <div className="mb-8 overflow-hidden rounded-xl">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-04/image-4.jpg"
              alt="gallery image"
              className="w-full object-cover object-center"
            />
          </div>
          <div className="mb-8 overflow-hidden rounded-xl">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-04/image-7.jpg"
              alt="gallery image"
              className="w-full object-cover object-center"
            />
          </div>
          <div className="mb-8 overflow-hidden rounded-xl">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-04/image-2.jpg"
              alt="gallery image"
              className="w-full object-cover object-center"
            />
          </div>
          <div className="mb-8 overflow-hidden rounded-xl">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-04/image-5.jpg"
              alt="gallery image"
              className="w-full object-cover object-center"
            />
          </div>
          <div className="mb-8 overflow-hidden rounded-xl">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-04/image-8.jpg"
              alt="gallery image"
              className="w-full object-cover object-center"
            />
          </div>
          <div className="mb-8 overflow-hidden rounded-xl">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-04/image-3.jpg"
              alt="gallery image"
              className="w-full object-cover object-center"
            />
          </div>
          <div className="mb-8 overflow-hidden rounded-xl">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-04/image-6.jpg"
              alt="gallery image"
              className="w-full object-cover object-center"
            />
          </div>
          <div className="mb-8 overflow-hidden rounded-xl">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-04/image-9.jpg"
              alt="gallery image"
              className="w-full object-cover object-center"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
