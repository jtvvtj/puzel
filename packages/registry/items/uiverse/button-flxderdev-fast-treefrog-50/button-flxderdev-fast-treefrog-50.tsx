export interface ButtonFlxderdevFastTreefrog50Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonFlxderdevFastTreefrog50({ text = "HOVER ME", className }: ButtonFlxderdevFastTreefrog50Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-flxderdev-fast-treefrog-50 " + className : "puzel-uiverse-button-flxderdev-fast-treefrog-50"}
      style={{ display: "contents" }}
    >
      <button className="button">{text}</button>
    </div>
  )
}
