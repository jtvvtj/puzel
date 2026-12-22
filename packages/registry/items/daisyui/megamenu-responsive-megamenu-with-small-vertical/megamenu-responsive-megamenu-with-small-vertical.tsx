export interface MegamenuResponsiveMegamenuWithSmallVerticalProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function MegamenuResponsiveMegamenuWithSmallVertical({ buttonText = "Menu", className }: MegamenuResponsiveMegamenuWithSmallVerticalProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      {/* popovertarget must match the ID of the corresponding popover, and each ID must be unique */}
      <button className="btn sm:hidden" popoverTarget="my-megamenu-1">{buttonText}</button>
      <div
        className="megamenu max-sm:megamenu-vertical p-2 border border-base-300"
        id="my-megamenu-1"
        popover=""
      >
        <span className="megamenu-active" />
        {" "}
        <button popoverTarget="a1">Services</button>
        <div id="a1" popover="">
          <ul className="menu">
            <li><a>Enterprise</a></li>
            <li><a>CRM software</a></li>
            <li><a>Security</a></li>
            <li><a>Consulting</a></li>
          </ul>
        </div>
        <button popoverTarget="a2">AI</button>
        <div id="a2" popover="">
          <ul className="menu">
            <li><a>AI infrastructure</a></li>
            <li><a>Image generation</a></li>
            <li><a>MCP servers</a></li>
          </ul>
        </div>
        <button popoverTarget="a3">Cloud Solutions</button>
        <div id="a3" popover="">
          <ul className="menu">
            <li><a>Cloud computing</a></li>
            <li><a>Storage solutions</a></li>
            <li><a>Database services</a></li>
            <li><a>CDN performance</a></li>
          </ul>
        </div>
      </div>
    </div>
  )
}
