export interface MockupPhoneWithColorAndWallpaperProps {
  /** Clase CSS */
  className?: string
}

export function MockupPhoneWithColorAndWallpaper({ className }: MockupPhoneWithColorAndWallpaperProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="mockup-phone border-[#ff8938]">
        <div className="mockup-phone-camera" />
        <div className="mockup-phone-display">
          <img alt="wallpaper" src="https://img.daisyui.com/images/stock/453966.webp" />
        </div>
      </div>
    </div>
  )
}
