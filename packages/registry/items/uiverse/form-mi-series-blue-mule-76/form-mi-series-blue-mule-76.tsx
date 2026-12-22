export interface FormMiSeriesBlueMule76Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormMiSeriesBlueMule76({ text = "Checkout", className }: FormMiSeriesBlueMule76Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-mi-series-blue-mule-76 " + className : "puzel-uiverse-form-mi-series-blue-mule-76"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <div className="card cart">
          <label className="title">CHECKOUT</label>
          <div className="steps">
            <div className="step">
              <div>
                <span>SHIPPING</span>
                <p>221B Baker Street, W1U 8ED</p>
                <p>London, United Kingdom</p>
              </div>
              <hr />
              <div><span>PAYMENT METHOD</span><p>Visa</p><p>**** **** **** 4243</p></div>
              <hr />
              <div className="promo">
                <span>HAVE A PROMO CODE?</span>
                <form onSubmit={(e) => e.preventDefault()} className="form">
                  <input className="input_field" placeholder="Enter a Promo Code" type="text" />
                  {" "}
                  <button>Apply</button>
                </form>
              </div>
              <hr />
              <div className="payments">
                <span>PAYMENT</span>
                <div className="details">
                  <span>Subtotal:</span>
                  {" "}
                  <span>$240.00</span>
                  {" "}
                  <span>Shipping:</span>
                  {" "}
                  <span>$10.00</span>
                  {" "}
                  <span>Tax:</span>
                  {" "}
                  <span>$30.40</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="card checkout">
          <div className="footer">
            <label className="price">$280.40</label>
            {" "}
            <button className="checkout-btn">{text}</button>
          </div>
        </div>
      </div>
    </div>
  )
}
