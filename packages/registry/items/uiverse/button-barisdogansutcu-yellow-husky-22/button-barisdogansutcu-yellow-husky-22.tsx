export interface ButtonBarisdogansutcuYellowHusky22Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonBarisdogansutcuYellowHusky22({ text = "Buy a ticket", className }: ButtonBarisdogansutcuYellowHusky22Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-barisdogansutcu-yellow-husky-22 " + className : "puzel-uiverse-button-barisdogansutcu-yellow-husky-22"}
      style={{ display: "contents" }}
    >
      <div className="plane-button">
        <input type="checkbox" name="checkbox" id="checkbox" />
        {" "}
        <button>
          <div className="plane">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
              <path fill="none" d="M0 0h24v24H0V0z" />
              <path
                style={{ fill: "#091607", strokeWidth: "1px", stroke: "hsl(0deg 0% 100%)" }}
                d="M21 14.58c0-.36-.19-.69-.49-.89L13 9V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-7.51 4.69c-.3.19-.49.53-.49.89 0 .7.68 1.21 1.36 1L10 13.5V19l-1.8 1.35c-.13.09-.2.24-.2.4v.59c0 .33.32.57.64.48L11.5 21l2.86.82c.32.09.64-.15.64-.48v-.59c0-.16-.07-.31-.2-.4L13 19v-5.5l6.64 2.08c.68.21 1.36-.3 1.36-1z"
              />
            </svg>
          </div>
          <span className="loading"><i /> <i /> <i /></span>
          {" "}
          <span className="title">{text}</span>
          {" "}
          <span className="approved">Approved</span>
        </button>
      </div>
    </div>
  )
}
