export interface SwitchIlkhoeriBlueZebra2Props {
  /** Clase CSS */
  className?: string
}

export function SwitchIlkhoeriBlueZebra2({ className }: SwitchIlkhoeriBlueZebra2Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-ilkhoeri-blue-zebra-2 " + className : "puzel-uiverse-switch-ilkhoeri-blue-zebra-2"}
      style={{ display: "contents" }}
    >
      <div className="switch-wrap">
        <input
          className="switch-input"
          aria-label="switch"
          name="switch"
          id="switch"
          type="checkbox"
          hidden
        />
        {" "}
        <label className="switch-label" htmlFor="switch" />
        {" "}
        <span className="switch-marbles" />
      </div>
    </div>
  )
}
