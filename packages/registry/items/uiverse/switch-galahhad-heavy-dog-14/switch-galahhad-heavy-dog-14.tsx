export interface SwitchGalahhadHeavyDog14Props {
  /** Clase CSS */
  className?: string
}

export function SwitchGalahhadHeavyDog14({ className }: SwitchGalahhadHeavyDog14Props) {
  return (
    <div
      className={className ? "tgh-uiverse-switch-galahhad-heavy-dog-14 " + className : "tgh-uiverse-switch-galahhad-heavy-dog-14"}
      style={{ display: "contents" }}
    >
      <label className="ui-switch">
        <input type="checkbox" />
        <div className="slider"><div className="circle" /></div>
      </label>
    </div>
  )
}
