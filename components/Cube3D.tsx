// Pure-CSS 3D decoration: a slowly spinning wireframe cube inside two orbiting rings. GPU-only, zero JS.
export default function Cube3D({ side = "r" }: { side?: "l" | "r" }) {
  return (
    <div className={`deco3d ${side === "l" ? "l" : ""}`} aria-hidden="true">
      <div className="cring" /><div className="cring c2" />
      <div className="cube"><i /><i /><i /><i /><i /><i /></div>
    </div>
  );
}
