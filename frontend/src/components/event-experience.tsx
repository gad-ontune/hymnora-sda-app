"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Bell,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Loader2,
  MapPin,
  Plus,
  Sparkles,
  UsersRound,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PageIntro } from "@/components/page-intro";
import { RemindersModal } from "@/components/reminders-modal";
import { SectionHeading } from "@/components/section-heading";
import { getEventsData } from "@/lib/data";
import { authedFetch } from "@/lib/session";
import { useSession } from "@/lib/session-store";
import { useStoredValue } from "@/lib/use-stored-value";
import type { EventItem } from "@/lib/types";
import { imgSrc } from "../lib/image";

const filters = ["All gatherings", "This week", "Saved", "Youth", "Prayer", "Concert", "Online"] as const;
type Filter = (typeof filters)[number];

const SAVED_KEY = "hymnora.savedEvents";
const REMINDER_KEY = "hymnora.eventReminders";
const DEFAULT_REMINDERS = { hourBefore: true, whenLive: true };
const DAY_MS = 86_400_000;

/** A local date key (YYYY-MM-DD), so a calendar day compares to an event. */
function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function startOf(event: EventItem): Date | null {
  if (!event.startsAt) return null;
  const at = new Date(event.startsAt);
  return Number.isNaN(at.getTime()) ? null : at;
}

