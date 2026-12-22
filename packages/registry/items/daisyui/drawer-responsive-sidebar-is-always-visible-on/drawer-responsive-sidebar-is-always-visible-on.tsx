export interface DrawerResponsiveSidebarIsAlwaysVisibleOnProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function DrawerResponsiveSidebarIsAlwaysVisibleOn({ text = "Sidebar Item 1", className }: DrawerResponsiveSidebarIsAlwaysVisibleOnProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="drawer lg:drawer-open">
        <input id="my-drawer-3" type="checkbox" className="drawer-toggle" />
        <div className="drawer-content flex flex-col items-center justify-center">
          {/* Page content here */}
          {" "}
          <label htmlFor="my-drawer-3" className="btn drawer-button lg:hidden">Open drawer</label>
        </div>
        <div className="drawer-side">
          <label htmlFor="my-drawer-3" aria-label="close sidebar" className="drawer-overlay" />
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
