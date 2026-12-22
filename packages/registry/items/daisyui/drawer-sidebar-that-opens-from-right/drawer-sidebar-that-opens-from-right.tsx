export interface DrawerSidebarThatOpensFromRightProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function DrawerSidebarThatOpensFromRight({ text = "Sidebar Item 1", className }: DrawerSidebarThatOpensFromRightProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="drawer drawer-end">
        <input id="my-drawer-5" type="checkbox" className="drawer-toggle" />
        <div className="drawer-content">
          {/* Page content here */}
          {" "}
          <label htmlFor="my-drawer-5" className="drawer-button btn btn-primary">Open drawer</label>
        </div>
        <div className="drawer-side">
          <label htmlFor="my-drawer-5" aria-label="close sidebar" className="drawer-overlay" />
          <ul className="menu bg-base-200 min-h-full w-80 p-4">
            {/* Sidebar content here */}
            <li><a>{text}</a></li>
            <li><a>Sidebar Item 2</a></li>
          </ul>
        </div>
      </div>
    </div>
  )
}