function dayLabel(key: string): string {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function EventExperience() {
  const session = useSession();
  const [filter, setFilter] = useState<Filter>("All gatherings");
  const [saved, setSaved] = useStoredValue<string[]>(SAVED_KEY, []);
  const [showAll, setShowAll] = useState(false);
  // Results carry the key of the attempt that produced them, so loading and
  // error are derived while rendering instead of reset by an effect.
  const [reloadKey, setReloadKey] = useState(0);
  const [eventsResult, setEventsResult] = useState<{
    key: number;
    items: EventItem[];
    pastOnly: boolean;
    error: boolean;
  } | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [remindersOpen, setRemindersOpen] = useState(false);
  // The two switches are a device preference; the real push choices live in
  // the Reminders modal behind the button.
  const [reminders, setReminders] = useStoredValue(REMINDER_KEY, DEFAULT_REMINDERS);

  const events = useMemo(
    () => (eventsResult?.key === reloadKey ? eventsResult.items : []),
    [eventsResult, reloadKey],
  );
  const loading = eventsResult?.key !== reloadKey;
  const failed = eventsResult?.key === reloadKey && Boolean(eventsResult.error);
  const pastOnly = eventsResult?.key === reloadKey && Boolean(eventsResult.pastOnly);
  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    let cancelled = false;
    getEventsData()
      // An upcoming list that is legitimately empty (every seeded gathering
      // has already happened) should still show a calendar, not a void.
      .then(async (items) => (items.length ? { items, pastOnly: false } : { items: await getEventsData({ upcoming: false, limit: 100 }), pastOnly: true }))
      .then(({ items, pastOnly }) => {
        if (!cancelled) setEventsResult({ key: reloadKey, items, pastOnly: pastOnly && items.length > 0, error: false });
      })
      .catch(() => {
        if (!cancelled) setEventsResult({ key: reloadKey, items: [], pastOnly: false, error: true });
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Read the clock once per mount: the calendar, "this week" and "today" all
  // need a stable answer that does not shift on a re-render.
  const [today] = useState(() => new Date());
  const [viewMonth, setViewMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  const weekEnd = useMemo(() => new Date(today.getTime() + 7 * DAY_MS), [today]);

  const ordered = useMemo(
    () =>
      [...events].sort(
        (a, b) => (startOf(a)?.getTime() ?? Number.POSITIVE_INFINITY) - (startOf(b)?.getTime() ?? Number.POSITIVE_INFINITY),
      ),
    [events],
  );

  const eventDayKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const event of ordered) {
      const at = startOf(event);
      if (at) keys.add(dayKey(at));
    }
    return keys;
  }, [ordered]);

  const monthCells = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
    const total = new Date(year, month + 1, 0).getDate();
    const todayKey = dayKey(today);
    return {
      label: viewMonth.toLocaleDateString("en-GB", { month: "long", year: "numeric" }),
      cells: [
        ...Array.from({ length: firstWeekday }, () => null),
        ...Array.from({ length: total }, (_, index) => {
          const date = new Date(year, month, index + 1);
          const key = dayKey(date);
          return { day: index + 1, key, isToday: key === todayKey };
        }),
      ],
    };
  }, [today, viewMonth]);

  const filteredEvents = useMemo(() => {
    let list = ordered;
    if (selectedDay) {
      list = list.filter((event) => {
        const at = startOf(event);
        return at ? dayKey(at) === selectedDay : false;
      });
    }
    switch (filter) {
      case "This week":
        return list.filter((event) => {
          const at = startOf(event);
          return at ? at >= new Date(today.getTime() - DAY_MS) && at <= weekEnd : false;
        });
      case "Saved":
        return list.filter((event) => saved.includes(event.id));
      case "Online":
        return list.filter((event) => event.place.toLowerCase().includes("online") || event.category.toLowerCase() === "online");
      case "All gatherings":
        return list;
      default:
        return list.filter((event) => event.category.toLowerCase() === filter.toLowerCase());
    }
  }, [filter, ordered, saved, selectedDay, today, weekEnd]);

  const visibleEvents = showAll ? filteredEvents : filteredEvents.slice(0, 3);

  function toggleSaved(id: string) {
    const willSave = !saved.includes(id);
    setSaved(willSave ? [...saved, id] : saved.filter((item) => item !== id));
    // The local list is the source of truth for this device; a signed-in
    // account also gets the reminder on the server, quietly.
    if (session.status === "signed-in") {
      void authedFetch(`/api/events/${encodeURIComponent(id)}/save`, {
        method: willSave ? "POST" : "DELETE",
        ...(willSave ? { body: JSON.stringify({ remindBeforeMinutes: 60 }) } : {}),
      }).catch(() => {
        /* The saved chip still reflects the choice made on this device. */
      });
    }
  }

  function chooseFilter(next: Filter) {
    setFilter(next);
    setShowAll(false);
  }

  return (
    <div className="fade-up mx-auto max-w-[1440px]">
      <PageIntro
        eyebrow="Gather together"
        title="Make a little room for something good."
        description="Find worship services, conferences, ministry moments and the next gathering your community is looking forward to."
        action={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-ink-fill px-4 text-sm font-bold text-white transition hover:bg-sage"
          >
            <Plus size={16} className="text-gold-light" /> Add an event
          </button>
        }
      />

      <section className="mb-9 grid gap-5 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="relative min-h-[295px] overflow-hidden rounded-[26px] bg-ink-fill p-6 text-white shadow-soft sm:p-8">
          <div className="absolute -right-20 -top-20 size-72 rounded-full border border-gold/20" />
          <div className="absolute right-10 top-10 size-44 rounded-full border border-gold/20" />
          <div className="relative flex h-full flex-col justify-end">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-light">A calendar with a heartbeat</p>
            <h2 className="mt-2 max-w-xl font-display text-[37px] font-semibold leading-tight tracking-[-0.04em] sm:text-[49px]">
              You don&apos;t have to find your people alone.
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-6 text-white/62">
              Follow a church, save a gathering and let the right moment find you.
            </p>
          </div>
        </div>

        <div className="rounded-[26px] border border-line bg-surface p-6 shadow-soft sm:p-8">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold">{monthCells.label}</p>
              <h2 className="mt-1.5 font-display text-[27px] font-semibold">This month</h2>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setViewMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))}
                className="grid size-8 place-items-center rounded-lg bg-surface-soft transition hover:text-gold"
                aria-label="Previous month"
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                }}
                className="h-8 rounded-lg bg-surface-soft px-2 text-[11px] font-bold text-ink-soft transition hover:text-gold"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setViewMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))}
                className="grid size-8 place-items-center rounded-lg bg-surface-soft transition hover:text-gold"
                aria-label="Next month"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-7 gap-y-2 text-center text-xs">
            {["M", "T", "W", "T", "F", "S", "S"].map((label, index) => (
              <span key={`${label}-${index}`} className="text-ink-muted">
                {label}
              </span>
            ))}
            {monthCells.cells.map((cell, index) =>
              cell === null ? (
                <span key={`pad-${index}`} />
              ) : (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => setSelectedDay((current) => (current === cell.key ? null : cell.key))}
                  aria-pressed={selectedDay === cell.key}
                  aria-label={`${cell.day} ${monthCells.label}${eventDayKeys.has(cell.key) ? ", has gatherings" : ""}`}
                  className={`relative mx-auto grid size-8 place-items-center rounded-xl text-xs font-semibold transition ${
                    selectedDay === cell.key
                      ? "bg-ink-fill text-white shadow-lift"
                      : cell.isToday
                        ? "bg-gold-soft text-gold"
                        : eventDayKeys.has(cell.key)
                          ? "text-ink hover:bg-surface-soft"
                          : "text-ink-muted hover:bg-surface-soft"
                  }`}
                >
                  {cell.day}
                  {eventDayKeys.has(cell.key) ? (
                    <span
                      className={`absolute bottom-1 size-1 rounded-full ${selectedDay === cell.key ? "bg-white" : "bg-gold"}`}
                    />
                  ) : null}
                </button>
              ),
            )}
          </div>

          {selectedDay ? (
            <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-surface-soft px-3 py-2 text-xs font-semibold text-ink-soft">
              <span>
                {dayLabel(selectedDay)} · {filteredEvents.length} {filteredEvents.length === 1 ? "gathering" : "gatherings"}
              </span>
              <button type="button" onClick={() => setSelectedDay(null)} aria-label="Clear the chosen day">
                <X size={13} />
              </button>
            </div>
          ) : (
            <p className="mt-4 text-[11px] leading-5 text-ink-muted">
              Gold dots mark days with gatherings. Choose a day to narrow the list.
            </p>
          )}
        </div>
      </section>

      <div className="no-scrollbar mb-8 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter gatherings">
        {filters.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => chooseFilter(item)}
            aria-pressed={filter === item}
            className={`shrink-0 rounded-full px-4 py-2.5 text-sm font-semibold transition ${
              filter === item ? "bg-ink-fill text-white shadow-lift" : "border border-line bg-surface text-ink-muted hover:text-ink"
            }`}
          >
            {item}
            {item === "Saved" && saved.length ? <span className="ml-1.5 text-[11px] opacity-70">{saved.length}</span> : null}
          </button>
        ))}
      </div>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_310px]">
        <div>
          <SectionHeading
            title={selectedDay ? `Gatherings on ${dayLabel(selectedDay)}` : "Coming up"}
            description="A few good reasons to step away from the ordinary."
          />
          {loading ? (
            <div className="space-y-4" aria-busy="true" aria-label="Loading gatherings">
              {[0, 1, 2].map((index) => (
                <div key={index} className="flex animate-pulse gap-4 rounded-[22px] border border-line bg-surface p-4">
                  <div className="h-28 w-40 shrink-0 rounded-2xl bg-surface-soft" />
                  <div className="flex-1 space-y-3 py-2">
                    <div className="h-3 w-1/4 rounded-full bg-surface-soft" />
                    <div className="h-5 w-2/3 rounded-full bg-surface-soft" />
                    <div className="h-3 w-1/2 rounded-full bg-surface-soft" />
                  </div>
                </div>
              ))}
            </div>
          ) : failed ? (
            <div className="rounded-[22px] border border-line bg-surface p-8 text-center">
              <p className="font-display text-lg font-semibold text-ink">The calendar could not be loaded.</p>
              <p className="mt-1 text-sm text-ink-muted">Your connection may have dropped for a moment.</p>
              <button
                type="button"
                onClick={reload}
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-canvas px-4 text-sm font-semibold text-ink transition hover:border-sage/50"
              >
                Try again
              </button>
            </div>
          ) : (
            <>
              {pastOnly ? (
                <p className="mb-4 rounded-2xl border border-line bg-surface-soft px-4 py-3 text-xs leading-5 text-ink-soft">
                  No upcoming gatherings are listed yet, so the recent calendar is shown instead.
                </p>
              ) : null}
              {visibleEvents.length ? (
                <div className="space-y-4">
                  {visibleEvents.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      saved={saved.includes(event.id)}
                      onSave={() => toggleSaved(event.id)}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-[22px] border border-dashed border-line bg-surface p-8 text-center text-sm text-ink-muted">
                  No gatherings match that filter yet.
                </div>
              )}
            </>
          )}
          {filteredEvents.length > 3 ? (
            <button
              type="button"
              onClick={() => setShowAll((current) => !current)}
              className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface text-sm font-semibold text-ink-soft transition hover:border-gold/60 hover:text-ink"
            >
              {showAll ? "Show fewer events" : `Show all ${filteredEvents.length} events`}
              <ChevronRight size={16} className={showAll ? "rotate-90" : ""} />
            </button>
          ) : null}
        </div>

        <aside className="h-fit rounded-[24px] bg-gold-soft p-5 sm:p-6">
          <span className="grid size-10 place-items-center rounded-xl bg-gold text-ink">
            <Bell size={18} />
          </span>
          <h2 className="mt-5 font-display text-[26px] font-semibold">Never miss the moment.</h2>
          <p className="mt-2 text-sm leading-6 text-ink-soft">
            Get a gentle reminder when a saved event begins or a followed church goes live.
          </p>
          <div className="mt-5 space-y-2">
            <label className="flex items-center justify-between rounded-2xl bg-surface/70 p-3 text-sm font-semibold">
              <span>1 hour before</span>
              <input
                type="checkbox"
                checked={reminders.hourBefore}
                onChange={(event) => setReminders({ ...reminders, hourBefore: event.target.checked })}
                className="accent-[#49624c]"
              />
            </label>
            <label className="flex items-center justify-between rounded-2xl bg-surface/70 p-3 text-sm font-semibold">
              <span>When it goes live</span>
              <input
                type="checkbox"
                checked={reminders.whenLive}
                onChange={(event) => setReminders({ ...reminders, whenLive: event.target.checked })}
                className="accent-[#49624c]"
              />
            </label>
          </div>
          <button
            type="button"
            onClick={() => setRemindersOpen(true)}
            className="mt-5 h-11 w-full rounded-xl bg-ink-fill text-sm font-bold text-white transition hover:bg-sage"
          >
            Notification settings
          </button>
          <p className="mt-3 text-[11px] leading-5 text-ink-soft/80">Saved on this device. Open the settings to choose push reminders.</p>
        </aside>
      </section>

      <section className="mt-12">
        <SectionHeading eyebrow="Create your own rhythm" title="There is more than one way to belong." />
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-[22px] border border-line bg-surface p-5 shadow-soft">
            <span className="grid size-10 place-items-center rounded-xl bg-sage-soft text-sage">
              <UsersRound size={18} />
            </span>
            <h3 className="mt-5 font-display text-[22px] font-semibold">For families</h3>
            <p className="mt-2 text-sm leading-6 text-ink-muted">Find welcoming activities where every age can take part.</p>
          </div>
          <div className="rounded-[22px] border border-line bg-surface p-5 shadow-soft">
            <span className="grid size-10 place-items-center rounded-xl bg-terracotta-soft text-terracotta">
              <Sparkles size={18} />
            </span>
            <h3 className="mt-5 font-display text-[22px] font-semibold">For your calling</h3>
            <p className="mt-2 text-sm leading-6 text-ink-muted">Discover gatherings that help you practice faith in the ordinary.</p>
          </div>
          <div className="rounded-[22px] border border-line bg-surface p-5 shadow-soft">
            <span className="grid size-10 place-items-center rounded-xl bg-gold-soft text-gold">
              <CalendarDays size={18} />
            </span>
            <h3 className="mt-5 font-display text-[22px] font-semibold">For your calendar</h3>
            <p className="mt-2 text-sm leading-6 text-ink-muted">Save the moments you want to carry with you.</p>
          </div>
        </div>
      </section>

      <EventComposer open={createOpen} onClose={() => setCreateOpen(false)} onCreated={reload} />
      <RemindersModal open={remindersOpen} onClose={() => setRemindersOpen(false)} />
    </div>
  );
}

