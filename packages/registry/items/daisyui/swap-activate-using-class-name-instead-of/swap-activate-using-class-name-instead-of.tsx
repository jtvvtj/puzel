export interface SwapActivateUsingClassNameInsteadOfProps {
  /** Clase CSS */
  className?: string
}

export function SwapActivateUsingClassNameInsteadOf({ className }: SwapActivateUsingClassNameInsteadOfProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <label className="swap text-6xl">
        <div className="swap-on">🥵</div>
        <div className="swap-off">🥶</div>
      </label>
      <label className="swap swap-active text-6xl">
        <div className="swap-on">🥳</div>
        <div className="swap-off">😭</div>
      </label>
    </div>
  )
}
