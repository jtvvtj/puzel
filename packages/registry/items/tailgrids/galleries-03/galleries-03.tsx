export interface Galleries03Props {
  /** Clase CSS */
  className?: string
}

export function Galleries03({ className }: Galleries03Props) {
  return (
    <section className={className ? "bg-white py-20 dark:bg-[#111928] " + className : "bg-white py-20 dark:bg-[#111928]"}>
      <div className="container mx-auto px-4">
        <div className="break-inside-avoid gap-8 md:columns-2">
          <div className="mb-8 overflow-hidden rounded-xl">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-03/image-1.jpg"
              alt="gallery image"
              className="w-full object-cover object-center"
            />
          </div>
          <div className="mb-8 overflow-hidden rounded-xl">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-03/image-2.jpg"
              alt="gallery image"
              className="w-full object-cover object-center"
            />
          </div>
          <div className="mb-8 overflow-hidden rounded-xl">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-03/image-3.jpg"
              alt="gallery image"
              className="w-full object-cover object-center"
            />
          </div>
          <div className="mb-8 overflow-hidden rounded-xl">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-03/image-4.jpg"
              alt="gallery image"
              className="w-full object-cover object-center"
            />
          </div>
          <div className="mb-8 overflow-hidden rounded-xl">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-03/image-5.jpg"
              alt="gallery image"
              className="w-full object-cover object-center"
            />
          </div>
          <div className="mb-8 overflow-hidden rounded-xl">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-03/image-6.jpg"
              alt="gallery image"
              className="w-full object-cover object-center"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
