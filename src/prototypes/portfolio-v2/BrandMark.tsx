export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="mk-brass-grad" x1="5" y1="6" x2="27" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ebd09b" />
          <stop offset="52%" stopColor="#c49a5d" />
          <stop offset="100%" stopColor="#8f6a34" />
        </linearGradient>
      </defs>
      <path
        d="M7.5 23.5V8.5H10.6L16 16.4L21.4 8.5H24.5V23.5H21.7V13.4L16 21.5L10.3 13.4V23.5H7.5Z"
        fill="url(#mk-brass-grad)"
      />
      <rect x="15.1" y="23.1" width="1.8" height="1.8" fill="#ded7c9" fillOpacity="0.85" />
    </svg>
  );
}
