export interface Camera {
  width: number;
  height: number;
  scale: number;
  angle: number;
  tilt: number;
  x: number;
  y: number;
}

export function projection(camera: Camera) {
  const { width, height, scale, angle, tilt, x, y } = camera;
  const a = Math.cos(angle) * scale,
    c = -Math.sin(angle) * scale;
  const b = -c * Math.cos(tilt),
    d = a * Math.cos(tilt),
    z = Math.sin(tilt) * scale;
  const e = width * 0.5 - a * x - c * y,
    f = height * 0.49 - b * x - d * y;
  const project = (u: number, v: number, h = 0) => ({ x: u * a + v * c + e, y: u * b + v * d + f - h * z });
  return { a, b, c, d, e, f, z, project };
}
