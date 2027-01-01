const BUBBLES = [
  { left: '4%', size: 14, duration: 15, delay: 0, drift: 18, opacity: 0.55 },
  { left: '10%', size: 8, duration: 11, delay: 3, drift: -14, opacity: 0.45 },
  { left: '17%', size: 22, duration: 19, delay: 1.5, drift: 24, opacity: 0.42 },
  { left: '24%', size: 10, duration: 13, delay: 6, drift: -18, opacity: 0.5 },
  { left: '31%', size: 16, duration: 17, delay: 4, drift: 20, opacity: 0.44 },
  { left: '39%', size: 9, duration: 12, delay: 8, drift: -12, opacity: 0.48 },
  { left: '46%', size: 26, duration: 22, delay: 2, drift: -26, opacity: 0.36 },
  { left: '53%', size: 12, duration: 14, delay: 7, drift: 16, opacity: 0.52 },
  { left: '61%', size: 18, duration: 18, delay: 0.8, drift: -22, opacity: 0.4 },
  { left: '68%', size: 7, duration: 10, delay: 5.5, drift: 14, opacity: 0.5 },
  { left: '75%', size: 20, duration: 20, delay: 3.5, drift: 20, opacity: 0.38 },
  { left: '82%', size: 11, duration: 13.5, delay: 9, drift: -16, opacity: 0.48 },
  { left: '88%', size: 24, duration: 21, delay: 1, drift: -20, opacity: 0.35 },
  { left: '94%', size: 13, duration: 14.5, delay: 6.5, drift: 15, opacity: 0.46 },
  { left: '14%', size: 6, duration: 9.5, delay: 10.5, drift: 10, opacity: 0.42 },
  { left: '42%', size: 15, duration: 16, delay: 11.5, drift: 22, opacity: 0.44 },
  { left: '72%', size: 9, duration: 11.5, delay: 12.2, drift: -14, opacity: 0.48 },
  { left: '91%', size: 8, duration: 12.5, delay: 4.5, drift: 12, opacity: 0.42 },
];

export function WaterBubbles() {
  return (
    <div
      className="water-bubbles-layer fixed inset-0 overflow-hidden pointer-events-none select-none z-20 no-print"
      aria-hidden="true"
    >
      {BUBBLES.map((b, i) => (
        <span
          key={i}
          className="water-bubble"
          style={{
            left: b.left,
            width: `${b.size}px`,
            height: `${b.size}px`,
            animationDuration: `${b.duration}s`,
            animationDelay: `${b.delay}s`,
            ['--bubble-drift' as string]: `${b.drift}px`,
            ['--bubble-opacity' as string]: String(b.opacity),
          }}
        />
      ))}
    </div>
  );
}
