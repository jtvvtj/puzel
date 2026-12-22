export interface CheckboxSujeet12WarmDragonfly92Props {
  /** Clase CSS */
  className?: string
}

export function CheckboxSujeet12WarmDragonfly92({ className }: CheckboxSujeet12WarmDragonfly92Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-sujeet-12-warm-dragonfly-92 " + className : "puzel-uiverse-checkbox-sujeet-12-warm-dragonfly-92"}
      style={{ display: "contents" }}
    >
      <label className="container">
        <input type="checkbox" defaultChecked />
        <div className="checkmark" />
      </label>
    </div>
  )
}
