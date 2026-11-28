// Pure-CSS 3D decoration: a slowly spinning wireframe cube inside two orbiting rings. GPU-only, zero JS.
export default function Cube3D() {
  return (
    <div className="deco3d" aria-hidden="true">
      <div className="ring" /><div className="ring r2" />
      <div className="cube"><i /><i /><i /><i /><i /><i /></div>
    </div>
  );
}
