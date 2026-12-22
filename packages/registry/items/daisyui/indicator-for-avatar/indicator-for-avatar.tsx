export interface IndicatorForAvatarProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function IndicatorForAvatar({ text = "Justice", className }: IndicatorForAvatarProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="avatar indicator">
        <span className="indicator-item badge badge-secondary">{text}</span>
        <div className="h-20 w-20 rounded-lg">
          <img
            alt="Tailwind CSS examples"
            src="https://img.daisyui.com/images/profile/demo/batperson@192.webp"
          />
        </div>
      </div>
    </div>
  )
}
