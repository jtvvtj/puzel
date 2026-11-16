export interface Footer3Props {
  /** Título */
  title?: string
  /** Clase CSS */
  className?: string
}

export function Footer3({ title = "Getting started", className }: Footer3Props) {
  return (
    <footer className={className ? "p-6 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "p-6 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}>
      <div className="container grid grid-cols-2 mx-auto gap-x-3 gap-y-8 sm:grid-cols-3 md:grid-cols-4">
        <div className="flex flex-col space-y-4">
          <h2 className="font-medium">{title}</h2>
          <div className="flex flex-col space-y-2 text-sm text-gray-600 dark:text-gray-400">
            <a rel="noopener noreferrer" href="#" className="">Installation</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Release Notes</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Upgrade Guide</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Using with Preprocessors</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Optimizing for Production</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Browser Support</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">IntelliSense</a>
          </div>
        </div>
        <div className="flex flex-col space-y-4">
          <h2 className="font-medium">Core Concepts</h2>
          <div className="flex flex-col space-y-2 text-sm text-gray-600 dark:text-gray-400">
            <a rel="noopener noreferrer" href="#" className="">Utility-First</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Responsive Design</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Hover, Focus, & Other States</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Dark Mode</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Adding Base Styles</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Extracting Components</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Adding New Utilities</a>
          </div>
        </div>
        <div className="flex flex-col space-y-4">
          <h2 className="font-medium">Customization</h2>
          <div className="flex flex-col space-y-2 text-sm text-gray-600 dark:text-gray-400">
            <a rel="noopener noreferrer" href="#" className="">Configuration</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Theme Configuration</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Breakpoints</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Customizing Colors</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Customizing Spacing</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Configuring Variants</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Plugins</a>
          </div>
        </div>
        <div className="flex flex-col space-y-4">
          <h2 className="font-medium">Community</h2>
          <div className="flex flex-col space-y-2 text-sm text-gray-600 dark:text-gray-400">
            <a rel="noopener noreferrer" href="#" className="">GitHub</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Discord</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">Twitter</a>
            {" "}
            <a rel="noopener noreferrer" href="#" className="">YouTube</a>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-center px-6 pt-12 text-sm">
        <span className="text-gray-600 dark:text-gray-400">© Copyright 1986. All Rights Reserved.</span>
      </div>
    </footer>
  )
}
