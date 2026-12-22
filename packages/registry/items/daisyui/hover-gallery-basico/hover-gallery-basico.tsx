export interface HoverGalleryBasicoProps {
  /** Clase CSS */
  className?: string
}

export function HoverGalleryBasico({ className }: HoverGalleryBasicoProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <figure className="hover-gallery max-w-60">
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
    </div>
  )
}
