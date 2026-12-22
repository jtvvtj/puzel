export interface FormZaninaYassineBadCat10Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormZaninaYassineBadCat10({ text = "Upgrade to PRO", className }: FormZaninaYassineBadCat10Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-zanina-yassine-bad-cat-10 " + className : "puzel-uiverse-form-zanina-yassine-bad-cat-10"}
      style={{ display: "contents" }}
    >
      <div className="modal">
        <form onSubmit={(e) => e.preventDefault()} className="form">
          <div className="banner" />
          <label className="title">Get New customers faster</label>
          <p className="description">
            Grow your customer base with our tools, you can reach a much bigger and better fan community. Go PRO now!
          </p>
          <div className="tab-container">
            <button className="tab tab--1">Monthly</button>
            {" "}
            <button className="tab tab--2">Annual</button>
            <div className="indicator" />
          </div>
          <div className="benefits">
            <span>What we offer</span>
            <ul>
              <li>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 16 16"
                  height="16"
                  width="16"
                >
                  <rect fill="black" rx="8" height="16" width="16" />
                  <path
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    strokeWidth="1.5"
                    stroke="white"
                    d="M5 8.5L7.5 10.5L11 6"
                  />
                </svg>
                {" "}
                <span>Grow your customer with our social network tools</span>
              </li>
              <li>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 16 16"
                  height="16"
                  width="16"
                >
                  <rect fill="black" rx="8" height="16" width="16" />
                  <path
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    strokeWidth="1.5"
                    stroke="white"
                    d="M5 8.5L7.5 10.5L11 6"
                  />
                </svg>
                {" "}
                <span>Use E-mail automations to promote your products.</span>
              </li>
            </ul>
          </div>
          <div className="modal--footer">
            <label className="price"><sup>$</sup>9<sub>/mo</sub></label>
            {" "}
            <button className="upgrade-btn">{text}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
