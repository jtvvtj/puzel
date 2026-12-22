export interface SwitchGuilhermeyohanGreatSnake42Props {
  /** Clase CSS */
  className?: string
}

export function SwitchGuilhermeyohanGreatSnake42({ className }: SwitchGuilhermeyohanGreatSnake42Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-guilhermeyohan-great-snake-42 " + className : "puzel-uiverse-switch-guilhermeyohan-great-snake-42"}
      style={{ display: "contents" }}
    >
      <div className="checkbox-apple">
        <input className="yep" id="check-apple" type="checkbox" />
        {" "}
        <label htmlFor="check-apple" />
      </div>
    </div>
  )
}
