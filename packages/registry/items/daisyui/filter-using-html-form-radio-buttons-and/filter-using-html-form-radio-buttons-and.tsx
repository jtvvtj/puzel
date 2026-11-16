export interface FilterUsingHtmlFormRadioButtonsAndProps {
  /** Clase CSS */
  className?: string
}

export function FilterUsingHtmlFormRadioButtonsAnd({ className }: FilterUsingHtmlFormRadioButtonsAndProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <form className="filter">
        <input className="btn btn-square" type="reset" value="×" />
        {" "}
        <input className="btn" type="radio" name="frameworks" aria-label="Svelte" />
        {" "}
        <input className="btn" type="radio" name="frameworks" aria-label="Vue" />
        {" "}
        <input className="btn" type="radio" name="frameworks" aria-label="React" />
      </form>
    </div>
  )
}
