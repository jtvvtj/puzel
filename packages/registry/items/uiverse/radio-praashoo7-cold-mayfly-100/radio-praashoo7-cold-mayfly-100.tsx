export interface RadioPraashoo7ColdMayfly100Props {
  /** Clase CSS */
  className?: string
}

export function RadioPraashoo7ColdMayfly100({ className }: RadioPraashoo7ColdMayfly100Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-praashoo7-cold-mayfly-100 " + className : "puzel-uiverse-radio-praashoo7-cold-mayfly-100"}
      style={{ display: "contents" }}
    >
      <div className="radio-input">
        <input value="value-1" name="value-radio" id="value-1" type="radio" />
        <div className="plus1"><div className="plus2" /></div>
        <input value="value-2" name="value-radio" id="value-2" type="radio" defaultChecked />
        <div className="plus1"><div className="plus2" /></div>
        <input value="value-3" name="value-radio" id="value-3" type="radio" />
        <div className="plus1"><div className="plus2" /></div>
      </div>
    </div>
  )
}
