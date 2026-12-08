/** Условный QR как partner/routes.js qrMock (не настоящий QR). */
export function OfferQrMock({ seed }: { seed: string }) {
  let h = [...String(seed)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const n = 21;
  const cells: string[] = [];
  const eye = (x: number, y: number) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  const eyeOn = (x: number, y: number) => {
    const ex = x < 7 ? x : x - (n - 7);
    const ey = y < 7 ? y : y - (n - 7);
    return ex === 0 || ex === 6 || ey === 0 || ey === 6 || (ex > 1 && ex < 5 && ey > 1 && ey < 5);
  };
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      h = (h * 1103515245 + 12345) >>> 0;
      if (eye(x, y) ? eyeOn(x, y) : (h >> 16) % 5 < 2) cells.push(`M${x} ${y}h1v1h-1z`);
    }
  }
  return (
    <svg
      className="rt-kp-qr"
      viewBox={`${-1} ${-1} ${n + 2} ${n + 2}`}
      role="img"
      aria-label="QR-код ссылки на предложение"
    >
      <rect x={-1} y={-1} width={n + 2} height={n + 2} fill="#fff" />
      <path d={cells.join("")} fill="currentColor" />
    </svg>
  );
}