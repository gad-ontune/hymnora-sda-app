"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Circle, MapContainer, Marker, Popup, ScaleControl, TileLayer, ZoomControl, useMap } from "react-leaflet";
import { divIcon, latLngBounds, type Marker as LeafletMarker } from "leaflet";
import { Crosshair, Locate, MapPin, Maximize2, Navigation, TriangleAlert, X } from "lucide-react";
import "leaflet/dist/leaflet.css";
import {
  distanceKm,
  formatDistance,
  isValidCoordinate,
  radiusBounds,
  type LatLng,
  type SearchRadius,
} from "@/lib/geo";
import type { Church } from "@/lib/types";

type ChurchMapProps = {
  churches: Church[];
  centre: LatLng;
  radiusKm: SearchRadius;
  /** The reader's own position, once they have shared it. */
  myLocation: LatLng | null;
  selectedChurch: Church | null;
  /** `null` when the reader dismisses the map's preview card. */
  onSelectChurch: (church: Church | null) => void;
  /** False in "all registered churches" mode, where a radius circle would lie. */
  showRadius?: boolean;
  /** Omitted in fullscreen, where the Back button replaces it. */
  onOpenFullscreen?: () => void;
  className?: string;
};

/**
 * A real map, not a picture of one.
 *
 * Leaflet with OpenStreetMap tiles gives actual streets and terrain without an
 * API key, a script loader or a billing account — the Google Maps key this app
 * shipped with was a placeholder, so the old SVG grid could never become a real
 * map. Tiles are ordinary images, so no CORS configuration is needed; the
 * attribution is not optional and is rendered by Leaflet's control.
 */
export function ChurchMap({
  churches,
  centre,
  radiusKm,
  myLocation,
  selectedChurch,
  onSelectChurch,
  showRadius = true,
  onOpenFullscreen,
  className = "h-[320px] sm:h-[380px]",
}: ChurchMapProps) {
  const plotted = churches
    .map((church) => ({ church, point: { lat: church.latitude, lng: church.longitude } }))
    .filter((entry): entry is { church: Church; point: LatLng } => isValidCoordinate(entry.point));

  const myPoint = isValidCoordinate(myLocation) ? myLocation : null;
  // A manual "recenter" is just another reason to refit the map, so it joins the
  // same focus key rather than reaching into Leaflet from the button handler.
  const [recenterNonce, setRecenterNonce] = useState(0);
  // Tile failures are a real state of a real map, not an edge case: the app must
  // say so instead of showing a blank grid. A retry remounts the tile layer.
  const [tileError, setTileError] = useState(false);
  const [tileAttempt, setTileAttempt] = useState(0);
  // Primitives as a focus key: the page rebuilds `centre` on every render, and
  // refitting the map on each one would fight the reader's own panning.
  const focusKey = [
    centre.lat,
    centre.lng,
    myPoint?.lat ?? "",
    myPoint?.lng ?? "",
    radiusKm,
    showRadius,
    recenterNonce,
    plotted.map((entry) => entry.church.id).join(","),
  ].join("|");

  return (
    <div
      role="region"
      aria-label="Interactive church map"
      className={`church-map relative isolate overflow-hidden rounded-[24px] border border-line bg-surface shadow-soft ${className}`}
    >
      <MapContainer
        className="size-full"
        center={[centre.lat, centre.lng]}
        zoom={myPoint ? 12 : 6}
        zoomControl={false}
        scrollWheelZoom
        worldCopyJump
        minZoom={2}
        maxZoom={19}
      >
        <TileLayer
          key={tileAttempt}
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          maxZoom={19}
          eventHandlers={{ tileerror: () => setTileError(true) }}
        />

        {myPoint && showRadius ? (
          <Circle
            center={[myPoint.lat, myPoint.lng]}
            radius={radiusKm * 1000}
            pathOptions={{
              color: "var(--sage)",
              weight: 2,
              dashArray: "7 7",
              fillColor: "var(--sage)",
              fillOpacity: 0.08,
            }}
          />
        ) : null}

        {myPoint ? (
          // Above even a selected church pin: the two often share a coordinate
          // (a church registered at the reader's own position), and a reader
          // must still be able to tap the "you are here" marker.
          <Marker position={[myPoint.lat, myPoint.lng]} icon={locationIcon()} zIndexOffset={2000}>
            <Popup className="church-popup" closeButton={false} minWidth={150}>
              <PopupCard title="You are here" subtitle="Searching from this position" />
            </Popup>
          </Marker>
        ) : null}

        {plotted.map(({ church, point }) => (
          <ChurchPin
            key={church.id}
            church={church}
            point={point}
            from={myPoint}
            selected={selectedChurch?.id === church.id}
            onSelect={onSelectChurch}
          />
        ))}

        <SelectionSync selectedId={selectedChurch?.id ?? null} />
        <MapFocus
          focusKey={focusKey}
          centre={centre}
          myLocation={myPoint}
          churches={plotted.map((entry) => entry.point)}
          radiusKm={radiusKm}
          showRadius={showRadius}
        />
        <InvalidateSize />
        <ZoomControl position="bottomright" />
        <ScaleControl position="bottomleft" imperial={false} />
      </MapContainer>

      {tileError ? (
        <div className="absolute inset-0 z-[1100] grid place-items-center bg-canvas/70 px-6 backdrop-blur-sm">
          <div className="max-w-[19rem] rounded-2xl border border-line bg-surface p-5 text-center shadow-soft">
            <TriangleAlert size={20} className="mx-auto text-terracotta" />
            <p className="mt-2 text-sm font-semibold text-ink">Street tiles did not load</p>
            <p className="mt-1 text-xs leading-5 text-ink-muted">The churches are still listed beside the map. Check your connection and try again.</p>
            <button
              type="button"
              onClick={() => {
                setTileError(false);
                setTileAttempt((attempt) => attempt + 1);
              }}
              className="mt-3 inline-flex h-9 items-center rounded-xl border border-line bg-canvas px-3 text-xs font-semibold text-ink transition hover:border-sage/50"
            >
              Retry tiles
            </button>
          </div>
        </div>
      ) : null}

      {plotted.length === 0 ? (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-[1100] flex -translate-y-1/2 justify-center px-6">
          <span className="inline-flex max-w-[18rem] flex-col items-center gap-2 rounded-2xl border border-line bg-surface/95 px-5 py-4 text-center text-sm text-ink-muted shadow-soft backdrop-blur">
            <MapPin size={17} className="text-sage" />
            No registered churches in this range. Widen the search or choose “All churches”.
          </span>
        </div>
      ) : null}

      <div className="pointer-events-none absolute inset-x-0 top-0 z-[1100] flex items-start justify-between gap-3 p-3">
        <div className="pointer-events-auto rounded-xl border border-line bg-surface/95 px-3 py-2 shadow-soft backdrop-blur">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-gold">Church map</p>
          <p className="mt-0.5 text-xs font-semibold text-ink">
            {plotted.length} {plotted.length === 1 ? "church" : "churches"} plotted
          </p>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRecenterNonce((nonce) => nonce + 1)}
            aria-label="Recenter map on the search area"
            title="Recenter map"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface/95 px-3 text-xs font-semibold text-ink shadow-soft backdrop-blur transition hover:border-sage/50"
          >
            <Crosshair size={14} /> <span className="hidden sm:inline">Recenter</span>
          </button>
          {onOpenFullscreen ? (
            <button
              type="button"
              onClick={onOpenFullscreen}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface/95 px-3 text-xs font-semibold text-ink shadow-soft backdrop-blur transition hover:border-sage/50"
            >
              <Maximize2 size={14} /> Open map
            </button>
          ) : null}
        </div>
      </div>

      {/* Clear of the scale control Leaflet pins to the bottom-left corner. */}
      <p className="pointer-events-none absolute bottom-9 left-3 z-[1100] max-w-[15rem] rounded-xl border border-line bg-surface/95 px-3 py-2 text-[11px] leading-4 text-ink-muted shadow-soft backdrop-blur">
        <Locate size={12} className="mr-1 inline text-sage" />
        {myPoint
          ? showRadius
            ? `Search area · ${radiusKm} km radius`
            : "All registered churches · nearest first"
          : "Drag to explore · tap a pin for details"}
      </p>
    </div>
  );
}

