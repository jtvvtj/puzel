export interface SwitchAmitDasitRottenRat40Props {
  /** Clase CSS */
  className?: string
}

export function SwitchAmitDasitRottenRat40({ className }: SwitchAmitDasitRottenRat40Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-amit-dasit-rotten-rat-40 " + className : "puzel-uiverse-switch-amit-dasit-rotten-rat-40"}
      style={{ display: "contents" }}
    >
      <label className="switch"><input type="checkbox" /> <span className="slider" /></label>
    </div>
  )
}
