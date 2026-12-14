import { Link, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "./supabase";
import { LiveMap } from "./Live";
export function Balance({
  history = false,
  title = "Credit wallet",
}: {
  history?: boolean;
  title?: string;
}) {
  const [wallet, show] = useState<{ available: number; held: number } | null>(
      null,
    ),
    [transactions, list] = useState<
      {
        request_id: string;
        amount: number;
        status: string;
        created_at: string;
      }[]
    >([]);
  const [message, set] = useState("Loading balance…");
  useEffect(() => {
    let stopped = false;
    async function get() {
      if (!supabase) return;
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        set("Sign in to view credits.");
        return;
      }
      const uid = session.user.id;
      const { data } = await supabase
        .from("credit_accounts")
        .select("available,held")
        .eq("user_id", uid)
        .single();
      if (stopped) return;
      show(data);
      if (!data) set("Balance unavailable");
      if (history) {
        const fields = "request_id,amount,status,created_at";
        const [a, b] = await Promise.all([
          supabase
            .from("payments")
            .select(fields)
            .eq("customer_id", uid)
            .eq("provider", "credits"),
          supabase.from("payouts").select(fields).eq("provider_id", uid),
        ]);
        if (!stopped)
          list(
            [...(a.data ?? []), ...(b.data ?? [])].sort((x, y) =>
              y.created_at.localeCompare(x.created_at),
            ),
          );
      }
    }
    void get();
    const timer = setInterval(get, 15000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [history]);
  const summary = wallet ? (
    <p className="notice">
      <b>₹{wallet.available.toFixed(2)} available</b> · ₹
      {wallet.held.toFixed(2)} reserved
    </p>
  ) : (
    <p>{message}</p>
  );
  if (!history) return <Link to="/app/payment">{summary}</Link>;
  return (
    <main className="app-shell">
      <section className="service-desk">
        <Link to="/login">My dashboard</Link>
        <h1>{title}</h1>
        {summary}
        <p>
          Each account starts with ₹400 in AtowIN credits. Credits are reserved
          when you send a request and paid to the provider on completion.
          Cancellation or an unmatched request releases the full amount. Credits
          can only be spent inside AtowIN.
        </p>
        {wallet && (
          <>
            <h2>
              Provider earnings · ₹
              {transactions
                .reduce(
                  (n, r) => (r.status === "credited" ? n + r.amount : n),
                  0,
                )
                .toFixed(2)}
            </h2>
            <div className="job-list">
              {transactions.map((r) => (
                <article className="job-card" key={r.request_id}>
                  <b>
                    {r.status === "credited"
                      ? "Payout received"
                      : r.status === "paid"
                        ? "Paid to provider"
                        : r.status === "held"
                          ? "Reserved"
                          : "Released"}{" "}
                    · ₹{r.amount.toFixed(2)}
                  </b>
                  <small>
                    {new Date(r.created_at).toLocaleString("en-IN")} ·{" "}
                    {r.request_id.slice(0, 8)}
                  </small>
                </article>
              ))}
              <article className="job-card">Welcome credits · ₹400</article>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
export const adminLinks = [
  ["/admin", "Requests"],
  ["/admin/providers", "Provider review"],
  ["/admin/map", "Live provider map"],
  ["/admin/pricing", "Pricing"],
  ["/admin/users", "Users"],
  ["/admin/disputes", "Disputes"],
];
export function AdminNav() {
  return (
    <nav className="ops-nav">
      {adminLinks.map(([url, label]) => (
        <Link key={url} to={url}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
export function Support() {
  const [notice, set] = useState("");
  return (
    <main className="app-shell">
      <section className="service-desk">
        <Link to="/login">My dashboard</Link>
        <h1>Help / Support</h1>
        <form
          className="request-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const fields = new FormData(form);
            const uid = (await supabase?.auth.getSession())?.data.session?.user
              .id;
            if (!uid || !supabase)
              return set("Sign in before sending a dispute.");
            const { error } = await supabase.from("support_tickets").insert({
              user_id: uid,
              subject: fields.get("subject"),
              message: fields.get("message"),
            });
            if (!error) form.reset();
            set(
              error
                ? "Unable to send dispute."
                : "Dispute sent for admin review.",
            );
          }}
        >
          <label>
            Subject or request reference
            <input name="subject" required maxLength={140} />
          </label>
          <label>
            What happened?
            <textarea name="message" rows={5} required maxLength={1500} />
          </label>
          <button className="secondary-button">Send dispute</button>
          <p role="status">{notice}</p>
        </form>
      </section>
    </main>
  );
}
type Fleet = {
  provider: string;
  registration: string;
  lat: number;
  lon: number;
  last_seen: string;
};
type Account = { id: string; full_name: string; role: string; phone: string };
type Ticket = {
  id: string;
  subject: string;
  message: string;
  status: string;
  user_id: string;
};
export type Rates = { tow: number; fuel: number; delivery: number };
export function useRates() {
  const [rates, set] = useState<Rates>();
  useEffect(() => {
    void supabase
      ?.from("service_rates")
      .select("tow,fuel,delivery")
      .single()
      .then(({ data }) => {
        if (data) set(data);
      });
  }, []);
  return rates;
}
export function Operations() {
  const { pathname } = useLocation();
  const [allowed, allow] = useState<boolean | null>(null),
    [notice, set] = useState(""),
    [revision, refresh] = useState(0),
    [search, filter] = useState("");
  const [fleet, show] = useState<Fleet[]>([]),
    [accounts, users] = useState<Account[]>([]),
    [tickets, list] = useState<Ticket[]>([]);
  const rates = useRates();
  useEffect(() => {
    let stopped = false;
    async function load() {
      if (!supabase) return;
      const { data: admin } = await supabase.rpc("is_admin");
      if (stopped) return;
      allow(!!admin);
      if (!admin) return;
      if (pathname === "/admin/map") {
        const { data, error } = await supabase.rpc("fleet");
        if (!stopped) {
          show(data ?? []);
          if (error) set("Location feed unavailable.");
        }
      }
      if (pathname === "/admin/users") {
        const { data, error } = await supabase
          .from("profiles")
          .select("id,full_name,phone,role")
          .order("created_at", { ascending: false });
        if (!stopped) {
          users(data ?? []);
          if (error) set("Unable to load users.");
        }
      }
      if (pathname === "/admin/disputes") {
        const { data, error } = await supabase
          .from("support_tickets")
          .select("id,subject,message,status,user_id")
          .order("created_at", { ascending: false });
        if (!stopped) {
          list(data ?? []);
          if (error) set("Could not load disputes.");
        }
      }
    }
    void load();
    const timer = setInterval(load, 15000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [pathname, revision]);
  if (!allowed)
    return (
      <main className="app-shell">
        <section className="placeholder">
          <h1>
            {allowed === null ? "Checking access…" : "Admin access required."}
          </h1>
          <Link to="/login">Sign in</Link>
        </section>
      </main>
    );
  return (
    <main className="app-shell">
      <section className="service-desk">
        <AdminNav />
        <h1>{adminLinks.find(([url]) => url === pathname)?.[1]}</h1>
        {notice && (
          <p role="status" className="notice">
            {notice}
          </p>
        )}
        {pathname === "/admin/pricing" && rates && (
          <form
            className="request-form"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!supabase) return;
              const fields = new FormData(e.currentTarget);
              const { error } = await supabase
                .from("service_rates")
                .update(Object.fromEntries(fields))
                .eq("id", true)
                .select()
                .single();
              set(
                error
                  ? "Could not update rates."
                  : "Rates saved for new requests.",
              );
            }}
          >
            {(["tow", "fuel", "delivery"] as const).map((k) => (
              <label key={k}>
                {
                  {
                    tow: "Tow · ₹ per km",
                    fuel: "Fuel · ₹ per litre",
                    delivery: "Delivery · ₹ per request",
                  }[k]
                }
                <input
                  type="number"
                  min={k === "delivery" ? 0 : 1}
                  max="10000"
                  step="0.01"
                  name={k}
                  defaultValue={rates[k]}
                  required
                />
              </label>
            ))}
            <button className="secondary-button">Save rates</button>
          </form>
        )}
        {pathname === "/admin/map" && (
          <div className="job-list">
            {!fleet.length && <p>No online providers with recent GPS.</p>}
            {fleet.map((p) => (
              <article key={p.provider} className="job-card">
                <b>{p.registration}</b>Updated{" "}
                {new Date(p.last_seen).toLocaleTimeString()}
                <LiveMap lat={p.lat} lon={p.lon} />
              </article>
            ))}
          </div>
        )}
        {pathname === "/admin/users" && (
          <div className="job-list">
            <label>
              Find user{" "}
              <input value={search} onChange={(e) => filter(e.target.value)} />
            </label>
            {accounts
              .filter((u) =>
                Object.values(u)
                  .join(" ")
                  .toLowerCase()
                  .includes(search.toLowerCase()),
              )
              .map((u) => (
                <article className="job-card" key={u.id}>
                  <b>
                    {u.full_name || u.id} · {u.role}
                  </b>
                  {u.phone}
                  <small>{u.id}</small>
                  {u.role === "provider" && (
                    <button
                      onClick={async () => {
                        if (
                          !supabase ||
                          !confirm(
                            "Take this provider offline and return their application to review?",
                          )
                        )
                          return;
                        const { error } = await supabase.rpc("pause_provider", {
                          account: u.id,
                        });
                        set(
                          error
                            ? error.message
                            : "Returned to provider review.",
                        );
                      }}
                    >
                      Return to review
                    </button>
                  )}
                </article>
              ))}
          </div>
        )}
        {pathname === "/admin/disputes" && (
          <div className="job-list">
            {!tickets.length && <p>No disputes filed.</p>}
            {tickets.map((t) => (
              <article className="job-card" key={t.id}>
                <b>
                  {t.subject} · {t.status}
                </b>
                {t.message}
                <small>Account {t.user_id}</small>
                <button
                  onClick={async () => {
                    if (!supabase) return;
                    const { error } = await supabase
                      .from("support_tickets")
                      .update({
                        status: t.status === "resolved" ? "open" : "resolved",
                      })
                      .eq("id", t.id)
                      .select()
                      .single();
                    set(error ? "Update failed." : "Dispute updated.");
                    refresh(revision + 1);
                  }}
                >
                  {t.status === "resolved" ? "Reopen" : "Resolve"}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