/** The HTML Leaflet puts inside a divIcon marker. Kept as markup, not React. */
function pinIcon(selected: boolean) {
  return divIcon({
    className: "church-pin",
    html: `<span class="church-pin__dot${selected ? " church-pin__dot--selected" : ""}">${selected ? "✓" : ""}</span>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -16],
  });
}

function locationIcon() {
  return divIcon({
    className: "church-you",
    html: '<span class="church-you__ping"></span><span class="church-you__dot"></span>',
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -12],
  });
}

function ChurchPin({
  church,
  point,
  from,
  selected,
  onSelect,
}: {
  church: Church;
  point: LatLng;
  from: LatLng | null;
  selected: boolean;
  onSelect: (church: Church) => void;
}) {
  const markerRef = useRef<LeafletMarker | null>(null);
  useEffect(() => {
    if (selected) markerRef.current?.openPopup();
  }, [selected]);

  const subtitle = [church.location, from ? formatDistance(distanceKm(from, point)) : null]
    .filter(Boolean)
    .join(" · ");

  // Directions when we know where the reader is, otherwise just the pin's own
  // page. Both are ordinary OpenStreetMap links, so no extra key or service.
  const mapLink = from
    ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${from.lat}%2C${from.lng}%3B${point.lat}%2C${point.lng}`
    : `https://www.openstreetmap.org/?mlat=${point.lat}&mlon=${point.lng}#map=16/${point.lat}/${point.lng}`;

  return (
    <Marker
      ref={markerRef}
      position={[point.lat, point.lng]}
      icon={pinIcon(selected)}
      zIndexOffset={selected ? 1000 : 0}
      eventHandlers={{ click: () => onSelect(church) }}
    >
      <Popup className="church-popup" closeButton={false} minWidth={200} maxWidth={260}>
        <PopupCard
          title={church.name}
          subtitle={subtitle}
          detail={church.service}
          href={mapLink}
          hrefLabel={from ? "Directions from you" : "Open in OpenStreetMap"}
          onClose={() => markerRef.current?.closePopup()}
        />
      </Popup>
    </Marker>
  );
}

function PopupCard({
  title,
  subtitle,
  detail,
  href,
  hrefLabel,
  onClose,
}: {
  title: string;
  subtitle?: string | null;
  detail?: string | null;
  href?: string | null;
  hrefLabel?: string;
  onClose?: () => void;
}) {
  return (
    <div className="min-w-[180px]">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-display text-sm font-semibold text-ink">{title}</p>
          {subtitle ? (
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-muted">
              <MapPin size={11} className="shrink-0 text-sage" /> {subtitle}
            </p>
          ) : null}
        </div>
        {onClose ? (
          <button
            type="button"
            aria-label="Close church preview"
            onClick={onClose}
            className="grid size-6 shrink-0 place-items-center rounded-lg text-ink-muted transition hover:bg-surface-soft hover:text-ink"
          >
            <X size={13} />
          </button>
        ) : null}
      </div>
      {detail ? <p className="mt-2 border-t border-line pt-2 text-[11px] font-semibold text-ink-soft">{detail}</p> : null}
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noreferrer noopener"
          className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-sage transition hover:text-gold"
        >
          <Navigation size={11} /> {hrefLabel ?? "Open in OpenStreetMap"}
        </a>
      ) : null}
    </div>
  );
}

