type ReverseGeocodeResult = { name?: string; display_name?: string; address?: Record<string, string> };

let requestQueue: Promise<void> = Promise.resolve();
let lastRequestAt = 0;

async function fetchGeocode(url: URL) {
  const request = requestQueue.then(async () => {
    const delay = Math.max(0, 1100 - (Date.now() - lastRequestAt));
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    lastRequestAt = Date.now();
    return fetch(url, {
      headers: { "User-Agent": "WorksphereHRMS/1.0 (attendance reverse geocoding)" },
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 0 },
    });
  });
  requestQueue = request.then(() => undefined, () => undefined);
  return request;
}

export async function reverseGeocode(latitude: number, longitude: number) {
  try {
    const endpoint = process.env.REVERSE_GEOCODE_URL || "https://nominatim.openstreetmap.org/reverse";
    const url = new URL(endpoint);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("lat", String(latitude));
    url.searchParams.set("lon", String(longitude));
    url.searchParams.set("zoom", "18");
    url.searchParams.set("addressdetails", "1");
    const response = await fetchGeocode(url);
    if (!response.ok) return {};
    const result = await response.json() as ReverseGeocodeResult;
    const address = result.address || {};
    const landmark = result.name || address.amenity || address.shop || address.tourism || address.leisure || address.building || undefined;
    return {
      name: result.display_name || landmark,
      landmark,
    };
  } catch {
    // Geocoding is best-effort; GPS coordinates remain the source of truth.
    return {};
  }
}
