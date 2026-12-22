export interface CardAdmin12121PurpleParrot82Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardAdmin12121PurpleParrot82({ text = "Education", className }: CardAdmin12121PurpleParrot82Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-admin12121-purple-parrot-82 " + className : "puzel-uiverse-card-admin12121-purple-parrot-82"}
      style={{ display: "contents" }}
    >
      <div className="body">
        <a className="card education" href="#">
          <div className="overlay" />
          <div className="circle">
            <svg
              xmlnsXlink="http://www.w3.org/1999/xlink"
              xmlns="http://www.w3.org/2000/svg"
              version="1.1"
              viewBox="29 14 71 76"
              height="76px"
              width="71px"
            >
              <desc>Created with Sketch.</desc>
              <defs />
              <g
                transform="translate(30.000000, 14.000000)"
                fillRule="evenodd"
                fill="none"
                strokeWidth="1"
                stroke="none"
                id="Group"
              >
                <g fill="#D98A19" id="Group-8">
                  <g id="Group-7">
                    <g id="Group-6">
                      <path
                        id="Fill-1"
                        d="M0,0 L0,75.9204805 L69.1511499,75.9204805 L0,0 Z M14.0563973,32.2825679 L42.9457663,63.9991501 L14.2315268,63.9991501 L14.0563973,32.2825679 Z"
                      />
                    </g>
                  </g>
                </g>
                <g
                  strokeLinecap="square"
                  stroke="#FFFFFF"
                  transform="translate(0.000000, 14.114286)"
                  id="Group-20"
                >
                  <path id="Line" d="M0.419998734,54.9642857 L4.70316223,54.9642857" />
                  <path id="Line" d="M0.419998734,50.4404762 L4.70316223,50.4404762" />
                  <path id="Line" d="M0.419998734,45.9166667 L4.70316223,45.9166667" />
                  <path id="Line" d="M0.419998734,41.3928571 L2.93999114,41.3928571" />
                  <path id="Line" d="M0.419998734,36.8690476 L4.70316223,36.8690476" />
                  <path id="Line" d="M0.419998734,32.3452381 L4.70316223,32.3452381" />
                  <path id="Line" d="M0.419998734,27.8214286 L4.70316223,27.8214286" />
                  <path id="Line" d="M0.419998734,23.297619 L2.93999114,23.297619" />
                  <path id="Line" d="M0.419998734,18.7738095 L4.70316223,18.7738095" />
                  <path id="Line" d="M0.419998734,14.25 L4.70316223,14.25" />
                  <path id="Line" d="M0.419998734,9.72619048 L4.70316223,9.72619048" />
                  <path id="Line" d="M0.419998734,5.20238095 L2.93999114,5.20238095" />
                  <path id="Line" d="M0.419998734,0.678571429 L4.70316223,0.678571429" />
                </g>
              </g>
            </svg>
          </div>
          <p>{text}</p>
        </a>
      </div>
    </div>
  )
}
