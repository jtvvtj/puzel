export interface FilterWithoutHtmlFormProps {
  /** Clase CSS */
  className?: string
}

export function FilterWithoutHtmlForm({ className }: FilterWithoutHtmlFormProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="filter">
        <input className="btn filter-reset" type="radio" name="metaframeworks" aria-label="All" />
        {" "}
        <input className="btn" type="radio" name="metaframeworks" aria-label="Sveltekit" />
        {" "}
        <input className="btn" type="radio" name="metaframeworks" aria-label="Nuxt" />
        {" "}
        <input className="btn" type="radio" name="metaframeworks" aria-label="Next.js" />
      </div>
    </div>
  )
}
