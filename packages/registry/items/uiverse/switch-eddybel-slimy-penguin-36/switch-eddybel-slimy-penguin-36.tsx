export interface SwitchEddybelSlimyPenguin36Props {
  /** Clase CSS */
  className?: string
}

export function SwitchEddybelSlimyPenguin36({ className }: SwitchEddybelSlimyPenguin36Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-eddybel-slimy-penguin-36 " + className : "puzel-uiverse-switch-eddybel-slimy-penguin-36"}
      style={{ display: "contents" }}
    >
      <label className="switch">
        <input type="checkbox" className="input__check" />
        {" "}
        <span className="slider" />
      </label>
    </div>
  )
}
