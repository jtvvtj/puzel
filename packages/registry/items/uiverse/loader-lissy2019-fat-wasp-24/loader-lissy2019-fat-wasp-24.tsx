import type { CSSProperties } from "react"

export interface LoaderLissy2019FatWasp24Props {
  /** Clase CSS */
  className?: string
}

export function LoaderLissy2019FatWasp24({ className }: LoaderLissy2019FatWasp24Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-lissy2019-fat-wasp-24 " + className : "puzel-uiverse-loader-lissy2019-fat-wasp-24"}
      style={{ display: "contents" }}
    >
      <div className="loader">
        <svg height="0" width="0" viewBox="0 0 100 100" className="absolute">
          <defs className="s-xJBuHA073rTt" xmlns="http://www.w3.org/2000/svg">
            <linearGradient
              className="s-xJBuHA073rTt"
              gradientUnits="userSpaceOnUse"
              y2="2"
              x2="0"
              y1="62"
              x1="0"
              id="b"
            >
              <stop className="s-xJBuHA073rTt" stopColor="#0369a1" />
              <stop className="s-xJBuHA073rTt" stopColor="#67e8f9" offset="1.5" />
            </linearGradient>
            <linearGradient
              className="s-xJBuHA073rTt"
              gradientUnits="userSpaceOnUse"
              y2="0"
              x2="0"
              y1="64"
              x1="0"
              id="c"
            >
              <stop className="s-xJBuHA073rTt" stopColor="#0369a1" />
              <stop className="s-xJBuHA073rTt" stopColor="#22d3ee" offset="1" />
              <animateTransform
                repeatCount="indefinite"
                keySplines=".42,0,.58,1;.42,0,.58,1;.42,0,.58,1;.42,0,.58,1;.42,0,.58,1;.42,0,.58,1;.42,0,.58,1;.42,0,.58,1"
                keyTimes="0; 0.125; 0.25; 0.375; 0.5; 0.625; 0.75; 0.875; 1"
                dur="8s"
                values="0 32 32;-270 32 32;-270 32 32;-540 32 32;-540 32 32;-810 32 32;-810 32 32;-1080 32 32;-1080 32 32"
                type="rotate"
                attributeName="gradientTransform"
              />
            </linearGradient>
            <linearGradient
              className="s-xJBuHA073rTt"
              gradientUnits="userSpaceOnUse"
              y2="2"
              x2="0"
              y1="62"
              x1="0"
              id="d"
            >
              <stop className="s-xJBuHA073rTt" stopColor="#38bdf8" />
              <stop className="s-xJBuHA073rTt" stopColor="#075985" offset="1.5" />
            </linearGradient>
          </defs>
        </svg>
        {" "}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 100 100"
          width="100"
          height="100"
          className="inline-block"
        >
          <path
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeWidth="8"
            stroke="url(#b)"
            d={"M 20,20 L 80,20 \n      L 80,27 L 27,27 L 27,50\n      L 70,50 L 70,57 \n      L 25,57 L 25,80 \n      L 80,80 L 80,87 L 20,87 Z"}
            className="dash"
            id="E"
            pathLength="360"
          />
        </svg>
        {" "}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          style={{ "--rotation-duration": "0ms", "--rotation-direction": "normal" } as CSSProperties}
          viewBox="0 0 100 100"
          width="100"
          height="100"
          className="inline-block"
        >
          <path
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeWidth="12"
            stroke="url(#d)"
            d="M 20,20 L 50,80 L 80,20"
            className="dash"
            id="v"
            pathLength="360"
          />
        </svg>
        {" "}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 100 100"
          width="100"
          height="100"
          className="inline-block"
        >
          <path
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeWidth="11"
            stroke="url(#c)"
            d={"M 50,15  \n      A 35,35 0 0 1 85,50  \n      A 35,35 0 0 1 50,85  \n      A 35,35 0 0 1 15,50  \n      A 35,35 0 0 1 50,15 Z"}
            className="spin"
            id="o"
            pathLength="360"
          />
        </svg>
      </div>
    </div>
  )
}
