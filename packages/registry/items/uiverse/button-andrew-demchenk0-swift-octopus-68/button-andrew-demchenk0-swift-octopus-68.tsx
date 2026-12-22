export interface ButtonAndrewDemchenk0SwiftOctopus68Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonAndrewDemchenk0SwiftOctopus68({ text = "Archive", className }: ButtonAndrewDemchenk0SwiftOctopus68Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-andrew-demchenk0-swift-octopus-68 " + className : "puzel-uiverse-button-andrew-demchenk0-swift-octopus-68"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <svg className="svg-icon" width="24" viewBox="0 0 24 24" height="24" fill="none">
          <g
            strokeWidth="2"
            strokeLinecap="round"
            stroke="#056dfa"
            fillRule="evenodd"
            clipRule="evenodd"
          >
            <path d="m3 7h17c.5523 0 1 .44772 1 1v11c0 .5523-.4477 1-1 1h-16c-.55228 0-1-.4477-1-1z" />
            <path d="m3 4.5c0-.27614.22386-.5.5-.5h6.29289c.13261 0 .25981.05268.35351.14645l2.8536 2.85355h-10z" />
          </g>
        </svg>
        {" "}
        <span className="lable">{text}</span>
      </button>
    </div>
  )
}
