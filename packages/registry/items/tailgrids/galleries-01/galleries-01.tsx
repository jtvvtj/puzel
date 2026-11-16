export interface Galleries01Props {
  /** Clase CSS */
  className?: string
}

export function Galleries01({ className }: Galleries01Props) {
  return (
    <section className={className ? "bg-white py-20 dark:bg-[#111928] " + className : "bg-white py-20 dark:bg-[#111928]"}>
      <div className="container mx-auto px-4">
        <div className="grid gap-8 md:grid-cols-2">
          <div className="overflow-hidden rounded-xl">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-01/image-1.jpg"
              alt="gallery image"
              className="w-full object-cover object-center"
            />
          </div>
          <div className="overflow-hidden rounded-xl">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-01/image-2.jpg"
              alt="gallery image"
              className="w-full object-cover object-center"
            />
          </div>
          <div className="overflow-hidden rounded-xl">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-01/image-3.jpg"
              alt="gallery image"
              className="w-full object-cover object-center"
            />
          </div>
          <div className="overflow-hidden rounded-xl">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/galleries/gallery-01/image-4.jpg"
              alt="gallery image"
              className="w-full object-cover object-center"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
