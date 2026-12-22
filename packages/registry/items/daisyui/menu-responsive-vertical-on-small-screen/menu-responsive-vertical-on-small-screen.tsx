export interface MenuResponsiveVerticalOnSmallScreenProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function MenuResponsiveVerticalOnSmallScreen({ text = "Item 1", className }: MenuResponsiveVerticalOnSmallScreenProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <ul className="menu menu-vertical lg:menu-horizontal bg-base-200 rounded-box">
        <li><a>{text}</a></li>
        <li><a>Item 2</a></li>
        <li><a>Item 3</a></li>
      </ul>
    </div>
  )
}
