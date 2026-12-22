export interface SwitchNawsomeShortDolphin98Props {
  /** Clase CSS */
  className?: string
}

export function SwitchNawsomeShortDolphin98({ className }: SwitchNawsomeShortDolphin98Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-nawsome-short-dolphin-98 " + className : "puzel-uiverse-switch-nawsome-short-dolphin-98"}
      style={{ display: "contents" }}
    >
      <label><input value="on" name="dummy" type="checkbox" className="bubble" /></label>
    </div>
  )
}
