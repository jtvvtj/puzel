export interface CheckboxAdamgieblProudDonkey24Props {
  /** Clase CSS */
  className?: string
}

export function CheckboxAdamgieblProudDonkey24({ className }: CheckboxAdamgieblProudDonkey24Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-adamgiebl-proud-donkey-24 " + className : "puzel-uiverse-checkbox-adamgiebl-proud-donkey-24"}
      style={{ display: "contents" }}
    >
      <label className="container">
        <input type="checkbox" defaultChecked />
        <div className="checkmark" />
      </label>
    </div>
  )
}
