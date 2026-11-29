import "../design/button.css";
/** Engraved line icons for the chrome buttons. They inherit the button color. */
const props = {
  viewBox: "0 0 24 24",
  "aria-hidden": true,
  focusable: false,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
export const SoundOnIcon = () => (
  <svg {...props}><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" /></svg>
);
export const SoundOffIcon = () => (
  <svg {...props}><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M17 9l5 6M22 9l-5 6" /></svg>
);
export const SwitchIcon = () => (
  <svg {...props}><path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4" /></svg>
);
export const HubIcon = () => (
  <svg {...props}><path d="M3 11l9-8 9 8M6 9v11h12V9M10 20v-6h4v6" /></svg>
);
