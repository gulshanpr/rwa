"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { GraphEdge, GraphNode } from "@/lib/graph";

const PermissionGraph = dynamic(() => import("./permission-graph").then((m) => m.PermissionGraph), {
  ssr: false,
  loading: () => (
    <p className="flex h-[520px] items-center justify-center border border-line text-table text-fg-muted">
      Drawing the map…
    </p>
  ),
});

/** The contracts and accounts as a diagram. Opened on request: it is heavy, and the table above says the same. */
export function ContractMap({ nodes, edges }: { nodes: GraphNode[]; edges: GraphEdge[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="max-md:hidden">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="link min-h-11 text-table">
        {open ? "Hide the map" : "Draw it as a map"}
      </button>
      {open && (
        <>
          <p className="mb-3 max-w-[68ch] text-table text-fg-muted">
            Contracts are on the left. Lines lead to the accounts that hold powers over them, in the color of the worst
            one. Drag to move, or use the buttons to zoom.
          </p>
          <PermissionGraph nodes={nodes} edges={edges} />
        </>
      )}
    </div>
  );
}
