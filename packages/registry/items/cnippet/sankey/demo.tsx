import { Sankey } from "@reg/cnippet/sankey/sankey";

const data = [
  { source: "Google", target: "Web", value: 4200 },
  { source: "Redes", target: "Web", value: 2100 },
  { source: "Redes", target: "App", value: 1300 },
  { source: "Referidos", target: "App", value: 900 },
  { source: "Web", target: "Registro", value: 3100 },
  { source: "Web", target: "Abandono", value: 3200 },
  { source: "App", target: "Registro", value: 1500 },
  { source: "App", target: "Abandono", value: 700 },
];

export default function SankeyDemo() {
  return (
    <div className="w-full max-w-xl">
      <Sankey className="h-72" data={data} />
    </div>
  );
}
