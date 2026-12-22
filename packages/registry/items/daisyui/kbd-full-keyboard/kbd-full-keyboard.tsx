export interface KbdFullKeyboardProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function KbdFullKeyboard({ text = "q", className }: KbdFullKeyboardProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="my-1 flex w-full justify-center gap-1">
        <kbd className="kbd">{text}</kbd>
        {" "}
        <kbd className="kbd">w</kbd>
        {" "}
        <kbd className="kbd">e</kbd>
        {" "}
        <kbd className="kbd">r</kbd>
        {" "}
        <kbd className="kbd">t</kbd>
        {" "}
        <kbd className="kbd">y</kbd>
        {" "}
        <kbd className="kbd">u</kbd>
        {" "}
        <kbd className="kbd">i</kbd>
        {" "}
        <kbd className="kbd">o</kbd>
        {" "}
        <kbd className="kbd">p</kbd>
      </div>
      <div className="my-1 flex w-full justify-center gap-1">
        <kbd className="kbd">a</kbd>
        {" "}
        <kbd className="kbd">s</kbd>
        {" "}
        <kbd className="kbd">d</kbd>
        {" "}
        <kbd className="kbd">f</kbd>
        {" "}
        <kbd className="kbd">g</kbd>
        {" "}
        <kbd className="kbd">h</kbd>
        {" "}
        <kbd className="kbd">j</kbd>
        {" "}
        <kbd className="kbd">k</kbd>
        {" "}
        <kbd className="kbd">l</kbd>
      </div>
      <div className="my-1 flex w-full justify-center gap-1">
        <kbd className="kbd">z</kbd>
        {" "}
        <kbd className="kbd">x</kbd>
        {" "}
        <kbd className="kbd">c</kbd>
        {" "}
        <kbd className="kbd">v</kbd>
        {" "}
        <kbd className="kbd">b</kbd>
        {" "}
        <kbd className="kbd">n</kbd>
        {" "}
        <kbd className="kbd">m</kbd>
        {" "}
        <kbd className="kbd">/</kbd>
      </div>
    </div>
  )
}
