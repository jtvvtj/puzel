export interface NotificationSameer2244WhiteEagle79Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NotificationSameer2244WhiteEagle79({ text = "Congratulations!", className }: NotificationSameer2244WhiteEagle79Props) {
  return (
    <div
      className={className ? "puzel-uiverse-notification-sameer2244-white-eagle-79 " + className : "puzel-uiverse-notification-sameer2244-white-eagle-79"}
      style={{ display: "contents" }}
    >
      <div className="notification">
        <div className="shinner"><div className="mover" /><div className="mover2" /></div>
        <svg
          version="1.1"
          xmlSpace="preserve"
          xmlns="http://www.w3.org/2000/svg"
          height="121.46"
          width="122.88"
          className="wing"
        >
          <g>
            <g id="svg_1">
              <path
                className="st0"
                d="m12.35,121.46c-8.01,-9.72 -11.92,-19.29 -12.31,-28.71c-0.82,-19.74 10.88,-34.47 28.26,-45.08c18.28,-11.16 37.08,-13.93 55.36,-22.25c9.13,-4.15 20.02,-10.95 38.14,-25.42c5.92,15.69 -12.92,40.9 -43.52,54.23c9.48,0.37 19.69,-2.54 30.85,-9.74c-0.76,19.94 -16.46,32.21 -51.3,36.95c7.33,2.45 16.09,2.58 27.27,-0.58c-10.77,35.95 -55.2,10.2 -72.75,40.6l0,0z"
                fillRule="evenodd"
                clipRule="evenodd"
                id="svg_2"
                fill="#fff"
              />
            </g>
          </g>
        </svg>
        {" "}
        <svg
          version="1.1"
          xmlSpace="preserve"
          xmlns="http://www.w3.org/2000/svg"
          height="121.46"
          width="122.88"
          className="wing1"
        >
          <g>
            <g id="svg_1">
              <path
                className="st0"
                d="m12.35,121.46c-8.01,-9.72 -11.92,-19.29 -12.31,-28.71c-0.82,-19.74 10.88,-34.47 28.26,-45.08c18.28,-11.16 37.08,-13.93 55.36,-22.25c9.13,-4.15 20.02,-10.95 38.14,-25.42c5.92,15.69 -12.92,40.9 -43.52,54.23c9.48,0.37 19.69,-2.54 30.85,-9.74c-0.76,19.94 -16.46,32.21 -51.3,36.95c7.33,2.45 16.09,2.58 27.27,-0.58c-10.77,35.95 -55.2,10.2 -72.75,40.6l0,0z"
                fillRule="evenodd"
                clipRule="evenodd"
                id="svg_2"
                fill="#fff"
              />
            </g>
          </g>
        </svg>
        <div />
        <p className="levelup">LEVEL UP!</p>
        <p className="congrats">{text}</p>
        <div className="bg" />
      </div>
    </div>
  )
}
