export interface MenuPagedMenuWithNestedSubmenusProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function MenuPagedMenuWithNestedSubmenus({ text = "All products", className }: MenuPagedMenuWithNestedSubmenusProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <ul className="menu menu-paged menu-vertical bg-base-200 rounded-box w-56 lg:w-auto">
        <li><a>Home</a></li>
        <li><a>About</a></li>
        <li>
          <details>
            <summary>Products</summary>
            <ul><li><a>{text}</a></li><li><a>Electronics</a></li><li><a>Clothing</a></li></ul>
          </details>
        </li>
      </ul>
    </div>
  )
}
