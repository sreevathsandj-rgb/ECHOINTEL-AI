export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden="true">
        <circle cx="8" cy="16" r="2.8" className="fill-foreground" />
        <g className="fill-none stroke-primary" strokeWidth="2.2" strokeLinecap="round">
          <path d="M13 11.5a6.4 6.4 0 0 1 0 9" />
          <path d="M17.5 8a12 12 0 0 1 0 16" />
          <path d="M22 5a17.5 17.5 0 0 1 0 22" opacity="0.4" />
        </g>
      </svg>
      <span className="flex items-baseline gap-1 whitespace-nowrap">
        <span className="text-[0.95rem] font-extrabold tracking-[0.2em]">ECHO</span>
        <span className="font-display text-[1.45rem] italic leading-none text-primary">Intel</span>
        <span className="ml-1 rounded-sm border border-primary/50 px-1 text-[0.6rem] font-bold tracking-widest text-primary">
          AI
        </span>
      </span>
    </span>
  );
}
