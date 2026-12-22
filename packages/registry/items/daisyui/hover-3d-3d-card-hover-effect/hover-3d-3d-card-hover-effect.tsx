export interface Hover3d3dCardHoverEffectProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Hover3d3dCardHoverEffect({ text = "0210 8820 1150 0222", className }: Hover3d3dCardHoverEffectProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <a href="#" className="hover-3d my-12 mx-2 cursor-pointer">
        {/* content */}
        <div className="card w-96 bg-black text-white bg-[radial-gradient(circle_at_bottom_left,#ffffff04_35%,transparent_36%),radial-gradient(circle_at_top_right,#ffffff04_35%,transparent_36%)] bg-size-[4.95em_4.95em]">
          <div className="card-body">
            <div className="flex justify-between mb-10">
              <div className="font-bold">BANK OF LATVERIA</div>
              <div className="text-5xl opacity-10">❁</div>
            </div>
            <div className="text-lg mb-4 opacity-40">{text}</div>
            <div className="flex justify-between">
              <div><div className="text-xs opacity-20">CARD HOLDER</div><div>VICTOR VON D.</div></div>
              <div><div className="text-xs opacity-20">EXPIRES</div><div>29/08</div></div>
            </div>
          </div>
        </div>
        {/* 8 empty divs needed for the 3D effect */}
        <div />
        <div />
        <div />
        <div />
        <div />
        <div />
        <div />
        <div />
      </a>
    </div>
  )
}
