import { Position, Conversation } from "./Live";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "./supabase";
type Job = {
  id: string;
  status: string;
  pickup_label: string | null;
  dropoff_label: string | null;
  price: number | null;
  created_at: string;
  service_type: string;
};
export function Jobs({ provider = false }: { provider?: boolean }) {
  const { id } = useParams();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [message, setMessage] = useState("Loading…");
  const [revision, refresh] = useState(0);
  const title = provider ? "Job history" : "Order history";
  useEffect(() => {
    const client = supabase;
    if (!client) {
      setMessage("Sign-in is unavailable.");
      return;
    }
    let active = true;
    async function load() {
      if (!client) return;
      const {
        data: { session },
      } = await client.auth.getSession();
      if (!active) return;
      if (!session) {
        setJobs([]);
        setMessage("Sign in to see your requests.");
        return;
      }
      let request = client
        .from("service_requests")
        .select(
          "id,status,pickup_label,dropoff_label,price,created_at,service_type",
        )
        .eq(provider ? "provider_id" : "customer_id", session.user.id)
        .order("created_at", { ascending: false });
      if (id) request = request.eq("id", id);
      const { data, error } = await request;
      if (!active) return;
      setJobs(data ?? []);
      setMessage(
        error
          ? "Could not load requests."
          : data?.length
            ? ""
            : "No requests found.",
      );
    }
    void load();
    const timer = setInterval(load, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [provider, id, revision]);
  return (
    <main className="app-shell">
      <section className="service-desk">
        <Link to={provider ? "/provider" : "/app"}>Back to dashboard</Link>
        <h1>{title}</h1>
        {provider && <Position />}
        <Link to="/support">Report a problem</Link>
        {message && (
          <p role="status">
            {message} <Link to="/login">Sign in</Link>
          </p>
        )}
        <div className="job-list">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              provider={provider}
              reload={() => refresh((r) => r + 1)}
            />
          ))}
        </div>
      </section>
    </main>
  );
}
function JobCard({
  job,
  provider,
  reload,
}: {
  job: Job;
  provider: boolean;
  reload: () => void;
}) {
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [code, setCode] = useState(""),
    [file, setFile] = useState<File>();
  async function act(next: string) {
    if (!supabase || busy) return;
    setBusy(true);
    setNotice("");
    try {
      if (next === "issue") {
        const { data, error } = await supabase.rpc("issue_start_code", {
          p_id: job.id,
        });
        setNotice(
          error
            ? "Code unavailable. Wait for arrival or expiry."
            : "Start code " +
                data +
                " · valid for 10 minutes. Share only on arrival.",
        );
        return;
      }
      if (next === "completed") {
        if (
          !file ||
          !["image/jpeg", "image/png"].includes(file.type) ||
          !file.size ||
          file.size > 10485760
        ) {
          setNotice("Choose a JPEG or PNG up to 10 MB.");
          return;
        }
        const { error } = await supabase.storage
          .from("job-proofs")
          .upload(
            job.id +
              "/" +
              crypto.randomUUID() +
              (file.type === "image/png" ? ".png" : ".jpg"),
            file,
          );
        if (error) {
          setNotice("Photo upload failed. Try again.");
          return;
        }
      }
      const { data, error } = await supabase.rpc("transition_request", {
        p_request_id: job.id,
        p_next: next,
        p_start_otp: next === "in_progress" ? code : null,
      });
      if (error)
        setNotice("Status could not be changed. Refresh and check the job.");
      else if (data?.error)
        setNotice(
          data.error === "too_many_attempts"
            ? "Too many attempts. Wait for expiry."
            : "Invalid or expired code.",
        );
      else {
        setCode("");
        reload();
      }
    } catch {
      setNotice("Connection failed. Try again.");
    } finally {
      setBusy(false);
    }
  }
  const button = (next: string, label: string) => (
    <button disabled={busy} onClick={() => void act(next)}>
      {label}
    </button>
  );
  return (
    <article className="job-card" style={{ overflowWrap: "anywhere" }}>
      <b>
        {job.service_type} · {job.status.replaceAll("_", " ")}
      </b>
      <span>Pickup — {job.pickup_label || "Unlabelled"}</span>
      {job.dropoff_label && <span>Destination — {job.dropoff_label}</span>}
      <span>Fare — {job.price === null ? "Unavailable" : "₹" + job.price}</span>
      <small>
        {new Date(job.created_at).toLocaleString("en-IN")} · Reference {job.id}
      </small>
      {["accepted", "arriving", "in_progress"].includes(job.status) && (
        <Conversation id={job.id} provider={provider} />
      )}
      {job.status === "no_provider_found" && (
        <p>
          No match found. Your reserved credits have been released.{" "}
          <Link to={job.service_type === "fuel" ? "/app/fuel" : "/app/tow"}>
            Try again
          </Link>
        </p>
      )}
      {provider && job.status === "accepted" && button("arriving", "On my way")}
      {job.status === "arriving" &&
        (provider ? (
          <>
            <label>
              Customer start code{" "}
              <input
                inputMode="numeric"
                maxLength={4}
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </label>
            {button("in_progress", "Verify and start")}
          </>
        ) : (
          button("issue", "Generate new start code")
        ))}
      {provider && job.status === "in_progress" && (
        <>
          <label>
            Completion photo{" "}
            <input
              type="file"
              accept="image/jpeg,image/png"
              onChange={(e) => setFile(e.target.files?.[0])}
            />
          </label>
          {button("completed", "Upload proof and complete")}
        </>
      )}
      {((!provider && job.status === "searching") ||
        ["accepted", "arriving"].includes(job.status)) &&
        button("cancelled", "Cancel request")}
      {!provider && job.status === "completed" && job.price !== null && (
        <Link to={"/app/payment?request=" + job.id}>View credit payment</Link>
      )}
      {notice &&
        (!notice.startsWith("Start code") || job.status === "arriving") && (
          <p role="status">{notice}</p>
        )}
    </article>
  );
}
