export interface FormVinodjangid07OrdinaryStingray51Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormVinodjangid07OrdinaryStingray51({ text = "Resend Code", className }: FormVinodjangid07OrdinaryStingray51Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-vinodjangid07-ordinary-stingray-51 " + className : "puzel-uiverse-form-vinodjangid07-ordinary-stingray-51"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="otp-Form">
        <span className="mainHeading">Enter OTP</span>
        <p className="otpSubheading">We have sent a verification code to your mobile number</p>
        <div className="inputContainer">
          <input required maxLength={1} type="text" className="otp-input" id="otp-input1" />
          {" "}
          <input required maxLength={1} type="text" className="otp-input" id="otp-input2" />
          {" "}
          <input required maxLength={1} type="text" className="otp-input" id="otp-input3" />
          {" "}
          <input required maxLength={1} type="text" className="otp-input" id="otp-input4" />
        </div>
        <button className="verifyButton" type="submit">Verify</button>
        {" "}
        <button className="exitBtn">×</button>
        <p className="resendNote">
          Didn't receive the code?{" "}
          <button className="resendBtn">{text}</button>
        </p>
      </form>
    </div>
  )
}
