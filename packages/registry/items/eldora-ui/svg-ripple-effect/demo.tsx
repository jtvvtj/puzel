import SvgRippleEffect from "./svg-ripple-effect"

export function SvgRippleEffectDemo() {
  return (
    <div className="bg-background relative mx-auto h-[300px] w-[300px] overflow-hidden rounded-lg border">
      <SvgRippleEffect
        transition={{
          duration: 0.75,
          repeat: Infinity,
          repeatDelay: 1.25,
        }}
        fade={["top", "bottom"]}
        image="https://avatar.vercel.sh/karthik"
      />
    </div>
  )
}

export default SvgRippleEffectDemo
