import { TextRotate } from "@reg/cnippet/text-rotate/text-rotate";

export default function TextRotateDemo() {
  return (
    <div className="flex items-center gap-2 p-8 text-3xl font-bold">
      <span>Hecho para</span>
      <TextRotate
        texts={["diseñadores", "desarrolladores", "equipos", "todos"]}
        mainClassName="overflow-hidden rounded-lg bg-primary px-2 py-1 text-primary-foreground"
        splitLevelClassName="overflow-hidden"
        staggerFrom="last"
        staggerDuration={0.025}
        rotationInterval={2200}
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "-120%" }}
        transition={{ type: "spring", damping: 30, stiffness: 400 }}
      />
    </div>
  );
}
