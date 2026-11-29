
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Clock,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  Search,
  Star,
  LocateFixed,
} from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { GlassPanel } from "@/components/glass-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  apiNearbyFacilities,
  type Facility,
} from "@/lib/api-extra";
import { cn } from "@/lib/healthUtils";

export const Route = createFileRoute("/nearby")({
  head: () => ({
    meta: [
      { title: "Nearby Hospitals, Clinics & Pharmacies — LifeGuard AI" },
      {
        name: "description",
        content:
          "Find nearby hospitals, clinics, pharmacies and diagnostic centres.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: NearbyPage,
});

const FILTERS = [
  { value: "all", label: "All" },
  { value: "hospital", label: "Hospitals" },
  { value: "clinic", label: "Clinics" },
  { value: "pharmacy", label: "Pharmacies" },
  { value: "diagnostic", label: "Diagnostics" },
] as const;

type SearchTarget =
  | { type: "place"; value: string }
  | { type: "gps"; lat: number; lon: number }
  | null;

type CachedResults = {
  expiresAt: number;
  data: Facility[];
};

// Keep recent results in memory for five minutes.
const nearbyCache = new Map<string, CachedResults>();
const CACHE_DURATION = 5 * 60 * 1000;

function getCacheKey(target: Exclude<SearchTarget, null>) {
  if (target.type === "place") {
    return `place:${target.value.trim().toLowerCase()}`;
  }

  // Round coordinates slightly so small GPS variations
  // do not create unnecessary separate cache entries.
  return `gps:${target.lat.toFixed(3)},${target.lon.toFixed(3)}`;
}

function getCachedResults(key: string): Facility[] | null {
  const cached = nearbyCache.get(key);

  if (!cached) return null;

  if (Date.now() > cached.expiresAt) {
    nearbyCache.delete(key);
    return null;
  }

  return cached.data;
}

function saveCachedResults(key: string, data: Facility[]) {
  nearbyCache.set(key, {
    expiresAt: Date.now() + CACHE_DURATION,
    data,
  });

  // Keep the cache from growing indefinitely.
  if (nearbyCache.size > 50) {
    const oldestKey = nearbyCache.keys().next().value;

    if (oldestKey) {
      nearbyCache.delete(oldestKey);
    }
  }
}

function NearbyPage() {
  const [query, setQuery] = useState("");
  const [searchTarget, setSearchTarget] =
    useState<SearchTarget>(null);

  const [kind, setKind] =
    useState<(typeof FILTERS)[number]["value"]>("all");

  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [resultLocation, setResultLocation] = useState("");

  useEffect(() => {
    if (!searchTarget) return;

    let active = true;
    const controller = new AbortController();

    const cacheKey = getCacheKey(searchTarget);
    const cached = getCachedResults(cacheKey);

    async function loadFacilities() {
      setError("");

      // Show cached results immediately.
      if (cached !== null && refreshKey === 0) {
        setFacilities(cached);
        setLoading(false);
        return;
      }

      setLoading(true);

      // Do not clear previous results.
      // This avoids showing an empty screen during refresh.

      try {
        const location =
          searchTarget.type === "place"
            ? searchTarget.value
            : {
                lat: searchTarget.lat,
                lon: searchTarget.lon,
              };

        const data = await apiNearbyFacilities(location, {
          signal: controller.signal,
        });

        if (!active) return;

        setFacilities(data);
        saveCachedResults(cacheKey, data);
      } catch (err) {
        if (!active) return;

        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          "Nearby healthcare facilities could not be loaded. Please try again."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadFacilities();

    return () => {
      active = false;
      controller.abort();
    };
  }, [searchTarget, refreshKey]);

  const visible = useMemo(
    () =>
      kind === "all"
        ? facilities
        : facilities.filter(
            (facility) => facility.kind === kind
          ),
    [facilities, kind]
  );

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const place = query.trim();

    if (place.length < 2) {
      setError("Enter a city or location with at least 2 characters.");
      return;
    }

    setError("");
    setResultLocation(place);

    setRefreshKey(0);

    setSearchTarget({
      type: "place",
      value: place,
    });
  }

  function findCurrentLocation() {
    if (!navigator.geolocation) {
      setError("Your browser does not support location detection.");
      return;
    }

    setLocating(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;

        setQuery("Current location");
        setResultLocation("Your current location");
        setRefreshKey(0);

        setSearchTarget({
          type: "gps",
          lat,
          lon,
        });

        setLocating(false);
      },
      (geoError) => {
        setLocating(false);

        if (geoError.code === geoError.PERMISSION_DENIED) {
          setError(
            "Location permission was denied. Please allow location access or enter your city manually."
          );
        } else if (geoError.code === geoError.TIMEOUT) {
          setError(
            "Location detection timed out. Please try again or enter your city."
          );
        } else {
          setError(
            "Unable to detect your location. Please enter your city manually."
          );
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 60000,
      }
    );
  }

  function retrySearch() {
    if (!searchTarget) return;

    // Remove old cached results so retry requests fresh data.
    nearbyCache.delete(getCacheKey(searchTarget));

    setError("");
    setRefreshKey((value) => value + 1);
  }

  const hasResults = visible.length > 0;

  return (
    <AppShell
      title="Nearby healthcare services"
      description="Find hospitals, clinics, pharmacies and diagnostic centres near you."
    >
      <div className="space-y-6">

        {/* SEARCH PANEL */}
        <GlassPanel className="p-5 sm:p-6">
          <form onSubmit={handleSearch}>
            <label
              htmlFor="nearby-location"
              className="mb-2 block text-sm font-medium"
            >
              Enter a city or location
            </label>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                  id="nearby-location"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="For example, Bengaluru"
                  className="pl-9"
                  aria-label="Search location"
                />
              </div>

              <Button
                type="submit"
                disabled={query.trim().length < 2}
                className="rounded-xl"
              >
                <Search className="size-4" />
                Search
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={findCurrentLocation}
                disabled={locating}
                className="rounded-xl"
              >
                {locating ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <LocateFixed className="size-4" />
                )}
                My Location
              </Button>
            </div>
          </form>

          {/* CATEGORY FILTERS */}
          <div className="mt-4 flex flex-wrap gap-2">
            {FILTERS.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => setKind(filter.value)}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                  kind === filter.value
                    ? "border-primary/40 bg-primary/12 text-primary"
                    : "border-border/70 bg-background/40 text-muted-foreground hover:text-foreground"
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </GlassPanel>

        {/* LOADING INDICATOR */}
        {loading && (
          <GlassPanel className="p-4">
            <div className="flex items-center gap-3">
              <Loader2 className="size-5 animate-spin text-primary" />

              <div>
                <p className="text-sm font-semibold">
                  Finding healthcare services...
                </p>

                <p className="text-xs text-muted-foreground">
                  Searching nearby hospitals, clinics, pharmacies and diagnostics.
                </p>
              </div>
            </div>
          </GlassPanel>
        )}

        {/* ERROR MESSAGE */}
        {error && (
          <GlassPanel className="p-6 text-center">
            <p className="text-sm text-destructive">{error}</p>

            {searchTarget && (
              <Button
                type="button"
                variant="outline"
                className="mt-4"
                onClick={retrySearch}
              >
                Try again
              </Button>
            )}
          </GlassPanel>
        )}

        {/* INITIAL MESSAGE */}
        {!searchTarget && !loading && !error && (
          <GlassPanel className="p-10 text-center text-muted-foreground">
            <MapPin className="mx-auto size-9" />

            <p className="mt-3 font-semibold text-foreground">
              Find healthcare services near you
            </p>

            <p className="mt-2 text-sm">
              Enter a city or use My Location to find nearby hospitals,
              clinics, pharmacies and diagnostic centres.
            </p>
          </GlassPanel>
        )}

        {/* RESULTS */}
        {searchTarget && hasResults && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold">
                  Healthcare facilities
                </h2>

                <p className="text-sm text-muted-foreground">
                  {resultLocation} · {visible.length} result
                  {visible.length === 1 ? "" : "s"}
                </p>
              </div>

              {loading && (
                <span className="text-xs text-muted-foreground">
                  Updating results...
                </span>
              )}
            </div>

            <ul className="grid gap-4 lg:grid-cols-2">
              {visible.map((facility) => {
                const hasPhone =
                  facility.phone &&
                  facility.phone !== "Not Available" &&
                  facility.phone.replace(/\D/g, "").length >= 7;

                return (
                  <li key={facility.id}>
                    <GlassPanel className="h-full p-6" interactive>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-lg font-bold">
                            {facility.name}
                          </h3>

                          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                            <MapPin className="size-3.5 shrink-0" />
                            {facility.address}
                          </p>
                        </div>

                        <span className="shrink-0 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold capitalize text-primary">
                          {facility.kind}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2 text-xs">
                        <span className="rounded-lg bg-muted/60 px-2.5 py-1 font-semibold">
                          {facility.distanceKm} km away
                        </span>

                        {typeof facility.rating === "number" && (
                          <span className="flex items-center gap-1 rounded-lg bg-muted/60 px-2.5 py-1 font-semibold">
                            <Star className="size-3" />
                            {facility.rating}
                          </span>
                        )}

                        <span className="flex items-center gap-1 rounded-lg bg-muted/60 px-2.5 py-1 font-semibold">
                          <Clock className="size-3" />
                          {facility.open24h
                            ? "Open 24 h"
                            : "Hours not confirmed"}
                        </span>
                      </div>

                      <div className="mt-5 grid grid-cols-2 gap-2">
                        {hasPhone ? (
                          <a
                            href={`tel:${facility.phone.replace(/[^\d+]/g, "")}`}
                          >
                            <Button
                              variant="outline"
                              className="w-full rounded-xl"
                            >
                              <Phone className="size-4" />
                              Call
                            </Button>
                          </a>
                        ) : (
                          <Button
                            variant="outline"
                            className="w-full rounded-xl"
                            disabled
                          >
                            <Phone className="size-4" />
                            No phone
                          </Button>
                        )}

                        <a
                          href={
                            facility.latitude != null &&
                            facility.longitude != null
                              ? `https://www.google.com/maps/dir/?api=1&destination=${facility.latitude},${facility.longitude}`
                              : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${facility.name} ${facility.address}`)}`
                          }
                          target="_blank"
                          rel="noreferrer noopener"
                        >
                          <Button className="w-full rounded-xl bg-brand text-primary-foreground hover:opacity-90">
                            <Navigation className="size-4" />
                            Navigate
                          </Button>
                        </a>
                      </div>
                    </GlassPanel>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {/* EMPTY RESULTS */}
        {searchTarget &&
          !loading &&
          !error &&
          !hasResults && (
            <GlassPanel className="p-10 text-center text-muted-foreground">
              <MapPin className="mx-auto size-9" />

              <p className="mt-3 font-semibold text-foreground">
                No facilities found
              </p>

              <p className="mt-2 text-sm">
                No healthcare facilities were found for this location
                and category. Try another nearby area.
              </p>
            </GlassPanel>
          )}
      </div>
    </AppShell>
  );
}
