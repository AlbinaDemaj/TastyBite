import { useId } from "react";

// Brand mark, also used as the favicon (public/favicon.svg).
const DARK = {"B": "#E85D3F", "P": "#FFF7EE", "Y": "#F6C453"};
const LIGHT = {"B": "#E85D3F", "P": "#FFF7EE", "Y": "#F6C453"};

export default function BrandMark({ light, className = "h-9 w-9" }) {
  const c = light ? LIGHT : DARK;
  const id = `m${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-hidden="true">
<mask id={id}><rect width="64" height="64" fill="#fff" /><circle cx="56" cy="9" r="9" fill="#000" /><circle cx="62.5" cy="22" r="7" fill="#000" /><circle cx="43" cy="2.5" r="7" fill="#000" /></mask>
<circle cx="32" cy="32" r="30" fill={c.B} mask={`url(#${id})`} />
<circle cx="30" cy="34" r="16" fill="none" stroke={c.P} strokeWidth="3" />
<path d="M25.5 24v7a4.5 4.5 0 0 0 9 0v-7M30 24v21" fill="none" stroke={c.Y} strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}
