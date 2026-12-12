import Link from "next/link";

/** Roomee app icon (from the brand kit), drawn inline so it scales crisply. */
export function RoomeeIcon({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" aria-hidden="true">
      <defs>
        <linearGradient id="rm-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#087F9D" />
          <stop offset="0.55" stopColor="#27B9AC" />
          <stop offset="1" stopColor="#83C9B6" />
        </linearGradient>
        <linearGradient id="rm-path" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#A7E7D2" />
          <stop offset="1" stopColor="#E1F6E9" />
        </linearGradient>
        <clipPath id="rm-clip">
          <rect x="0" y="0" width="256" height="256" rx="62" />
        </clipPath>
      </defs>
      <g clipPath="url(#rm-clip)">
        <rect width="256" height="256" fill="url(#rm-bg)" />
        <circle cx="164" cy="102" r="35" fill="#FFC58F" />
        <path d="M-8 160 C42 116 82 112 127 123 C170 133 203 122 270 142 L270 270 L-8 270Z" fill="#14566A" />
        <path
          d="M-10 256 C29 203 60 181 111 164 C146 152 178 151 216 132 C229 126 242 129 248 137 C225 156 201 168 176 180 C132 202 114 226 101 270 L-10 270Z"
          fill="url(#rm-path)"
        />
      </g>
    </svg>
  );
}

export function Wordmark({ size = 28, light = false }: { size?: number; light?: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-2 font-display font-extrabold tracking-tight"
      style={{ fontSize: size }}
    >
      <RoomeeIcon size={Math.round(size * 1.15)} />
      <span className={light ? "text-white" : "text-navy"}>
        roomee<span className="text-teal">.</span>
      </span>
    </span>
  );
}

export function SiteHeader() {
  return (
    <header className="no-print w-full border-b border-navy/5 bg-ivory/80 backdrop-blur sticky top-0 z-20">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
        <Link href="/" aria-label="Roomee home">
          <Wordmark size={24} />
        </Link>
        <nav className="flex items-center gap-6 text-sm text-navy-700">
          <Link href="/#how" className="hidden sm:inline hover:text-navy">
            How it works
          </Link>
          <Link href="/#data" className="hidden sm:inline hover:text-navy">
            Our data
          </Link>
          <Link
            href="/assessment"
            className="rounded-full bg-teal-700 px-4 py-2 font-semibold text-white hover:bg-teal-800"
          >
            Get started
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="no-print mt-auto border-t border-navy/5 bg-white/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-navy-500 sm:flex-row sm:items-center sm:justify-between">
        <Wordmark size={18} />
        <p>Understand · Explore · Evolve</p>
        <div className="flex gap-5">
          <Link href="/privacy" className="hover:text-navy">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-navy">
            Terms
          </Link>
        </div>
      </div>
      <p className="mx-auto max-w-6xl px-5 pb-8 text-xs text-navy-500">
        Roomee gives data-based forecasts, not certainties, and is not medical, psychological or financial advice. If
        you are struggling, Tele-MANAS (14416) is free, confidential and open 24/7.
      </p>
    </footer>
  );
}
