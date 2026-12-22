export interface RadioRorolandUnluckyGoose22Props {
  /** Clase CSS */
  className?: string
}

export function RadioRorolandUnluckyGoose22({ className }: RadioRorolandUnluckyGoose22Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-roroland-unlucky-goose-22 " + className : "puzel-uiverse-radio-roroland-unlucky-goose-22"}
      style={{ display: "contents" }}
    >
      <div className="radio-input">
        <div>
          <label htmlFor="circrad1">
            <input value="circvalue-1" id="circrad1" name="namcircle" type="radio" defaultChecked />
          </label>
          {" "}
          <label htmlFor="circrad2">
            <input value="circvalue-2" id="circrad2" name="namcircle" type="radio" />
          </label>
          {" "}
          <label htmlFor="circrad3">
            <input value="circvalue-3" id="circrad3" name="namcircle" type="radio" />
          </label>
        </div>
        <div className="circ-container">
          <div className="circle" />
          <div className="circle" />
          <div className="circle" />
          <div className="circle" />
          <div className="circle" />
          <div className="circle" />
          <div className="circle" />
          <div className="circle" />
        </div>
      </div>
    </div>
  )
}
