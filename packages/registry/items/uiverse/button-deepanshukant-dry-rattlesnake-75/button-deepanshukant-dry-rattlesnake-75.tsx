export interface ButtonDeepanshukantDryRattlesnake75Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonDeepanshukantDryRattlesnake75({ text = "Button", className }: ButtonDeepanshukantDryRattlesnake75Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-deepanshukant-dry-rattlesnake-75 " + className : "puzel-uiverse-button-deepanshukant-dry-rattlesnake-75"}
      style={{ display: "contents" }}
    >
      <button className="btn">{text}</button>
    </div>
  )
}
