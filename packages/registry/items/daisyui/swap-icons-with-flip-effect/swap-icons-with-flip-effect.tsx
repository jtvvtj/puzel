export interface SwapIconsWithFlipEffectProps {
  /** Clase CSS */
  className?: string
}

export function SwapIconsWithFlipEffect({ className }: SwapIconsWithFlipEffectProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <label className="swap swap-flip text-9xl">
        {/* this hidden checkbox controls the state */}
        {" "}
        <input type="checkbox" />
        <div className="swap-on">😈</div>
        <div className="swap-off">😇</div>
      </label>
    </div>
  )
}
