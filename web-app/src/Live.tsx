import { useState, useEffect, useRef } from "react";
import { supabase } from "./supabase";
import { getOpenStreetMapTiles } from "./map-tiles";
export function Position() {
  const [status, set] = useState("Location sharing is off.");
  const [sharing, toggle] = useState(
    sessionStorage.getItem("reportGPS") === "yes",
  );
  useEffect(() => {
    if (!sharing || !supabase) return;
    if (!navigator.geolocation) {
      set("Location unavailable");
      return;
    }
    let stop = false;
    const client = supabase;
    const send = () =>
      navigator.geolocation.getCurrentPosition(
        async ({ coords }) => {
          if (stop) return;
          const { error } = await client.rpc("report_position", {
            lat: coords.latitude,
            lon: coords.longitude,
          });
          if (!stop)
            set(
              error
                ? "Position was not saved. Check provider approval."
                : "Last shared at " + new Date().toLocaleTimeString(),
            );
        },
        () => {
          if (!stop)
            set("Location unavailable. Allow location access and retry.");
        },
        { timeout: 9000, maximumAge: 5000 },
      );
    send();
    const timer = setInterval(send, 15000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [sharing]);
  return (
    <div className="notice">
      <p>
        Share your location for dispatch and active jobs. Keep this screen open.
        Locations expire from matching after two minutes.
      </p>
      <button
        type="button"
        className="secondary-button"
        onClick={() => {
          sessionStorage.setItem("reportGPS", sharing ? "no" : "yes");
          set(sharing ? "Sharing stopped." : "Locating…");
          toggle(!sharing);
        }}
      >
        {sharing ? "Stop sharing" : "Share GPS"}
      </button>{" "}
      <span role="status">{status}</span>
    </div>
  );
}
export function LiveMap({ lat, lon }: { lat: number; lon: number }) {
  const tiles = getOpenStreetMapTiles(lat, lon);
  const x = ((lon + 180) / 360) * 16384,
    y =
      ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * 16384;
  return (
    <div className="map-preview">
      <div className="map-raster">
        <div
          className="map-tile-grid"
          style={{
            marginLeft: 128 - (x % 1) * 256,
            marginTop: 128 - (y % 1) * 256,
          }}
        >
          {tiles.map((t) => (
            <img
              key={t.x + "-" + t.y}
              alt=""
              src={
                "https://tile.openstreetmap.org/" +
                t.z +
                "/" +
                t.x +
                "/" +
                t.y +
                ".png"
              }
            />
          ))}
        </div>
        <span className="map-pin" />
      </div>
      <a
        className="map-credit"
        href={
          "https://www.openstreetmap.org/?mlat=" +
          lat +
          "&mlon=" +
          lon +
          "#map=15/" +
          lat +
          "/" +
          lon
        }
        target="_blank"
        rel="noreferrer"
      >
        Open map · © OpenStreetMap contributors
      </a>
    </div>
  );
}
type Contact = {
  name: string;
  phone: string;
  registration: string;
  lat: number | null;
  lon: number | null;
  updated: string;
  pickup_lat: number;
  pickup_lon: number;
  drop_lat: number | null;
  drop_lon: number | null;
};
export function Conversation({
  id,
  provider,
}: {
  id: string;
  provider: boolean;
}) {
  const [contact, show] = useState<Contact | null>(null),
    [messages, list] = useState<
      { id: number; sender: string; body: string; sent: string }[]
    >([]),
    [me, identify] = useState(""),
    [body, write] = useState(""),
    [notice, set] = useState("");
  useEffect(() => {
    let stop = false;
    const load = async () => {
      if (!supabase) return;
      const { data } = await supabase.auth.getSession();
      const [person, chat] = await Promise.all([
        supabase.rpc("job_contact", { j: id }),
        supabase
          .from("job_messages")
          .select("id,sender,body,sent")
          .eq("job", id)
          .order("id", { ascending: false })
          .limit(30),
      ]);
      if (stop) return;
      identify(data.session?.user.id ?? "");
      show(person.data);
      list(chat.data?.reverse() ?? []);
    };
    void load();
    const timer = setInterval(load, 5000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [id]);
  if (!contact) return <p>Waiting for job details…</p>;
  const lat = provider ? contact.pickup_lat : contact.lat,
    lon = provider ? contact.pickup_lon : contact.lon;
  return (
    <section>
      <b>
        {provider ? "Customer" : "Provider"} · {contact.name || "Assigned"} ·{" "}
        {contact.registration}
      </b>
      {contact.phone && /^\+91[6-9]\d{9}$/.test(contact.phone) && (
        <p>
          <a href={"tel:" + contact.phone}>Call {contact.phone}</a>
        </p>
      )}
      {lat != null && lon != null ? (
        <>
          <p>
            {provider
              ? "Pickup"
              : "Provider GPS · " +
                new Date(contact.updated).toLocaleTimeString()}
          </p>
          <LiveMap lat={lat} lon={lon} />
        </>
      ) : (
        <p>Waiting for fresh GPS.</p>
      )}
      {provider && contact.drop_lat != null && (
        <a
          target="_blank"
          rel="noreferrer"
          href={
            "https://www.google.com/maps/dir/?api=1&destination=" +
            contact.drop_lat +
            "," +
            contact.drop_lon
          }
        >
          Directions to destination
        </a>
      )}
      <h3>Job chat</h3>
      <div role="log">
        {messages.map((m) => (
          <p key={m.id}>
            <b>{m.sender === me ? "You" : contact.name || "Other party"}</b> ·{" "}
            {new Date(m.sent).toLocaleTimeString()} — {m.body}
          </p>
        ))}
      </div>
      <form
        className="request-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!supabase || !body.trim()) return;
          const { error } = await supabase
            .from("job_messages")
            .insert({ job: id, body: body.trim() });
          if (!error) write("");
          set(error ? "Message failed." : "Sent");
        }}
      >
        <label>
          Message
          <input
            value={body}
            maxLength={500}
            required
            onChange={(e) => write(e.target.value)}
          />
        </label>
        <button>Send message</button>
        {notice}
      </form>
    </section>
  );
}
type Place = {
  properties: Record<string, string>;
  geometry: { coordinates: [number, number] };
};
export function Lookup({
  label,
  choose,
}: {
  label: string;
  choose: (name: string, lat: number, lon: number) => void;
}) {
  const activeQuery = useRef(0);
  const [results, list] = useState<Place[]>([]),
    [status, set] = useState("");
  useEffect(() => {
    list([]);
    set("");
    activeQuery.current++;
  }, [label]);
  async function find() {
    const sequence = ++activeQuery.current;
    set("Searching…");
    list([]);
    try {
      const url = new URL("https://photon.komoot.io/api/");
      url.search = new URLSearchParams({
        q: label.trim(),
        bbox: "68,6,98,38",
        limit: "8",
        lang: "en",
      }).toString();
      let res: Response;
      try {
        res = await fetch("/api/places?q=" + encodeURIComponent(label.trim()), {
          signal: AbortSignal.timeout(8500),
        });
        if (
          !res.ok ||
          !res.headers.get("content-type")?.includes("application/json")
        )
          throw Error();
      } catch {
        res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      }
      if (!res.ok) throw Error();
      const places: Place[] = (await res.json()).features.filter(
        (p: Place) => p.properties.countrycode?.toUpperCase() === "IN",
      );
      if (sequence !== activeQuery.current) return;
      list(places);
      set(
        places.length
          ? "Select a result to move the pin."
          : "No match. Add a city or select a pin.",
      );
    } catch {
      if (sequence !== activeQuery.current) return;
      set("Lookup unavailable. Select a pin manually.");
    }
  }
  return (
    <div>
      <button
        type="button"
        className="secondary-button"
        disabled={label.trim().length < 3 || status === "Searching…"}
        onClick={find}
      >
        Find on map
      </button>{" "}
      <button
        type="button"
        className="secondary-button"
        onClick={() => {
          const id = ++activeQuery.current;
          if (!navigator.geolocation) return set("GPS unavailable.");
          set("Locating…");
          navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
              if (id === activeQuery.current) {
                choose(
                  label.trim() || "Current location",
                  coords.latitude,
                  coords.longitude,
                );
                set("Pin updated with GPS.");
              }
            },
            () => {
              if (id === activeQuery.current)
                set("Location denied or unavailable. Search by landmark.");
            },
            { timeout: 10000 },
          );
        }}
      >
        Use current location
      </button>
      <small>Photon · © OpenStreetMap contributors</small>
      <p role="status">{status}</p>
      {results.map((p, i) => {
        const { name, street, city, state, postcode } = p.properties;
        const text = [name, street, city, state, postcode]
          .filter(Boolean)
          .join(", ")
          .slice(0, 160);
        return (
          <button
            type="button"
            key={i}
            className="secondary-button"
            onClick={() => {
              choose(
                text,
                p.geometry.coordinates[1],
                p.geometry.coordinates[0],
              );
              list([]);
              set("Pin updated.");
            }}
          >
            {text}
          </button>
        );
      })}
    </div>
  );
}
