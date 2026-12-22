export interface StackedImagesProps {
  /** Clase CSS */
  className?: string
}

export function StackedImages({ className }: StackedImagesProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="stack w-48">
        <img
          alt="Tailwind CSS example 1"
          src="https://img.daisyui.com/images/stock/photo-1572635148818-ef6fd45eb394.webp"
          className="rounded-box"
        />
        {" "}
        <img
          alt="Tailwind CSS example 2"
          src="https://img.daisyui.com/images/stock/photo-1565098772267-60af42b81ef2.webp"
          className="rounded-box"
        />
        {" "}
        <img
          alt="Tailwind CSS example 3"
          src="https://img.daisyui.com/images/stock/photo-1559703248-dcaaec9fab78.webp"
          className="rounded-box"
        />
      </div>
    </div>
  )
}