function EventCard({ event, saved, onSave }: { event: EventItem; saved: boolean; onSave: () => void }) {
  return (
    <article className="group flex flex-col gap-4 rounded-[22px] border border-line bg-surface p-4 shadow-soft transition hover:-translate-y-0.5 sm:flex-row sm:items-center sm:p-5">
      <div className="relative h-36 overflow-hidden rounded-2xl sm:h-28 sm:w-40 sm:shrink-0">
        <Image
          src={imgSrc(event.image, "/images/community.jpg")}
          alt=""
          fill
          sizes="(max-width: 640px) 100vw, 160px"
          className="object-cover warm-image transition duration-500 group-hover:scale-105"
        />
        <div className="absolute left-2 top-2 rounded-lg bg-surface/90 px-2 py-1 text-center">
          <span className="block font-display text-lg font-semibold leading-none text-ink">{event.day}</span>
          <span className="block text-[9px] font-bold tracking-[0.12em] text-terracotta">{event.month}</span>
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-sage">{event.category}</span>
          {event.live ? (
            <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-terracotta">
              <span className="size-1.5 rounded-full bg-terracotta" /> Live
            </span>
          ) : null}
        </div>
        <h3 className="mt-1 font-display text-[22px] font-semibold tracking-[-0.02em]">{event.title}</h3>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
          <span className="flex items-center gap-1">
            <Clock3 size={13} /> {event.time}
          </span>
          <span className="flex items-center gap-1">
            <MapPin size={13} /> {event.place}
          </span>
        </div>
      </div>
      <div className="flex shrink-0 gap-2 sm:flex-col">
        <button
          type="button"
          onClick={onSave}
          className={`grid size-10 place-items-center rounded-xl border transition ${
            saved ? "border-sage bg-sage-soft text-sage" : "border-line text-ink-muted hover:border-sage hover:text-sage"
          }`}
          aria-label={saved ? "Remove reminder" : "Save event"}
          aria-pressed={saved}
        >
          {saved ? <Check size={17} /> : <CalendarDays size={17} />}
        </button>
        <Link
          href="/live"
          className="grid size-10 place-items-center rounded-xl bg-ink-fill text-white transition hover:bg-sage"
          aria-label="View event"
        >
          <ChevronRight size={16} />
        </Link>
      </div>
    </article>
  );
}

