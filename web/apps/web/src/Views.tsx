import {
  type ListColumn95,
  type ListRow95,
  ListView95,
  ScrollArea95,
  SplitPane95,
  type TreeNode95,
  TreeView95,
} from "@rndm/rndm95";
import { useEffect, useState } from "react";
import "./scroll-integration.css";

const PRIMITIVES = [
  { id: "Blocks", form: "Rectangle" },
  { id: "Stripes", form: "Stripe" },
  { id: "Steps", form: "Step" },
] as const;
const NODES: readonly TreeNode95[] = [
  {
    id: "primitives",
    label: "Primitives",
    children: PRIMITIVES.map((item) => ({ id: item.id, label: item.id })),
  },
];
const COLUMNS: readonly ListColumn95[] = [
  { id: "name", label: "Name" },
  { id: "form", label: "Form" },
];

export function Views({
  shape,
  onShapeChange,
  scale,
}: {
  shape: string;
  onShapeChange: (value: string) => void;
  scale: number;
}) {
  const [filtered, setFiltered] = useState(false);
  const [ratio, setRatio] = useState(35);
  const [width, setWidth] = useState(() =>
    typeof window === "undefined" ? 1024 : window.innerWidth,
  );
  useEffect(() => {
    const resize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  const rows: readonly ListRow95[] = PRIMITIVES.filter(
    (item) => !filtered || item.id === shape,
  ).map((item) => ({ id: item.id, cells: { name: item.id, form: item.form } }));
  return (
    <SplitPane95
      label="Navigation size"
      value={ratio}
      onValueChange={setRatio}
      orientation={width / (scale / 100) < 600 ? "horizontal" : "vertical"}
      first={
        <ScrollArea95 label="Navigation">
          <TreeView95
            label="Primitives"
            nodes={NODES}
            defaultExpanded={["primitives"]}
            value={filtered ? shape : "primitives"}
            onValueChange={(id) => {
              setFiltered(id !== "primitives");
              if (PRIMITIVES.some((item) => item.id === id)) onShapeChange(id);
            }}
          />
        </ScrollArea95>
      }
      second={
        <ScrollArea95 label="Details">
          <ListView95
            label="Primitive details"
            columns={COLUMNS}
            rows={rows}
            value={shape}
            onValueChange={onShapeChange}
          />
        </ScrollArea95>
      }
    />
  );
}
