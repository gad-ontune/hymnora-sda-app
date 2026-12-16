import Link from "next/link";
import { Compass, Home, Search } from "lucide-react";

/**
 * The 404 the app never had: Next's default is a bare sentence on a white
 * page, which reads as a crash rather than a wrong address.
 */
export default function NotFound() {
  return (
    <div className="fade-up mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center text-center">
      <span className="grid size-16 place-items-center rounded-3xl bg-gold-soft text-gold shadow-soft">
        <Compass size={28} />
      </span>
      <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.2em] text-gold">404 · Off the map</p>
      <h1 className="mt-2 font-display text-[38px] font-semibold leading-tight tracking-[-0.04em]">
        This page is not in the hymnal.
      </h1>
      <p className="mt-3 max-w-sm text-sm leading-6 text-ink-muted">
        The link may have moved, or the address may have a typo. The music, the Bible and the churches are all still where you
        left them.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link
          href="/"
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-ink-fill px-4 text-sm font-bold text-white transition hover:bg-sage"
        >
          <Home size={15} /> Home
        </Link>
        <Link
          href="/search"
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:border-sage/50"
        >
          <Search size={15} /> Search
        </Link>
      </div>
    </div>
  );
}
