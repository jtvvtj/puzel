export interface HoverGalleryInACardProps {
  /** Descripción */
  description?: string
  /** Clase CSS */
  className?: string
}

export function HoverGalleryInACard({ description = "High Quality classic cap hat with stitch logo", className }: HoverGalleryInACardProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="card card-sm bg-base-200 max-w-60 shadow">
        <figure className="hover-gallery">
          <img
            alt="Tailwind CSS image hover gallery"
            src="https://img.daisyui.com/images/stock/daisyui-hat-1.webp"
          />
          {" "}
          <img
            alt="Tailwind CSS image hover gallery"
            src="https://img.daisyui.com/images/stock/daisyui-hat-2.webp"
          />
          {" "}
          <img
            alt="Tailwind CSS image hover gallery"
            src="https://img.daisyui.com/images/stock/daisyui-hat-3.webp"
          />
          {" "}
          <img
            alt="Tailwind CSS image hover gallery"
            src="https://img.daisyui.com/images/stock/daisyui-hat-4.webp"
          />
        </figure>
        <div className="card-body">
          <h2 className="card-title flex justify-between">
            daisyUI Hat{" "}
            <span className="font-normal">$25</span>
          </h2>
          <p>{description}</p>
        </div>
      </div>
    </div>
  )
}
