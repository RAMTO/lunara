import React, { useEffect, useRef } from 'react';
function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const rng = random(12),
  noise = Array.from({ length: 65536 }, rng);
function field(x, y) {
  let a = Math.floor(x),
    b = Math.floor(y),
    p = x - a,
    q = y - b;
  const row = j => noise[(a + j * 256) & 65535] * (1 - p) + noise[(a + 1 + j * 256) & 65535] * p;
  return row(b) * (1 - q) + row(b + 1) * q;
}
export function Orb({ angle, size = 36 }) {
  const ref = useRef(null);
  useEffect(() => {
    let n = size * 2,
      c = ref.current.getContext('2d'),
      img = c.createImageData(n, n),
      a = (angle * Math.PI) / 180;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        let x = (i + 0.5) / size - 1,
          y = (j + 0.5) / size - 1,
          z = Math.sqrt(1 - x * x - y * y);
        if (!z) continue;
        let light = x * Math.sin(a) - z * Math.cos(a),
          u = x / (1 + z) + 2,
          v = y / (1 + z) + 5;
        let m =
          field(u * 7, v * 7) * 0.49 +
          field(u * 16, v * 16) * 0.24 +
          field(u * 36, v * 36) * 0.15 +
          field(u * 85, v * 85) * 0.12;
        let texture =
          (m < 0.44 ? 0.68 : 1) +
          0.32 * (field(u * 168, v * 168) - 0.5) +
          0.2 * (field(u * 54, v * 54) - 0.5);
        let k = light > 0 ? (0.57 + 0.43 * Math.pow(light, 0.35)) * texture : 0;
        img.data.set([39 + 209 * k, 35 + 199 * k, 58 + 171 * k, 255], 4 * (j * n + i));
      }
    c.putImageData(img, 0, 0);
  }, [angle, size]);
  return (
    <canvas aria-hidden ref={ref} width={size * 2} height={size * 2} style={{ width: size }} />
  );
}
export function Sky() {
  let rand = random(8);
  return (
    <svg className="sky" viewBox="0 0 1200 240" preserveAspectRatio="none" aria-hidden>
      {Array.from({ length: 280 }, (_, i) => (
        <circle
          key={i}
          cx={rand() * 1200}
          cy={rand() * 235}
          r={rand() * 1.25}
          fill="white"
          opacity={rand() * 0.85}
        />
      ))}
      {[0, 1, 2, 3].map(k => {
        let path = 'M0 250';
        for (let i = 0; i <= 1200; i += 2) {
          let y =
            135 +
            k * 21 +
            65 * Math.sin((i / 1200) * Math.PI) +
            26 * Math.sin(i / 86 + k * 5) +
            14 * Math.sin(i / 32 + k) +
            7 * Math.cos(i / 12) +
            rand() * 6;
          path += ' L' + i + ' ' + y;
        }
        return (
          <path
            key={k}
            d={path + ' V250Z'}
            fill={['#77568e', '#503b70', '#342751', '#201933'][k]}
            opacity=".85"
          />
        );
      })}
    </svg>
  );
}
