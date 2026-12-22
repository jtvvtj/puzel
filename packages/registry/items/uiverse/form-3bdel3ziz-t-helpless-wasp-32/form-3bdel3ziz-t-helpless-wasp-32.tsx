export interface Form3bdel3zizTHelplessWasp32Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Form3bdel3zizTHelplessWasp32({ text = "Card holder full name", className }: Form3bdel3zizTHelplessWasp32Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-3bdel3ziz-t-helpless-wasp-32 " + className : "puzel-uiverse-form-3bdel3ziz-t-helpless-wasp-32"}
      style={{ display: "contents" }}
    >
      <section className="add-card page">
        <form onSubmit={(e) => e.preventDefault()} className="form">
          <label htmlFor="name" className="label">
            <span className="title">{text}</span>
            {" "}
            <input
              className="input-field"
              type="text"
              name="input-name"
              title="Input title"
              placeholder="Enter your full name"
            />
          </label>
          {" "}
          <label htmlFor="serialCardNumber" className="label">
            <span className="title">Card Number</span>
            {" "}
            <input
              id="serialCardNumber"
              className="input-field"
              type="number"
              name="input-name"
              title="Input title"
              placeholder="0000 0000 0000 0000"
            />
          </label>
          <div className="split">
            <label htmlFor="ExDate" className="label">
              <span className="title">Expiry Date</span>
              {" "}
              <input
                id="ExDate"
                className="input-field"
                type="text"
                name="input-name"
                title="Expiry Date"
                placeholder="01/23"
              />
            </label>
            {" "}
            <label htmlFor="cvv" className="label">
              <span className="title">CVV</span>
              {" "}
              <input
                id="cvv"
                className="input-field"
                type="number"
                name="cvv"
                title="CVV"
                placeholder="CVV"
              />
            </label>
          </div>
          <input className="checkout-btn" type="button" value="Checkout" />
        </form>
      </section>
    </div>
  )
}
