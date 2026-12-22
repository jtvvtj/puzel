export interface CheckboxBoryanakrastevaCalmLionfish10Props {
  /** Clase CSS */
  className?: string
}

export function CheckboxBoryanakrastevaCalmLionfish10({ className }: CheckboxBoryanakrastevaCalmLionfish10Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-boryanakrasteva-calm-lionfish-10 " + className : "puzel-uiverse-checkbox-boryanakrasteva-calm-lionfish-10"}
      style={{ display: "contents" }}
    >
      <label className="checkbox-btn">
        <label htmlFor="checkbox" />
        {" "}
        <input id="checkbox" type="checkbox" />
        {" "}
        <span className="checkmark" />
      </label>
    </div>
  )
}
