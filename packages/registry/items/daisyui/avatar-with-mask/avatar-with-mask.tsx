export interface AvatarWithMaskProps {
  /** Clase CSS */
  className?: string
}

export function AvatarWithMask({ className }: AvatarWithMaskProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="avatar">
        <div className="mask mask-heart w-24">
          <img
            alt="Tailwind-CSS-Avatar-component"
            src="https://img.daisyui.com/images/profile/demo/distracted3@192.webp"
          />
        </div>
      </div>
      <div className="avatar">
        <div className="mask mask-squircle w-24">
          <img
            alt="Tailwind-CSS-Avatar-component"
            src="https://img.daisyui.com/images/profile/demo/distracted1@192.webp"
          />
        </div>
      </div>
      <div className="avatar">
        <div className="mask mask-hexagon-2 w-24">
          <img
            alt="Tailwind-CSS-Avatar-component"
            src="https://img.daisyui.com/images/profile/demo/distracted2@192.webp"
          />
        </div>
      </div>
    </div>
  )
}
