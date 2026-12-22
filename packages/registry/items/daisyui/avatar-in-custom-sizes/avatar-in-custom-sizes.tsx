export interface AvatarInCustomSizesProps {
  /** Clase CSS */
  className?: string
}

export function AvatarInCustomSizes({ className }: AvatarInCustomSizesProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="avatar">
        <div className="w-32 rounded">
          <img
            alt="Tailwind-CSS-Avatar-component"
            src="https://img.daisyui.com/images/profile/demo/superperson@192.webp"
          />
        </div>
      </div>
      <div className="avatar">
        <div className="w-20 rounded">
          <img
            src="https://img.daisyui.com/images/profile/demo/superperson@192.webp"
            alt="Tailwind-CSS-Avatar-component"
          />
        </div>
      </div>
      <div className="avatar">
        <div className="w-16 rounded">
          <img
            src="https://img.daisyui.com/images/profile/demo/superperson@192.webp"
            alt="Tailwind-CSS-Avatar-component"
          />
        </div>
      </div>
      <div className="avatar">
        <div className="w-8 rounded">
          <img
            src="https://img.daisyui.com/images/profile/demo/superperson@192.webp"
            alt="Tailwind-CSS-Avatar-component"
          />
        </div>
      </div>
    </div>
  )
}