/**
 * The "Add an event" dialog.
 *
 * Publishing is an editor action on the API, so this is honest about who may
 * do it: a signed-out reader is invited to sign in, a member is pointed at the
 * church team, and an editor gets the form. It never pretends a submission was
 * accepted when the server would refuse it.
 */
function EventComposer({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => void }) {
  const session = useSession();
  const [form, setForm] = useState({ title: "", category: "Worship", place: "", startsAt: "", description: "", isOnline: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, open]);

  if (!open) return null;

  const signedIn = session.status === "signed-in";
  const role = session.user?.role ?? "member";
  const canPublish = role === "editor" || role === "admin";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const startsAt = new Date(form.startsAt);
      if (Number.isNaN(startsAt.getTime())) {
        setError("Choose a valid date and time.");
        return;
      }
      const res = await authedFetch("/api/events", {
        method: "POST",
        body: JSON.stringify({
          title: form.title.trim(),
          category: form.category,
          place: form.place.trim(),
          startsAt: startsAt.toISOString(),
          description: form.description.trim() || undefined,
          isOnline: form.isOnline,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        throw new Error(body?.error?.message ?? `The event could not be published (${res.status}).`);
      }
      setForm({ title: "", category: "Worship", place: "", startsAt: "", description: "", isOnline: false });
      onCreated();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The event could not be published.");
    } finally {
      setBusy(false);
    }
  }

  const fieldClass =
    "h-12 w-full rounded-xl border border-line bg-canvas px-3.5 text-sm text-ink outline-none transition placeholder:text-ink-muted/60 focus:border-gold/60 focus:ring-4 focus:ring-gold/10";

  return (
    <div
      className="fixed inset-0 z-[90] grid place-items-center bg-ink-fill/55 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-composer-title"
        onClick={(event) => event.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[26px] border border-line bg-surface p-6 shadow-soft sm:p-7"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold">The community calendar</p>
            <h2 id="event-composer-title" className="mt-1.5 font-display text-[27px] font-semibold">
              Add a gathering
            </h2>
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

        {session.status === "unknown" ? (
          <p className="mt-6 flex items-center gap-2 text-sm text-ink-muted">
            <Loader2 size={16} className="animate-spin" /> Checking your account…
          </p>
        ) : !signedIn ? (
          <div className="mt-5 rounded-2xl bg-surface-soft p-4">
            <p className="text-sm leading-6 text-ink-soft">
              Sign in to save gatherings and get reminders. Events themselves are published by the church team.
            </p>
            <Link
              href="/signin"
              className="mt-3 inline-flex h-10 items-center rounded-xl bg-ink-fill px-4 text-sm font-semibold text-white transition hover:bg-sage"
            >
              Sign in
            </Link>
          </div>
        ) : !canPublish ? (
          <div className="mt-5 rounded-2xl bg-surface-soft p-4">
            <p className="text-sm leading-6 text-ink-soft">
              Only church editors and administrators can publish events. If your church has a gathering to share, connect with
              its team and they can add it here.
            </p>
            <Link
              href="/churches"
              className="mt-3 inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:border-sage/50"
            >
              <MapPin size={15} /> Find your church
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-3">
            <label className="block">
              <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-ink-muted">Title</span>
              <input
                required
                maxLength={200}
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                placeholder="Sabbath concert, prayer night…"
                className={fieldClass}
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-ink-muted">Category</span>
                <select
                  value={form.category}
                  onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
                  className={fieldClass}
                >
                  {["Worship", "Prayer", "Youth", "Concert", "Bible study", "Conference", "Online", "Community"].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-ink-muted">Starts</span>
                <input
                  required
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(event) => setForm((current) => ({ ...current, startsAt: event.target.value }))}
                  className={fieldClass}
                />
              </label>
            </div>
            <label className="block">
              <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-ink-muted">Place</span>
              <input
                value={form.place}
                onChange={(event) => setForm((current) => ({ ...current, place: event.target.value }))}
                placeholder="Nairobi Central SDA, or Online"
                className={fieldClass}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                A short description
              </span>
              <textarea
                rows={3}
                value={form.description}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                placeholder="What should someone expect?"
                className="w-full resize-none rounded-xl border border-line bg-canvas px-3.5 py-3 text-sm leading-6 text-ink outline-none transition placeholder:text-ink-muted/60 focus:border-gold/60 focus:ring-4 focus:ring-gold/10"
              />
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold text-ink-soft">
              <input
                type="checkbox"
                checked={form.isOnline}
                onChange={(event) => setForm((current) => ({ ...current, isOnline: event.target.checked }))}
                className="accent-[#49624c]"
              />
              This gathering is online
            </label>
            {error ? <p className="rounded-xl bg-terracotta-soft px-3 py-2 text-xs font-semibold text-terracotta">{error}</p> : null}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="h-11 flex-1 rounded-xl border border-line bg-canvas text-sm font-semibold text-ink transition hover:border-sage/50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy || !form.title.trim() || !form.startsAt}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-ink-fill text-sm font-bold text-white transition hover:bg-sage disabled:opacity-45"
              >
                {busy ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />} Publish event
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
