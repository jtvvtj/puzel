export interface AvatarGroupProps {
  /** Clase CSS */
  className?: string
}

export function AvatarGroup({ className }: AvatarGroupProps) {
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
        <div className="avatar">
          <div className="w-12">
            <img
              alt="Tailwind-CSS-Avatar-component"
              src="https://img.daisyui.com/images/profile/demo/wonderperson@192.webp"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
