export interface FilterUsingHtmlFormCheckboxesAndAProps {
  /** Clase CSS */
  className?: string
}

export function FilterUsingHtmlFormCheckboxesAndA({ className }: FilterUsingHtmlFormCheckboxesAndAProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <form className="filter">
        <input className="btn" type="checkbox" name="frameworks" aria-label="Svelte" />
        {" "}
        <input className="btn" type="checkbox" name="frameworks" aria-label="Vue" />
        {" "}
        <input className="btn" type="checkbox" name="frameworks" aria-label="React" />
        {" "}
        <input className="btn btn-square" type="reset" value="×" />
      </form>
    </div>
  )
}
