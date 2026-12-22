export interface ButtonSubaashbalaNewSnail95Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonSubaashbalaNewSnail95({ text = "Hover", className }: ButtonSubaashbalaNewSnail95Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-subaashbala-new-snail-95 " + className : "puzel-uiverse-button-subaashbala-new-snail-95"}
      style={{ display: "contents" }}
    >
      <button className="button"><div>{text}</div></button>
    </div>
  )
}
