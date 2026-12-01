/** The translucent ribbons from the blue title band, as an inline SVG (so it also shows up in exported images). */
export function Waves({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="560 0 640 320" preserveAspectRatio="xMaxYMax slice" className={className}>
      <path d="M640 320C780 150 960 70 1200 40V320Z" fill="#ffffff" fillOpacity=".06" />
      <path d="M800 320C900 200 1040 150 1200 140V320Z" fill="#c5defc" fillOpacity=".13" />
      <path d="M960 320C1030 260 1110 236 1200 232V320Z" fill="#d8eafb" fillOpacity=".16" />
      <path
        d="M780 320C900 210 1040 160 1200 120"
        fill="none"
        stroke="#d8eafb"
        strokeOpacity=".3"
        strokeWidth="1.5"
      />
    </svg>
  );
}

/** The title band's background (glow top-left, royal to deep blue), for inline use. */
export const BAND_BACKGROUND =
  'radial-gradient(60% 120% at 0% 0%, rgb(48 105 196 / 0.55), transparent 70%), linear-gradient(180deg, #033ea5 0%, #022b75 100%)';
