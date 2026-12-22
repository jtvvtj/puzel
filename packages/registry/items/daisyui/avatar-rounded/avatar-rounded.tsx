export interface AvatarRoundedProps {
  /** Clase CSS */
  className?: string
}

export function AvatarRounded({ className }: AvatarRoundedProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="avatar">
        <div className="w-24 rounded-xl">
          <img
            alt="Tailwind-CSS-Avatar-component"
            src="https://img.daisyui.com/images/profile/demo/yellingwoman@192.webp"
          />
        </div>
      </div>
      <div className="avatar">
        <div className="w-24 rounded-full">
          <img
            alt="Tailwind-CSS-Avatar-component"
            src="https://img.daisyui.com/images/profile/demo/yellingcat@192.webp"
          />
        </div>
      </div>
    </div>
  )
}
