export interface MenuBasicoProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function MenuBasico({ text = "Item 1", className }: MenuBasicoProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <ul className="menu bg-base-200 rounded-box w-56">
        <li><a>{text}</a></li>
        <li><a>Item 2</a></li>
        <li><a>Item 3</a></li>
      </ul>
    </div>
  )
}
