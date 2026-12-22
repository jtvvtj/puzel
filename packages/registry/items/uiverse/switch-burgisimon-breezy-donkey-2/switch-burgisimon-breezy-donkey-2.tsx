export interface SwitchBurgisimonBreezyDonkey2Props {
  /** Clase CSS */
  className?: string
}

export function SwitchBurgisimonBreezyDonkey2({ className }: SwitchBurgisimonBreezyDonkey2Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-burgisimon-breezy-donkey-2 " + className : "puzel-uiverse-switch-burgisimon-breezy-donkey-2"}
      style={{ display: "contents" }}
    >
      <label className="switch"><input type="checkbox" /> <span className="slider" /></label>
    </div>
  )
}
