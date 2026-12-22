export interface FormClawhack1FuzzyLionfish82Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormClawhack1FuzzyLionfish82({ text = "Submit", className }: FormClawhack1FuzzyLionfish82Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-clawhack1-fuzzy-lionfish-82 " + className : "puzel-uiverse-form-clawhack1-fuzzy-lionfish-82"}
      style={{ display: "contents" }}
    >
      <div className="contact-form">
        <span className="heading">Contact Us</span>
        <form onSubmit={(e) => e.preventDefault()}>
          <label htmlFor="name">Name:</label>
          {" "}
          <input type="text" required />
          {" "}
          <label htmlFor="email">Email:</label>
          {" "}
          <input type="email" id="email" name="email" required />
          {" "}
          <label htmlFor="message">Message:</label>
          {" "}
          <textarea id="message" name="message" required />
          {" "}
          <button type="submit">{text}</button>
        </form>
      </div>
    </div>
  )
}
