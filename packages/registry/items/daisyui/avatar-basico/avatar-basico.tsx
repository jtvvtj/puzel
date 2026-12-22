export interface AvatarBasicoProps {
  /** Clase CSS */
  className?: string
}

export function AvatarBasico({ className }: AvatarBasicoProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="avatar">
        <div className="w-24 rounded">
          <img
            alt="Tailwind-CSS-Avatar-component"
            src="https://img.daisyui.com/images/profile/demo/batperson@192.webp"
          />
        </div>
      </div>
    </div>
  )
}
