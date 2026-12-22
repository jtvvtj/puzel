export interface CheckboxBocikondSpottyElephant13Props {
  /** Clase CSS */
  className?: string
}

export function CheckboxBocikondSpottyElephant13({ className }: CheckboxBocikondSpottyElephant13Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-bocikond-spotty-elephant-13 " + className : "puzel-uiverse-checkbox-bocikond-spotty-elephant-13"}
      style={{ display: "contents" }}
    >
      <label className="container">
        <input defaultChecked type="checkbox" />
        <div className="checkmark" />
      </label>
    </div>
  )
}
