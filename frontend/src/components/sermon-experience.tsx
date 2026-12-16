"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Captions,
  Clock3,
  FileText,
  Headphones,
  Loader2,
  NotebookPen,
  Play,
  Search,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { FavoriteButton } from "@/components/favorite-button";
import { PageIntro } from "@/components/page-intro";
import { PlayButton } from "@/components/play-button";
import { SectionHeading } from "@/components/section-heading";
import { FloatingNotes } from "@/components/floating-notes";
import { useHymnora } from "@/components/hymnora-provider";
import { getSermonDetailData, getSermonsData } from "@/lib/data";
import type { Sermon, SermonDetail, Track } from "@/lib/types";
import { imgSrc } from "../lib/image";

export function SermonExperience() {
  const [topic, setTopic] = useState("For you");
  const [query, setQuery] = useState("");
  const [sermons, setSermons] = useState<Sermon[]>([]);
  const [openSermonId, setOpenSermonId] = useState<string | null>(null);
  const { playTrack, currentTrack, isPlaying, position } = useHymnora();

  useEffect(() => {
    getSermonsData()
      .then(setSermons)
      .catch(() => setSermons([]));
  }, []);

  // The chips are the topics the sermons actually carry, not a fixed list that
  // silently maps "Family" to everything.
  const topics = useMemo(
    () => ["For you", ...Array.from(new Set(sermons.map((sermon) => sermon.topic.trim()).filter(Boolean))).sort()],
    [sermons],
  );

  const visible = useMemo(
    () =>
      sermons.filter((sermon) => {
        const matchesTopic = topic === "For you" || sermon.topic === topic;
        const matchesQuery =
          !query.trim() || `${sermon.title} ${sermon.speaker} ${sermon.topic}`.toLowerCase().includes(query.toLowerCase().trim());
        return matchesTopic && matchesQuery;
      }),
    [query, sermons, topic],
  );

  const featured = sermons[0];
  const featuredTrack = featured ? toTrack(featured, "video") : null;
  const featuredPlaying = featuredTrack ? currentTrack?.id === featuredTrack.id && isPlaying : false;

  // The pad follows what is being listened to, not the card at the top: a note
  // taken while the fourth sermon plays belongs to the fourth sermon. The
  // featured one is the fallback, so there is always something to write on.
  const listening = sermons.find((sermon) => sermon.id === currentTrack?.id) ?? featured;
  const noteTarget = listening ? { id: String(listening.id), title: String(listening.title) } : null;

  return (
    <div className="fade-up mx-auto max-w-[1440px]">
      <PageIntro
        eyebrow="Listen deeper"
        title="Words to carry into the week."
        description="Sermons, Bible studies and conversations with people who are thinking faithfully about the world around them."
        action={
          <Link
            href="/bible"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:border-gold/60 hover:text-gold"
          >
            <FileText size={16} /> Browse by Scripture
          </Link>
        }
      />

      <section className="relative mb-9 overflow-hidden rounded-[26px] bg-ink-fill shadow-soft">
        <div className="grid lg:grid-cols-[1.1fr_0.9fr]">
          <div className="relative min-h-[330px] overflow-hidden lg:min-h-[400px]">
            <Image
              src={featured?.image || "/images/speaker-daniel.jpg"}
              alt=""
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 55vw"
              className="object-cover warm-image"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-ink/5" />
            <div className="absolute bottom-5 left-5 rounded-full border border-white/15 bg-ink-fill/40 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white/80 backdrop-blur-sm">
              Featured sermon
            </div>
          </div>
          <div className="flex flex-col justify-center bg-ink-fill p-6 text-white sm:p-9">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-light">
              {featured?.series || "Hymnora pulpit"}
            </p>
            <h2 className="mt-3 font-display text-[36px] font-semibold leading-tight tracking-[-0.04em] sm:text-[48px]">
              {featured?.title ?? "A word for this Sabbath"}
            </h2>
            <p className="mt-3 text-sm text-white/60">
              {featured?.topic} · {featured?.speaker}
            </p>
            <p className="mt-5 max-w-md text-sm leading-6 text-white/68">
              {featured
                ? `${featured.topic || featured.language} · ${featured.speaker}. Listen in, then open the transcript and chapters to study it at your own pace.`
                : "A sermon from the Hymnora collection, with transcript, chapters and Scripture when the record has them."}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => featuredTrack && playTrack(featuredTrack)}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-gold px-4 text-sm font-bold text-ink transition hover:bg-gold-light"
              >
                {featuredPlaying ? "Playing now" : "Listen to sermon"}
                <Play size={15} fill="currentColor" />
              </button>
              {featured ? (
                <button
                  type="button"
                  onClick={() => setOpenSermonId(featured.id)}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 px-4 text-sm font-semibold text-white/80 transition hover:border-white/40 hover:text-white"
                >
                  <Captions size={15} /> Transcript
                </button>
              ) : null}
              <span className="flex items-center gap-1.5 text-xs text-white/52">
                <Clock3 size={14} /> {featured?.duration ?? "38 min"}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Sermon topics">
          {topics.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTopic(item)}
              aria-pressed={topic === item}
              className={`shrink-0 rounded-full px-4 py-2.5 text-sm font-semibold transition ${
                topic === item ? "bg-ink-fill text-white shadow-lift" : "border border-line bg-surface text-ink-muted hover:text-ink"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
        <label className="relative block sm:w-64">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" size={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search sermons or speakers"
            className="h-10 w-full rounded-xl border border-line bg-surface pl-10 pr-3 text-sm outline-none transition focus:border-gold/60 focus:ring-4 focus:ring-gold/10"
          />
        </label>
      </div>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <SectionHeading title="Sermons worth your time" description={`${visible.length} conversations in this collection`} />
          <div className="grid gap-4 sm:grid-cols-2">
            {visible.length ? (
              visible.map((sermon) => <SermonCard key={sermon.id} sermon={sermon} onOpen={() => setOpenSermonId(sermon.id)} />)
            ) : (
              <div className="col-span-full rounded-[22px] border border-dashed border-line bg-surface p-8 text-center text-sm text-ink-muted">
                No sermons match that search yet.
              </div>
            )}
          </div>
        </div>

        <aside className="h-fit rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold">Your notes</p>
              <h2 className="mt-1.5 font-display text-[25px] font-semibold">Keep a thought</h2>
            </div>
            <span className="grid size-10 place-items-center rounded-xl bg-gold-soft text-gold">
              <NotebookPen size={18} />
            </span>
          </div>
          <p className="mt-3 text-sm leading-6 text-ink-muted">
            Save a line, a timestamp or a question while you listen. The pad floats above the page, so you can put it where
            you are looking.
          </p>
          <p className="mt-5 rounded-2xl bg-surface-soft p-4 text-sm leading-6 text-ink-soft">
            {noteTarget ? (
              <>
                Notes open on <span className="font-semibold text-ink">{noteTarget.title}</span>, and follow whatever you start
                playing next.
              </>
            ) : (
              "Open a sermon to start a note."
            )}
          </p>
          <p className="mt-4 text-[12px] leading-5 text-ink-muted">
            The pad is cropped to a book icon by default on a phone. Drag its title bar to move it, crop it with the ✂ or a
            double-click on that bar, and tap the icon to bring it back. The ↺ puts it back in the corner.
          </p>
        </aside>
      </section>

      {noteTarget ? (
        <FloatingNotes
          surface="sermons"
          itemType="sermon"
          itemId={noteTarget.id}
          subject={noteTarget.title}
          reference={
            currentTrack?.id === noteTarget.id
              ? `${Math.floor(position / 60)}:${String(Math.floor(position % 60)).padStart(2, "0")}`
              : null
          }
          label="Sermon notes"
          timestampSeconds={currentTrack?.id === noteTarget.id ? position : null}
        />
      ) : null}

      <section className="mt-12">
        <SectionHeading
          eyebrow="Study with the whole community"
          title="A passage can open a conversation."
          description="Search a verse and see the sermons, hymns and songs that have grown around it."
        />
        <div className="grid gap-4 md:grid-cols-3">
          <Link href="/bible" className="rounded-[22px] bg-sage p-5 text-white shadow-soft transition hover:-translate-y-0.5">
            <span className="grid size-10 place-items-center rounded-xl bg-white/10 text-gold-light">
              <Sparkles size={19} />
            </span>
            <h3 className="mt-6 font-display text-[23px] font-semibold">Start with John 3:16</h3>
            <p className="mt-2 text-sm leading-6 text-white/62">Find the conversations, songs and stories connected to a verse.</p>
            <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-gold-light">
              Open the reader <ArrowRight size={15} />
            </span>
          </Link>
          <Link href="/hymns" className="rounded-[22px] border border-line bg-surface p-5 shadow-soft transition hover:-translate-y-0.5">
            <span className="grid size-10 place-items-center rounded-xl bg-gold-soft text-gold">
              <Headphones size={19} />
            </span>
            <h3 className="mt-6 font-display text-[23px] font-semibold">Sermon to hymn</h3>
            <p className="mt-2 text-sm leading-6 text-ink-muted">Keep a worship thread going after the last amen.</p>
            <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-sage">
              Find related hymns <ArrowRight size={15} />
            </span>
          </Link>
          <div className="rounded-[22px] border border-line bg-surface p-5 shadow-soft">
            <span className="grid size-10 place-items-center rounded-xl bg-terracotta-soft text-terracotta">
              <Volume2 size={19} />
            </span>
            <h3 className="mt-6 font-display text-[23px] font-semibold">Listen your way</h3>
            <p className="mt-2 text-sm leading-6 text-ink-muted">Audio, video, transcript and captions are always within reach.</p>
            <button
              type="button"
              onClick={() => noteTarget && setOpenSermonId(noteTarget.id)}
              disabled={!noteTarget}
              className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-sage transition hover:text-gold disabled:opacity-40"
            >
              Open transcript & notes <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>

      {openSermonId ? <SermonDetailModal sermonId={openSermonId} onClose={() => setOpenSermonId(null)} /> : null}
    </div>
  );
}

function SermonCard({ sermon, onOpen }: { sermon: Sermon; onOpen: () => void }) {
  const track = toTrack(sermon, "video");
  return (
    <article className="group overflow-hidden rounded-[22px] border border-line bg-surface shadow-soft">
      <div className="relative aspect-[1.5] overflow-hidden">
        <Image
          src={imgSrc(sermon.image, "/images/speaker-daniel.jpg")}
          alt=""
          fill
          sizes="(max-width: 640px) 100vw, 50vw"
          className="object-cover warm-image transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" />
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
          <span className="rounded-full bg-surface/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-soft">
            {sermon.duration}
          </span>
          <PlayButton track={track} className="size-10" />
        </div>
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-terracotta">{sermon.series}</p>
            <h3 className="mt-1 font-display text-[22px] font-semibold leading-tight">{sermon.title}</h3>
          </div>
          <FavoriteButton id={sermon.id} className="size-9 shrink-0" />
        </div>
        <p className="mt-2 text-sm text-ink-muted">{sermon.speaker}</p>
        <p className="mt-3 line-clamp-2 text-sm leading-6 text-ink-muted">
          {sermon.topic} · Explore the transcript, chapters and related Scripture.
        </p>
        <button
          type="button"
          onClick={onOpen}
          className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-sage transition hover:text-gold"
        >
          <FileText size={13} /> Transcript & notes
        </button>
      </div>
    </article>
  );
}

/**
 * The sermon's own page, as a sheet: description, Scripture, chapters and the
 * full transcript when the record has one. Everything here comes from
 * `GET /api/sermons/:id`; nothing is invented to fill the space.
 */
function SermonDetailModal({ sermonId, onClose }: { sermonId: string; onClose: () => void }) {
  const [attempt, setAttempt] = useState(0);
  const key = `${sermonId}:${attempt}`;
  // The record is stored with the attempt it belongs to: a retry is visibly
  // "loading" again without an effect resetting state before the fetch.
  const [result, setResult] = useState<{ key: string; detail: SermonDetail | null; error: boolean } | null>(null);
  const detail = result?.key === key ? result.detail : null;
  const error = result?.key === key && Boolean(result.error);

  useEffect(() => {
    let cancelled = false;
    getSermonDetailData(sermonId)
      .then((record) => {
        if (!cancelled) setResult({ key, detail: record, error: false });
      })
      .catch(() => {
        if (!cancelled) setResult({ key, detail: null, error: true });
      });
    return () => {
      cancelled = true;
    };
  }, [key, sermonId]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[90] grid place-items-center bg-ink-fill/55 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sermon-detail-title"
        onClick={(event) => event.stopPropagation()}
        className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-[26px] border border-line bg-surface p-6 shadow-soft sm:p-7"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold">{detail?.series ?? "Sermon"}</p>
            <h2 id="sermon-detail-title" className="mt-1.5 font-display text-[27px] font-semibold leading-tight">
              {detail?.title ?? "Opening the sermon…"}
            </h2>
            {detail ? (
              <p className="mt-1 text-sm text-ink-muted">
                {detail.speaker} · {detail.duration}
                {detail.scriptureReference ? ` · ${detail.scriptureReference}` : ""}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-9 shrink-0 place-items-center rounded-xl border border-line text-ink-muted transition hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>

        {error ? (
          <div className="mt-6 rounded-2xl bg-terracotta-soft p-4 text-sm text-terracotta">
            <p className="font-semibold">This sermon could not be opened.</p>
            <button
              type="button"
              onClick={() => setAttempt((current) => current + 1)}
              className="mt-2 rounded-lg bg-surface px-3 py-1.5 text-xs font-bold"
            >
              Try again
            </button>
          </div>
        ) : !detail ? (
          <p className="mt-8 flex items-center gap-2 text-sm text-ink-muted">
            <Loader2 size={16} className="animate-spin text-sage" /> Reading the sermon…
          </p>
        ) : (
          <>
            {detail.description ? <p className="mt-4 text-sm leading-6 text-ink-soft">{detail.description}</p> : null}

            {detail.chapters.length ? (
              <div className="mt-5">
                <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
                  <BookOpen size={13} /> Chapters
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {detail.chapters.map((chapter) => (
                    <span
                      key={`${chapter.at}-${chapter.label}`}
                      className="rounded-full bg-surface-soft px-3 py-1.5 text-xs font-semibold text-ink-soft"
                    >
                      <span className="mr-1.5 tabular-nums text-gold">
                        {Math.floor(chapter.at / 60)}:{String(Math.floor(chapter.at % 60)).padStart(2, "0")}
                      </span>
                      {chapter.label}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mt-5">
              <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
                <Captions size={13} /> Transcript
              </h3>
              {detail.transcript ? (
                <div className="mt-2 max-h-[46vh] overflow-y-auto whitespace-pre-line rounded-2xl bg-canvas p-4 text-sm leading-7 text-ink-soft">
                  {detail.transcript}
                </div>
              ) : (
                <p className="mt-2 rounded-2xl bg-surface-soft p-4 text-sm leading-6 text-ink-muted">
                  This sermon has no transcript yet. The audio is still available from the card, and captions are noted as
                  {" "}
                  {detail.captionsAvailable ? "available" : "not available"}.
                </p>
              )}
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {detail.audioUrl || detail.videoUrl ? (
                <a
                  href={detail.audioUrl ?? detail.videoUrl ?? "#"}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink-fill px-4 text-sm font-semibold text-white transition hover:bg-sage"
                >
                  <Play size={14} /> Open the media
                </a>
              ) : null}
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-10 items-center rounded-xl border border-line bg-canvas px-4 text-sm font-semibold text-ink transition hover:border-sage/50"
              >
                Close
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function toTrack(sermon: Sermon, kind: "video" | "audio"): Track {
  return {
    id: sermon.id,
    title: sermon.title,
    artist: sermon.speaker,
    album: sermon.series,
    image: sermon.image,
    duration: sermon.duration,
    language: sermon.language,
    kind,
  };
}
