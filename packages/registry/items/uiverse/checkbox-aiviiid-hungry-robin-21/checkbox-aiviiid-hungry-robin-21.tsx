export interface CheckboxAiviiidHungryRobin21Props {
  /** Clase CSS */
  className?: string
}

export function CheckboxAiviiidHungryRobin21({ className }: CheckboxAiviiidHungryRobin21Props) {
  return (
    <div
      className={className ? "tgh-uiverse-checkbox-aiviiid-hungry-robin-21 " + className : "tgh-uiverse-checkbox-aiviiid-hungry-robin-21"}
      style={{ display: "contents" }}
    >
      <label className="container">
        <input type="checkbox" defaultChecked />
        <div className="checkmark" />
      </label>
    </div>
  )
}
