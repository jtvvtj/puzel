export interface AvatarGroupWithCounterProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function AvatarGroupWithCounter({ text = "+99", className }: AvatarGroupWithCounterProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="avatar-group -space-x-6">
        <div className="avatar">
          <div className="w-12">
            <img
              alt="Tailwind-CSS-Avatar-component"
              src="https://img.daisyui.com/images/profile/demo/batperson@192.webp"
            />
          </div>
        </div>
        <div className="avatar">
          <div className="w-12">
            <img
              alt="Tailwind-CSS-Avatar-component"
              src="https://img.daisyui.com/images/profile/demo/spiderperson@192.webp"
            />
          </div>
        </div>
        <div className="avatar">
          <div className="w-12">
            <img
              alt="Tailwind-CSS-Avatar-component"
              src="https://img.daisyui.com/images/profile/demo/averagebulk@192.webp"
            />
          </div>
        </div>
        <div className="avatar avatar-placeholder">
          <div className="bg-neutral text-neutral-content w-12"><span>{text}</span></div>
        </div>
      </div>
    </div>
  )
}
