export interface CheckboxMobinkakeiTenderBadger3Props {
  /** Clase CSS */
  className?: string
}

export function CheckboxMobinkakeiTenderBadger3({ className }: CheckboxMobinkakeiTenderBadger3Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-mobinkakei-tender-badger-3 " + className : "puzel-uiverse-checkbox-mobinkakei-tender-badger-3"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <label>
          <input className="play-btn" type="checkbox" />
          <div className="play-icon" />
          <div className="pause-icon" />
        </label>
      </div>
    </div>
  )
}
