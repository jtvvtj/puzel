import type { CSSProperties } from "react"

export interface SwitchTypeDeltaSmartFox47Props {
  /** Clase CSS */
  className?: string
}

export function SwitchTypeDeltaSmartFox47({ className }: SwitchTypeDeltaSmartFox47Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-type-delta-smart-fox-47 " + className : "puzel-uiverse-switch-type-delta-smart-fox-47"}
      style={{ display: "contents" }}
    >
      <label
        className="reduceMotionToggle st-reduceMotionToggleBtn"
        htmlFor="reduceMotionToggle"
        {...{ type: "checkbox" }}
      >
        <input className="reduceMotionToggleInput" id="reduceMotionToggle" type="checkbox" />
        {" "}
        <svg
          strokeWidth="0"
          stroke="currentColor"
          fill="currentColor"
          viewBox="0 0 18 18"
          height="18"
          width="18"
        >
          <mask id="lineMask">
            <rect fill="white" height="18" width="18" />
            <rect
              fill="black"
              style={{ rotate: "30deg" }}
              height="16"
              width="4.1"
              y="-5"
              x="9.807"
              className="line"
            />
          </mask>
          <rect style={{ rotate: "30deg" }} height="13" width="1.3" y="-3.3" x="11.3" className="line" />
          <g mask="url(#lineMask)">
            <circle
              style={{ "--_toCenterXOffset": "5.76px", "--_appearOffset": "-.1s" } as CSSProperties}
              fill="none"
              strokeWidth=".1"
              r="2.95"
              cy="9"
              cx="3.24"
              className="ballTrace"
            />
            <circle
              style={{ "--_toCenterXOffset": "3px", "--_appearOffset": ".02s" } as CSSProperties}
              fill="none"
              strokeWidth=".2"
              r="2.9"
              cy="9"
              cx="6"
              className="ballTrace"
            />
            <circle
              style={{ "--_toCenterXOffset": "0px", "--_appearOffset": ".07s" } as CSSProperties}
              fill="none"
              strokeWidth=".3"
              r="2.8"
              cy="9"
              cx="9"
              className="ballTrace"
            />
            <circle
              style={{ "--_toCenterXOffset": "-2.75px", "--_appearOffset": ".13s" } as CSSProperties}
              fill="none"
              strokeWidth=".4"
              r="2.75"
              cy="9"
              cx="11.75"
              className="ballTrace"
            />
            <circle
              style={{ "--_toCenterXOffset": "-5.7px" } as CSSProperties}
              r="3"
              cy="9"
              cx="14.7"
              className="ball"
            />
          </g>
        </svg>
      </label>
    </div>
  )
}