/** Keeps the map's popups in step with the selection in the side panel. */
function SelectionSync({ selectedId }: { selectedId: string | null }) {
  const map = useMap();
  useEffect(() => {
    if (!selectedId) map.closePopup();
  }, [selectedId, map]);
  return null;
}

/**
 * Frames the search honestly: a real radius circle when one was chosen, the
 * extent of the returned churches in "all churches" mode, and a country-level
 * view before the reader shares a position.
 */
function MapFocus({
  focusKey,
  centre,
  myLocation,
  churches,
  radiusKm,
  showRadius,
}: {
  focusKey: string;
  centre: LatLng;
  myLocation: LatLng | null;
  churches: LatLng[];
  radiusKm: SearchRadius;
  showRadius: boolean;
}) {
  const map = useMap();
  // A new array is built on every render; the key says whether the *search*
  // actually changed. Refitting on unrelated renders would fight the reader's
  // own panning, so only the first effect for a given key touches the view.
  const fittedKey = useRef("");

  useEffect(() => {
    if (fittedKey.current === focusKey) return;
    fittedKey.current = focusKey;
    if (myLocation && showRadius) {
      const box = radiusBounds(myLocation, radiusKm);
      map.fitBounds(
        latLngBounds([
          [box.south, box.west],
          [box.north, box.east],
        ]),
        { padding: [36, 36], maxZoom: 16 },
      );
    } else if (churches.length > 0) {
      map.fitBounds(
        latLngBounds(churches.map((point) => [point.lat, point.lng] as [number, number])),
        { padding: [48, 48], maxZoom: 15 },
      );
    } else {
      map.setView([centre.lat, centre.lng], 6);
    }
  }, [centre, churches, focusKey, map, myLocation, radiusKm, showRadius]);

  return null;
}

/** The container changes size when the map view or fullscreen opens. */
function InvalidateSize() {
  const map = useMap();
  useEffect(() => {
    const node = map.getContainer();
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(node);
    return () => observer.disconnect();
  }, [map]);
  return null;
}

/** The same map at full height, with a Back button that returns to the page. */
export function ChurchMapFullscreen({
  churches,
  centre,
  radiusKm,
  myLocation,
  selectedChurch,
  onSelectChurch,
  showRadius,
  onBack,
}: Omit<ChurchMapProps, "onOpenFullscreen" | "className"> & { onBack: () => void }) {
  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-canvas">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-canvas px-4 text-sm font-semibold text-ink transition hover:border-sage/50"
        >
          <X size={16} /> Back
        </button>
        <p className="min-w-0 flex-1 truncate text-center text-sm font-semibold text-ink">
          {selectedChurch ? selectedChurch.name : radiusKm === 20_000 ? "All registered churches" : `Within ${radiusKm} km`}
        </p>
        <span className="w-[5.5rem]" />
      </div>
      <div className="min-h-0 flex-1">
        <ChurchMap
          churches={churches}
          centre={centre}
          radiusKm={radiusKm}
          myLocation={myLocation}
          selectedChurch={selectedChurch}
          onSelectChurch={onSelectChurch}
          showRadius={showRadius}
          className="h-full rounded-none border-0 shadow-none"
        />
      </div>
    </div>
  );
}

/** Kept for callers that render a control beside the map. */
export function MapControl({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="grid size-8 place-items-center rounded-lg text-ink-muted transition hover:bg-surface-soft hover:text-ink">
      {children}
    </button>
  );
}
