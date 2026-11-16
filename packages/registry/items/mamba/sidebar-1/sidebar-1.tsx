export interface Sidebar1Props {
  /** Título */
  title?: string
  /** Clase CSS */
  className?: string
}

export function Sidebar1({ title = "Getting Started", className }: Sidebar1Props) {
  return (
    <aside className={className ? "w-full p-6 sm:w-60 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 " + className : "w-full p-6 sm:w-60 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100"}>
      <nav className="space-y-8 text-sm">
        <div className="space-y-2">
          <h2 className="text-sm font-semibold tracking-widest uppercase text-gray-600 dark:text-gray-400">
            {title}
          </h2>
          <div className="flex flex-col space-y-1">
            <a rel="noopener noreferrer" href="#" className="">Installation</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Plugins</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Migrations</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Appearance</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Mamba UI</a>
          </div>
        </div>
        <div className="space-y-2">
          <h2 className="text-sm font-semibold tracking-widest uppercase text-gray-600 dark:text-gray-400">
            Dashboard
          </h2>
          <div className="flex flex-col space-y-1">
            <a rel="noopener noreferrer" href="#" className="">Header</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Drawer</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Page Title</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Menus</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Sidebar</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Footer</a>
          </div>
        </div>
        <div className="space-y-2">
          <h2 className="text-sm font-semibold tracking-widest uppercase text-gray-600 dark:text-gray-400">
            Pages
          </h2>
          <div className="flex flex-col space-y-1">
            <a rel="noopener noreferrer" href="#" className="">Homepage</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Users</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Tools</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Settings</a>
          </div>
        </div>
        <div className="space-y-2">
          <h2 className="text-sm font-semibold tracking-widest uppercase text-gray-600 dark:text-gray-400">
            Misc
          </h2>
          <div className="flex flex-col space-y-1">
            <a rel="noopener noreferrer" href="#" className="">Tutorials</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Changelog</a>
          </div>
        </div>
      </nav>
    </aside>
  )
}
