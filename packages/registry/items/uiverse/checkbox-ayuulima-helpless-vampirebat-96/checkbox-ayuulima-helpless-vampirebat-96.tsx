export interface CheckboxAyuulimaHelplessVampirebat96Props {
  /** Clase CSS */
  className?: string
}

export function CheckboxAyuulimaHelplessVampirebat96({ className }: CheckboxAyuulimaHelplessVampirebat96Props) {
  return (
    <div
      className={className ? "tgh-uiverse-checkbox-ayuulima-helpless-vampirebat-96 " + className : "tgh-uiverse-checkbox-ayuulima-helpless-vampirebat-96"}
      style={{ display: "contents" }}
    >
      <label className="container">
        <input defaultChecked type="checkbox" />
        <div className="checkmark" />
      </label>
    </div>
  )
}
