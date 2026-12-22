export interface CheckboxCatracoHungrySquid59Props {
  /** Clase CSS */
  className?: string
}

export function CheckboxCatracoHungrySquid59({ className }: CheckboxCatracoHungrySquid59Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-catraco-hungry-squid-59 " + className : "puzel-uiverse-checkbox-catraco-hungry-squid-59"}
      style={{ display: "contents" }}
    >
      <label className="container">
        <input type="checkbox" defaultChecked />
        <div className="checkmark" />
        <svg width="50" height="50" xmlns="http://www.w3.org/2000/svg" className="celebrate">
          <polygon points="0,0 10,10" />
          <polygon points="0,25 10,25" />
          <polygon points="0,50 10,40" />
          <polygon points="50,0 40,10" />
          <polygon points="50,25 40,25" />
          <polygon points="50,50 40,40" />
        </svg>
      </label>
    </div>
  )
}
