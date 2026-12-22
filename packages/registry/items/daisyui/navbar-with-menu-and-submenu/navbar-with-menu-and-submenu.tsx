export interface NavbarWithMenuAndSubmenuProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NavbarWithMenuAndSubmenu({ text = "daisyUI", className }: NavbarWithMenuAndSubmenuProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="navbar bg-base-100 shadow-sm">
        <div className="flex-1"><a className="btn btn-ghost text-xl">{text}</a></div>
        <div className="flex-none">
          <ul className="menu menu-horizontal px-1">
            <li><a>Link</a></li>
            <li>
              <details>
                <summary>Parent</summary>
                <ul className="bg-base-100 rounded-t-none p-2">
                  <li><a>Link 1</a></li>
                  <li><a>Link 2</a></li>
                </ul>
              </details>
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}
