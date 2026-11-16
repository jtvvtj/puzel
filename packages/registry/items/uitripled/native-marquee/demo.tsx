import { NativeMarquee } from "@reg/uitripled/native-marquee/native-marquee";

const items = ["React", "Tailwind CSS", "TypeScript", "Motion", "Vite", "Radix", "Next.js", "Figma"].map((label) => ({
  id: label.toLowerCase().replace(/\W+/g, "-"),
  label,
}));

export default function NativeMarqueeDemo() {
  return (
    <div className="w-full max-w-2xl">
      <NativeMarquee items={items} speed={40} pauseOnHover />
    </div>
  );
}
