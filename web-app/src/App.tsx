import { Position, Lookup } from "./Live";
import { AdminNav, Operations, Balance, Support, useRates } from "./Operations";
import { Jobs } from "./Jobs";
import {
  Link,
  Routes,
  Route,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  ArrowDownRight,
  ArrowRight,
  LocateFixed,
  ShieldCheck,
  Menu,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import {
  normalizeIndianMobileNumber,
  validCoordinate,
  validProviderDocument,
} from "./validation";
import { coordinatesAtMapPoint, getOpenStreetMapTiles } from "./map-tiles";
import { APP_CONFIG } from "../../packages/shared/src/index";
import { SCREEN_DEFINITIONS } from "../../packages/shared/src/screens";
const ENABLE_SWIGGY = import.meta.env.VITE_ENABLE_SWIGGY === "true";
const ENABLE_FUEL_DELIVERY =
  import.meta.env.VITE_ENABLE_FUEL_DELIVERY !== "false";
type InstallChoice = { outcome: "accepted" | "dismissed" };
type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<InstallChoice>;
};
function InstallAppButton() {
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);
  if (!installEvent) return null;
  return (
    <button
      className="install-button"
      data-testid="install-app"
      aria-label="Install AtowIN on this device"
      onClick={async () => {
        await installEvent.prompt();
        const choice = await installEvent.userChoice;
        setMessage(
          choice.outcome === "accepted"
            ? "AtowIN installed"
            : "Install cancelled",
        );
        setInstallEvent(null);
      }}
    >
      {message || "Install app"}
    </button>
  );
}
function Brand() {
  return (
    <span className="wordmark">
      <span>{APP_CONFIG.name}</span>
      <i>®</i>
    </span>
  );
}

const screens = SCREEN_DEFINITIONS;
function Landing() {
  const rates = useRates();
  const [service, setService] = useState("Tow");
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <main className="landing">
      <nav className="topbar">
        <Link to="/" aria-label={`${APP_CONFIG.name} home`}>
          <Brand />
        </Link>
        <div className={`navlinks${menuOpen ? " menu-open" : ""}`}>
          <a href="#how" onClick={() => setMenuOpen(false)}>
            How it works
          </a>
          <a href="#services" onClick={() => setMenuOpen(false)}>
            Services
          </a>
          <Link to="/provider" onClick={() => setMenuOpen(false)}>
            Drive with us
          </Link>
        </div>
        <Link className="nav-cta" to="/login" data-testid="nav-sign-in">
          Sign in <ArrowRight size={15} />
        </Link>
        <InstallAppButton />
        <button
          type="button"
          className="icon-button mobile-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
          data-testid="mobile-menu"
        >
          <Menu />
        </button>
      </nav>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="live-dot" /> {APP_CONFIG.city.toUpperCase()} ·
            ROADSIDE RESPONSE
          </div>
          <h1>
            Stuck on the
            <br />
            road? <em>We move.</em>
          </h1>
          <p className="hero-intro">
            Choose your pickup, check the fare and follow your provider.
          </p>
          <div
            className="service-switch"
            role="group"
            aria-label="Choose a service"
          >
            {["Tow", ...(ENABLE_FUEL_DELIVERY ? ["Fuel"] : [])].map((s) => (
              <button
                key={s}
                onClick={() => setService(s)}
                className={service === s ? "selected" : ""}
                aria-pressed={service === s}
                data-testid={`service-${s.toLowerCase()}`}
              >
                {s}
              </button>
            ))}
          </div>
          <Link
            className="primary-cta"
            to={service === "Tow" ? "/app/tow" : "/app/fuel"}
            data-testid="get-help-now"
          >
            Get help now <ArrowRight size={18} />
          </Link>
          <div className="google-row">
            <span className="google-g">G</span>
            <Link to="/login">Continue with Google</Link>
            <span className="thin-rule" />
            <span className="small-muted">No account? No problem.</span>
          </div>
        </div>
        <div
          className="hero-art"
          aria-label="Illustration of a road and assistance vehicle"
        >
          <div className="art-index">FIG. 01 / HELP IS ON THE WAY</div>
          <div className="sun-disc" />
          <div className="road-ring ring-one" />
          <div className="road-ring ring-two" />
          <div className="road-ring ring-three" />
          <div className="tow-glyph">
            <div className="truck-cab" />
            <div className="truck-bed" />
            <div className="truck-wheel wheel-a" />
            <div className="truck-wheel wheel-b" />
            <span className="truck-beacon" />
          </div>
          <div className="pin-tag">
            <LocateFixed size={14} /> YOUR LOCATION
          </div>
          <div className="art-caption">
            01—03
            <br />
            <strong>
              STAY PUT.
              <br />
              WE’RE ON IT.
            </strong>
          </div>
          <div className="crosshair">+</div>
        </div>
      </section>
      <div className="proof-strip">
        <span>
          <b>01</b> Drop your pin
        </span>
        <span>
          <b>02</b> Get a clear price
        </span>
        <span>
          <b>03</b> Track your help
        </span>
        <span className="proof-stamp">
          <ShieldCheck size={17} /> OTP verified handover
        </span>
      </div>
      <section className="section how-section" id="how">
        <div className="section-label">
          01 / THE SHORT VERSION <ArrowDownRight size={16} />
        </div>
        <div className="section-body">
          <h2>
            Three steps.
            <br />
            <em>One less worry.</em>
          </h2>
          <div className="steps">
            <article>
              <span>01</span>
              <h3>Tell us where</h3>
              <p>
                Pin your location and choose what you need. No long forms while
                you’re roadside.
              </p>
            </article>
            <article>
              <span>02</span>
              <h3>See who’s coming</h3>
              <p>
                We find an available local provider and show the price before
                you confirm.
              </p>
            </article>
            <article>
              <span>03</span>
              <h3>Get moving again</h3>
              <p>
                Track your provider. Share your start code on arrival. Pay when
                the job is done.
              </p>
            </article>
          </div>
        </div>
      </section>
      <section className="services-section" id="services">
        <div className="section-label">
          02 / ON CALL <ArrowDownRight size={16} />
        </div>
        <div className="service-panel">
          <div>
            <p className="eyebrow">THE ROADSIDE PAIR</p>
            <h2>
              Help that
              <br />
              <em>shows up.</em>
            </h2>
          </div>
          <Link
            to="/app/tow"
            className="service-tile tow-tile"
            data-testid="service-tile-tow"
          >
            <span className="tile-num">A / 01</span>
            <div className="tile-icon">↗</div>
            <h3>Towing</h3>
            <p>
              Breakdown, flat tyre, no start. Your vehicle goes where you
              choose.
            </p>
            <span className="tile-link">
              Request a tow <ArrowRight size={16} />
            </span>
          </Link>
          {ENABLE_FUEL_DELIVERY && (
            <Link
              to="/app/fuel"
              className="service-tile fuel-tile"
              data-testid="service-tile-fuel"
            >
              <span className="tile-num">A / 02</span>
              <div className="fuel-can">F</div>
              <h3>Fuel delivery</h3>
              <p>
                Running on empty? Tell us the fuel type and amount you need.
              </p>
              <span className="tile-link">
                Get fuel <ArrowRight size={16} />
              </span>
            </Link>
          )}
        </div>
      </section>
      <section className="pricing-section">
        <div className="section-label">
          03 / NO SURPRISES <ArrowDownRight size={16} />
        </div>
        <div className="pricing-copy">
          <p className="eyebrow">THE PRICE YOU SEE IS THE PRICE YOU CONFIRM</p>
          <h2>
            Clear before
            <br />
            <em>we come near.</em>
          </h2>
          <p>
            Towing{" "}
            {rates ? "costs ₹" + rates.tow + "/km" : "is priced by distance"},
            measured directly between pins. You’ll see your estimate before the
            request goes out.
          </p>
          <Link to="/app/service" className="text-link">
            See how pricing works <ArrowRight size={16} />
          </Link>
        </div>
        <div className="receipt">
          <div className="receipt-head">
            ESTIMATE / PREVIEW <span>₹ INR</span>
          </div>
          <div className="receipt-line">
            <span>Service</span>
            <span>Based on your request</span>
          </div>
          <div className="receipt-line">
            <span>Distance / litres</span>
            <span>Shown before confirm</span>
          </div>
          <div className="receipt-total">
            <span>YOUR TOTAL</span>
            <span>Upfront</span>
          </div>
          <div className="receipt-note">No hidden fee added after the job.</div>
        </div>
      </section>
      <section className="trust-section">
        <div className="trust-mark">
          <ShieldCheck size={30} />
          <span>
            VERIFIED
            <br />
            HANDOVER
          </span>
        </div>
        <div>
          <p className="eyebrow">DESIGNED FOR ROADSIDE REALITY</p>
          <h2>
            Know who’s coming.
            <br />
            <em>Stay in the loop.</em>
          </h2>
        </div>
        <div className="trust-points">
          <p>
            <b>01</b> Provider verification before taking jobs
          </p>
          <p>
            <b>02</b> Live location while your job is active
          </p>
          <p>
            <b>03</b> A 4-digit code starts the service
          </p>
        </div>
      </section>
      <section className="provider-cta">
        <div>
          <p className="eyebrow">FOR THE PEOPLE WHO HELP</p>
          <h2>
            Make your miles
            <br />
            <em>mean more.</em>
          </h2>
        </div>
        <Link className="dark-cta" to="/signup">
          Become a provider <ArrowRight size={17} />
        </Link>
        <span className="provider-mark">
          ATW / CREW
          <br />
          {APP_CONFIG.city.toUpperCase()}
        </span>
      </section>
      <section className="faq-section">
        <div className="section-label">
          04 / GOOD TO KNOW <ArrowDownRight size={16} />
        </div>
        <div className="faq-content">
          <h2>
            Before you
            <br />
            <em>hit the road.</em>
          </h2>
          <details>
            <summary>
              How will I know the price? <span>+</span>
            </summary>
            <p>
              We calculate an estimate from your selected service, location and
              current zone pricing. You review it before confirming.
            </p>
          </details>
          <details>
            <summary>
              When do I share the OTP? <span>+</span>
            </summary>
            <p>
              Only when your provider arrives and you’re ready to start the job.
            </p>
          </details>
          <details>
            <summary>
              Can I choose where my vehicle goes? <span>+</span>
            </summary>
            <p>Yes. Add your preferred destination when you request a tow.</p>
          </details>
        </div>
      </section>
      <section className="last-call">
        <span className="eyebrow">WHEN THE ROAD HAS OTHER PLANS</span>
        <h2>
          We’re one tap
          <br />
          away.
        </h2>
        <Link to="/app/service" className="primary-cta">
          Get help now <ArrowRight size={18} />
        </Link>
      </section>
      <footer>
        <Link to="/" aria-label={`${APP_CONFIG.name} home`}>
          <Brand />
        </Link>
        <span>ROADSIDE, REIMAGINED · {APP_CONFIG.city.toUpperCase()}</span>
        <div>
          <Link to="/support">Help</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/login">Sign in</Link>
        </div>
        <small>
          © 2026 {APP_CONFIG.name.toUpperCase()}. BUILT FOR THE LONG WAY HOME.
        </small>
      </footer>
      <Link to="/app/service" className="sticky-cta">
        Get help now <ArrowRight size={17} />
      </Link>
    </main>
  );
}

function PublicPolicy({ kind }: { kind: "privacy" | "terms" }) {
  const privacy = kind === "privacy";
  return (
    <main className="app-shell">
      <header className="app-header">
        <Link to="/">
          <Brand />
        </Link>
        <span className="eyebrow">
          ATOWIN / {privacy ? "PRIVACY" : "TERMS"}
        </span>
      </header>
      <article className="public-policy">
        <div className="eyebrow">ATOWIN · ACCOUNT INFORMATION</div>
        <h1>{privacy ? "Privacy policy" : "Terms of use"}</h1>
        <p>Effective date: 13 December 2026</p>
        {privacy ? (
          <>
            <h2>Information we collect</h2>
            <p>
              When you sign in, Google and Supabase provide AtowIN with your
              account identifier, name, email address and profile image. If you
              continue onboarding or request service, AtowIN may also store your
              phone number, service type, landmark text, map pin coordinates,
              request history, and provider vehicle and verification details.
            </p>
            <h2>How the data is used</h2>
            <p>
              AtowIN uses these details for sign-in, request pricing, provider
              review and dispatch workflows. Provider verification files are
              stored in a private Supabase storage bucket and are intended to be
              visible only to the applicant and authorized administrators.
            </p>
            <h2>Third-party services</h2>
            <p>
              Google handles sign-in. Supabase hosts authentication and
              application data. OpenStreetMap tile servers receive the browser’s
              IP address and referrer when map tiles load. Photon receives place
              searches. During an active job the customer and provider can
              exchange messages and contact information. Shared provider GPS is
              visible to the assigned customer and administrators.
            </p>
            <h2>Retention and contact</h2>
            <p>
              This project does not yet provide complete self-service data
              export or deletion controls. Avoid submitting sensitive personal
              documents or information that is not needed for service. For
              questions about your account, contact{" "}
              <a href="mailto:ayz.proffes@gmail.com">ayz.proffes@gmail.com</a>.
            </p>
          </>
        ) : (
          <>
            <h2>Availability and credits</h2>
            <p>
              Availability depends on nearby providers. Each account starts with
              ₹400 of AtowIN credits. Credits are reserved on request, released
              on cancellation or no match, and transferred to the provider on
              completion. Credits cannot be exchanged for cash.
            </p>
            <h2>Accounts and provider applications</h2>
            <p>
              Use accurate information only for accounts and provider
              applications. Provider access is subject to application review. Do
              not upload documents belonging to another person or use the
              application to request emergency services.
            </p>
            <h2>Availability</h2>
            <p>
              AtowIN and its integrations depend on network availability and may
              be incomplete, unavailable or changed without notice. For
              questions, contact{" "}
              <a href="mailto:ayz.proffes@gmail.com">ayz.proffes@gmail.com</a>.
            </p>
          </>
        )}
        <Link className="text-link" to="/">
          Back to AtowIN
        </Link>
      </article>
    </main>
  );
}

function Placeholder({ title, role }: { title: string; role: string }) {
  return (
    <main className="app-shell">
      <header className="app-header">
        <Link to="/" aria-label={`${APP_CONFIG.name} home`}>
          <Brand />
        </Link>
        <span className="eyebrow">{role.toUpperCase()}</span>
      </header>
      <section className="placeholder">
        <div className="eyebrow">
          {APP_CONFIG.name.toUpperCase()} / SERVICE DESK
        </div>
        <h1>{title}</h1>
        <p>
          {role.includes("404")
            ? "This page is unavailable."
            : "This feature is currently unavailable."}
        </p>
        <Link className="primary-cta" to="/login" data-testid="continue">
          Continue <ArrowRight size={18} />
        </Link>
        <Link className="text-link" to="/">
          Back to home
        </Link>
      </section>
      <div className="placeholder-note">
        FAST HELP, CLEAR STEPS{" "}
        <span>{APP_CONFIG.city.toUpperCase()} · INDIA</span>
      </div>
    </main>
  );
}

function Login() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate("/onboarding", { replace: true });
    });
  }, [navigate]);
  async function googleLogin() {
    if (!supabase) {
      setError("Sign-in is not configured yet.");
      return;
    }
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}${import.meta.env.BASE_URL}auth/callback`,
      },
    });
    if (error) {
      setError("Google sign-in could not start. Please try again.");
      setBusy(false);
    }
  }
  return (
    <main className="app-shell">
      <header className="app-header">
        <Link to="/" aria-label={`${APP_CONFIG.name} home`}>
          <Brand />
        </Link>
        <span className="eyebrow">SECURE SIGN IN</span>
      </header>
      <section className="placeholder">
        <div className="eyebrow">{APP_CONFIG.name.toUpperCase()} / ACCOUNT</div>
        <h1>Good to have you.</h1>
        <p>
          Continue with your Google account to request roadside help or join as
          a provider.
        </p>
        <button
          type="button"
          className="google-button"
          onClick={googleLogin}
          disabled={busy}
          data-testid="google-sign-in"
          aria-label="Continue with Google"
        >
          <span className="google-g">G</span>
          {busy ? "Opening Google…" : "Continue with Google"}
          <ArrowRight size={16} />
        </button>
        {error && (
          <p role="alert" className="auth-error">
            {error}
          </p>
        )}
        <Link className="text-link" to="/">
          Back to home
        </Link>
      </section>
    </main>
  );
}
function AuthCallback() {
  const [message, setMessage] = useState("Completing secure sign-in…");
  const navigate = useNavigate();
  useEffect(() => {
    if (!supabase) {
      setMessage("Sign-in is not configured.");
      return;
    }
    const code = new URLSearchParams(window.location.search).get("code");
    if (!code) {
      setMessage("Sign-in could not be completed. Please try again.");
      return;
    }
    supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
      if (error)
        setMessage("Sign-in could not be completed. Please try again.");
      else navigate("/onboarding", { replace: true });
    });
  }, [navigate]);
  return <Placeholder title={message} role="SECURE SIGN IN" />;
}
function Onboarding() {
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  useEffect(() => {
    const client = supabase;
    if (!client) return;
    client.auth.getSession().then(({ data }) => {
      if (!data.session) navigate("/login", { replace: true });
      else {
        client
          .from("profiles")
          .select("phone,role")
          .eq("id", data.session.user.id)
          .maybeSingle()
          .then(({ data: profile }) => {
            if (profile?.phone || profile?.role === "admin")
              navigate(
                profile.role === "admin"
                  ? "/admin"
                  : profile.role === "provider"
                    ? "/provider"
                    : "/app",
                { replace: true },
              );
          });
      }
    });
  }, [navigate]);
  async function savePhone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) {
      setMessage("Sign-in service is unavailable. Please try again later.");
      return;
    }
    const normalizedPhone = normalizeIndianMobileNumber(phone);
    if (!normalizedPhone) {
      setMessage("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    setBusy(true);
    setMessage("");
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      navigate("/login", { replace: true });
      return;
    }
    const { error } = await supabase.rpc("save_my_phone", {
      p_phone: normalizedPhone,
    });
    setBusy(false);
    if (error) setMessage("We couldn’t save that number. Please try again.");
    else {
      const { data } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", session.user.id)
        .single();
      navigate(
        data?.role === "admin"
          ? "/admin"
          : data?.role === "provider"
            ? "/provider"
            : "/app",
        { replace: true },
      );
    }
  }
  return (
    <main className="app-shell">
      <header className="app-header">
        <Link to="/">
          <Brand />
        </Link>
        <span className="eyebrow">ACCOUNT SETUP</span>
      </header>
      <section className="placeholder">
        <div className="eyebrow">ATOWIN / YOUR ACCOUNT</div>
        <h1>One last detail.</h1>
        <p>
          Save a mobile number so your service request can include a contact
          number.
        </p>
        <form className="request-form" onSubmit={savePhone}>
          <label htmlFor="onboarding-phone">Mobile number (India)</label>
          <div className="phone-control">
            <span aria-hidden="true">+91</span>
            <input
              id="onboarding-phone"
              data-testid="onboarding-phone"
              aria-label="10-digit mobile number"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"

              maxLength={16}
              placeholder="98765 43210"
              required
              value={phone.replace(/^\+91/, "")}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <button
            className="primary-cta"
            disabled={busy}
            data-testid="save-phone"
          >
            {busy ? "Saving…" : "Continue to AtowIN"}
            <ArrowRight size={16} />
          </button>
        </form>
        {message && (
          <p role="alert" className="notice">
            {message}
          </p>
        )}
        <Link className="text-link" to="/signup">
          Want to provide roadside help? Apply as a provider.
        </Link>
        <Link className="text-link" to="/">
          Back to home
        </Link>
      </section>
    </main>
  );
}
function ProviderApplication() {
  const [session, setSession] = useState<Session | null>(null);
  const [service, setService] = useState<"tow" | "fuel">("tow");
  const [vehicle, setVehicle] = useState("");
  const [registration, setRegistration] = useState("");
  const [document, setDocument] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  useEffect(() => {
    const client = supabase;
    if (!client) return;
    client.auth.getSession().then(({ data }) => setSession(data.session));
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !session) {
      setMessage(
        "Sign in with Google, add your phone number, then apply here.",
      );
      return;
    }
    if (!document) {
      setMessage("Upload one vehicle or business verification document.");
      return;
    }
    setBusy(true);
    setMessage("");
    const extension = document.name.split(".").pop()?.toLowerCase() ?? "";
    if (!validProviderDocument(document)) {
      setBusy(false);
      setMessage("Choose a non-empty PDF, PNG or JPEG document up to 10 MB.");
      return;
    }
    const path = `${session.user.id}/application-${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from("kyc-documents")
      .upload(path, document, { contentType: document.type, upsert: false });
    if (uploadError) {
      setBusy(false);
      setMessage(`Document upload failed: ${uploadError.message}`);
      return;
    }
    const { error } = await supabase.rpc("apply_for_provider", {
      p_service_type: service,
      p_vehicle_info: {
        vehicle,
        registration,
        document_path: path,
      },
    });
    setBusy(false);
    if (error) {
      await supabase.storage.from("kyc-documents").remove([path]);
      setMessage(error.message);
    } else navigate("/provider", { replace: true });
  }
  return (
    <main className="app-shell">
      <header className="app-header">
        <Link to="/">
          <Brand />
        </Link>
        <span className="eyebrow">PROVIDER APPLICATION</span>
      </header>
      <section className="service-desk">
        <div className="eyebrow">ATOWIN / JOIN THE NETWORK</div>
        <h1>Work with us.</h1>
        <p>
          Apply to receive matching roadside requests. An admin reviews your
          submitted document before you can go online.
        </p>
        {!session ? (
          <>
            <p>
              Sign in first, save your Indian mobile number, then return here to
              complete this application.
            </p>
            <Link className="primary-cta" to="/login">
              Continue with Google <ArrowRight size={16} />
            </Link>
          </>
        ) : (
          <form className="provider-application" onSubmit={submit}>
            <label>
              Service type
              <select
                value={service}
                onChange={(event) =>
                  setService(event.target.value as "tow" | "fuel")
                }
              >
                <option value="tow">Towing service</option>
                {ENABLE_FUEL_DELIVERY && (
                  <option value="fuel">Fuel delivery</option>
                )}
              </select>
            </label>
            <label>
              Vehicle or service vehicle
              <input
                required
                value={vehicle}
                onChange={(event) => setVehicle(event.target.value)}
                placeholder="e.g. Flatbed tow truck"
              />
            </label>
            <label>
              Vehicle registration
              <input
                required
                value={registration}
                onChange={(event) => setRegistration(event.target.value)}
                placeholder="e.g. TN 00 AB 1234"
              />
            </label>
            <label>
              Verification document (PDF, PNG or JPEG; max 10 MB)
              <input
                required
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                onChange={(event) =>
                  setDocument(event.target.files?.[0] ?? null)
                }
              />
            </label>
            <button className="primary-cta" disabled={busy}>
              {busy ? "Submitting…" : "Submit provider application"}{" "}
              <ArrowRight size={16} />
            </button>
          </form>
        )}
        {message && (
          <p role="alert" className="notice">
            {message}
          </p>
        )}
      </section>
    </main>
  );
}
function AccountSwitch() {
  const [active, setActive] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    void supabase?.auth
      .getSession()
      .then(({ data }) => setActive(Boolean(data.session)));
  }, []);
  if (!active) return null;
  return (
    <button
      className="secondary-button"
      onClick={async () => {
        if (!supabase) return;
        const { error } = await supabase.auth.signOut({ scope: "local" });
        if (error) setFailed(true);
        else window.location.replace(import.meta.env.BASE_URL + "login");
      }}
    >
      {failed ? "Retry sign out" : "Sign out"}
    </button>
  );
}
function CustomerHome() {
  return (
    <main className="app-shell">
      <header className="app-header">
        <Link to="/">
          <Brand />
        </Link>
        <span className="eyebrow">CUSTOMER DASHBOARD</span>
        <AccountSwitch />
      </header>
      <section className="service-desk">
        <div className="eyebrow">ATOWIN / SERVICE DESK</div>
        <h1>What happened?</h1>
        <Balance />
        <Link to="/support">Report a problem</Link>
        <p>
          Choose the help you need. Requests are sent to approved providers.
        </p>
        <div className="dashboard-links">
          <Link className="primary-cta" to="/app/tow">
            Request towing <ArrowRight size={16} />
          </Link>
          {ENABLE_FUEL_DELIVERY && (
            <Link className="primary-cta" to="/app/fuel">
              Request fuel delivery <ArrowRight size={16} />
            </Link>
          )}
          <Link className="text-link" to="/signup">
            Apply as a provider
          </Link>
          <Link className="text-link" to="/app/orders">
            View request history
          </Link>
        </div>
      </section>
    </main>
  );
}
function ProviderHome() {
  const [service, setService] = useState("Loading service profile…");
  const [status, setStatus] = useState("Checking verification");
  const [message, setMessage] = useState("");
  const [profileExists, setProfileExists] = useState(true);
  const [kyc, setKyc] = useState("");
  const [online, setOnline] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const client = supabase;
    if (!client) return;
    client.auth.getSession().then(async ({ data }) => {
      if (!data.session) {
        setService("Sign in required");
        setStatus("Not signed in");
        return;
      }
      const { data: profile, error } = await client
        .from("provider_profiles")
        .select("service_type,kyc_status,is_online")
        .eq("user_id", data.session.user.id)
        .maybeSingle();
      if (error) {
        setMessage(error.message);
        return;
      }
      if (!profile) {
        setProfileExists(false);
        setService("No provider profile");
        setStatus("Application not submitted");
        return;
      }
      setProfileExists(true);
      setKyc(profile.kyc_status);
      setOnline(profile.is_online);
      setService(
        profile.service_type === "tow" ? "Towing service" : "Fuel delivery",
      );
      setStatus(
        `${profile.kyc_status} · ${profile.is_online ? "online" : "offline"}`,
      );
    });
  }, []);
  async function toggleAvailability() {
    if (!supabase) return;
    setBusy(true);
    const { data, error } = await supabase.rpc("set_provider_online", {
      p_online: !online,
    });
    setBusy(false);
    if (error) setMessage(error.message);
    else {
      setOnline(Boolean(data));
      setStatus(`${kyc} · ${data ? "online" : "offline"}`);
      setMessage("");
    }
  }
  return (
    <main className="app-shell">
      <header className="app-header">
        <Link to="/">
          <Brand />
        </Link>
        <span className="eyebrow">PROVIDER OPERATIONS</span>
        <AccountSwitch />
      </header>
      <section className="service-desk">
        <div className="eyebrow">ATOWIN / PROVIDER HOME</div>
        <h1>{service}</h1>
        <Balance />
        <Link to="/provider/earnings">Earnings and payouts</Link> ·{" "}
        <Link to="/support">Report a problem</Link>
        {kyc === "approved" && <Position />}
        {status === "Not signed in" && (
          <Link className="primary-cta" to="/login">
            Sign in
          </Link>
        )}
        <p>
          Verification and availability: <strong>{status}</strong>
        </p>
        {message && (
          <p role="alert" className="notice">
            {message}
          </p>
        )}
        {!profileExists && (
          <Link className="primary-cta" to="/signup">
            Apply to become a provider <ArrowRight size={16} />
          </Link>
        )}
        {profileExists && kyc === "submitted" && (
          <p className="notice">
            Your provider application is waiting for admin review.
          </p>
        )}
        {profileExists && kyc === "rejected" && (
          <p className="notice">
            Your application was declined. Contact support before submitting
            again.
          </p>
        )}
        {profileExists && kyc === "approved" && (
          <button
            className="secondary-button"
            disabled={busy}
            onClick={() => void toggleAvailability()}
          >
            {busy ? "Updating…" : online ? "Go offline" : "Go online"}
          </button>
        )}
        {profileExists && kyc === "approved" && online && (
          <Link className="primary-cta" to="/provider/incoming">
            View and accept requests <ArrowRight size={16} />
          </Link>
        )}
        <Link className="text-link" to="/provider/history">
          Active jobs and history
        </Link>
        <p className="notice">
          Only admins can approve KYC. Online dispatch requires an approved
          provider profile.
        </p>
      </section>
    </main>
  );
}
type AdminRequest = {
  id: string;
  service_type: string;
  status: string;
  price: number | null;
  created_at: string;
  customer_id: string;
  provider_id: string | null;
  pickup: string;
  pickup_label: string | null;
  dropoff_label: string | null;
};
function MapPreview({
  latitude,
  longitude,
  label,
  onSelect,
}: {
  latitude: string;
  longitude: string;
  label: string;
  onSelect: (latitude: number, longitude: number) => void;
}) {
  const lat = Number(latitude),
    lon = Number(longitude);
  const valid = validCoordinate(latitude, longitude);
  const tiles = valid ? getOpenStreetMapTiles(lat, lon) : [];
  return (
    <div className="map-preview">
      <div className="map-label">
        {label.toUpperCase()} · TAP MAP TO PLACE PIN
      </div>
      {valid ? (
        <button
          type="button"
          className="map-raster"
          aria-label={`Choose ${label.toLowerCase()} location on map`}
          onClick={(event) => {
            if (event.detail === 0) return;
            const bounds = event.currentTarget.getBoundingClientRect();
            const point = coordinatesAtMapPoint(
              lat,
              lon,
              event.clientX - bounds.left - bounds.width / 2,
              event.clientY - bounds.top - bounds.height / 2,
            );
            onSelect(point.latitude, point.longitude);
          }}
        >
          <div
            className="map-tile-grid"
            style={{
              marginLeft: 128 - ((((lon + 180) / 360) * 16384) % 1) * 256,
              marginTop:
                128 -
                ((((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) /
                  2) *
                  16384) %
                  1) *
                  256,
            }}
            aria-hidden="true"
          >
            {tiles.map(({ x, y, z }) => (
              <img
                key={`${z}/${x}/${y}`}
                src={`https://tile.openstreetmap.org/${z}/${x}/${y}.png`}
                alt=""
                loading="lazy"
              />
            ))}
          </div>
          <span className="map-pin" aria-hidden="true" />
        </button>
      ) : (
        <p>Map location is invalid. Select a location again.</p>
      )}
      <div className="map-credit">
        <span>Map data © OpenStreetMap contributors</span>
        {valid && (
          <a
            href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=15/${lat}/${lon}`}
            target="_blank"
            rel="noreferrer"
          >
            Open map
          </a>
        )}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
        >
          Licence and attribution
        </a>
      </div>
    </div>
  );
}
type ProviderApplicationRow = {
  user_id: string;
  service_type: "tow" | "fuel";
  kyc_status: string;
  vehicle_info: Record<string, unknown>;
  created_at: string;
  full_name: string | null;
  phone: string | null;
  document_url: string | null;
};
function ProviderApplications() {
  const [rows, setRows] = useState<ProviderApplicationRow[]>([]);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function refresh() {
    const client = supabase;
    if (!client) {
      setAllowed(false);
      setMessage("Database is not configured.");
      return;
    }
    setBusy(true);
    const { data: auth } = await client.auth.getSession();
    const id = auth.session?.user.id;
    if (!id) {
      setAllowed(false);
      setBusy(false);
      return;
    }
    const { data: admin } = await client
      .from("profiles")
      .select("role")
      .eq("id", id)
      .maybeSingle();
    if (admin?.role !== "admin") {
      setAllowed(false);
      setBusy(false);
      return;
    }
    setAllowed(true);
    const { data: applications, error } = await client
      .from("provider_profiles")
      .select("user_id,service_type,kyc_status,vehicle_info,created_at")
      .eq("kyc_status", "submitted")
      .order("created_at", { ascending: true });
    if (error) {
      setMessage(error.message);
      setBusy(false);
      return;
    }
    const ids = (applications ?? []).map((application) => application.user_id);
    const { data: profiles, error: profileError } = ids.length
      ? await client.from("profiles").select("id,full_name,phone").in("id", ids)
      : { data: [], error: null };
    if (profileError) setMessage(profileError.message);
    const profileMap = new Map(
      (profiles ?? []).map((profile) => [profile.id, profile]),
    );
    const hydrated = await Promise.all(
      (applications ?? []).map(async (application) => {
        const info = application.vehicle_info as Record<string, unknown>;
        const documentPath =
          typeof info.document_path === "string" ? info.document_path : "";
        const { data: signed } = documentPath
          ? await client.storage
              .from("kyc-documents")
              .createSignedUrl(documentPath, 300)
          : { data: null };
        const profile = profileMap.get(application.user_id);
        return {
          ...application,
          vehicle_info: info,
          full_name: profile?.full_name ?? null,
          phone: profile?.phone ?? null,
          document_url: signed?.signedUrl ?? null,
        };
      }),
    );
    setRows(hydrated);
    setMessage(profileError?.message ?? "");
    setBusy(false);
  }
  useEffect(() => {
    void refresh();
  }, []);
  async function decide(userId: string, approved: boolean) {
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.rpc("review_provider_application", {
      p_user_id: userId,
      p_approved: approved,
    });
    setMessage(
      error
        ? error.message
        : approved
          ? "Provider approved."
          : "Application declined.",
    );
    if (!error) await refresh();
    else setBusy(false);
  }
  if (allowed === null)
    return <main className="app-shell">Checking admin access…</main>;
  if (allowed === false)
    return (
      <main className="app-shell">
        <section className="placeholder">
          <h1>Admin access required.</h1>
          <Link className="primary-cta" to="/">
            Back to AtowIN
          </Link>
        </section>
      </main>
    );
  return (
    <main className="admin-shell">
      <header className="app-header">
        <Link to="/">
          <Brand />
        </Link>
        <span className="eyebrow">ATOWIN / PROVIDER REVIEW</span>
        <Link className="secondary-button" to="/admin">
          Request monitor
        </Link>
      </header>
      <section className="admin-content">
        <AdminNav />
        <div className="admin-title">
          <div>
            <div className="eyebrow">ADMIN REVIEW</div>
            <h1>Provider applications</h1>
            <p>
              Review the submitted service details and private verification
              document before approving access.
            </p>
          </div>
          <button
            className="secondary-button"
            disabled={busy}
            onClick={() => void refresh()}
          >
            Refresh
          </button>
        </div>
        {message && (
          <p role="status" className="notice">
            {message}
          </p>
        )}
        <div className="provider-review-list">
          {rows.map((row) => (
            <article className="provider-review-card" key={row.user_id}>
              <b>
                {row.full_name || "Provider applicant"} ·{" "}
                {row.service_type === "tow" ? "Towing" : "Fuel delivery"}
              </b>
              <span>Phone: {row.phone || "Not provided"}</span>
              <span>
                Vehicle: {String(row.vehicle_info.vehicle ?? "Not provided")} ·
                Registration:{" "}
                {String(row.vehicle_info.registration ?? "Not provided")}
              </span>
              <small>
                Applied {new Date(row.created_at).toLocaleString("en-IN")} ·{" "}
                {row.user_id.slice(0, 8)}
              </small>
              {row.document_url ? (
                <a href={row.document_url} target="_blank" rel="noreferrer">
                  Open private verification document
                </a>
              ) : (
                <span role="alert">
                  Verification document is unavailable; do not approve until
                  reviewed.
                </span>
              )}
              <div className="provider-review-actions">
                <button
                  className="primary-cta"
                  disabled={busy || !row.document_url}
                  onClick={() => void decide(row.user_id, true)}
                >
                  Accept provider application
                </button>
                <button
                  className="secondary-button"
                  disabled={busy}
                  onClick={() => void decide(row.user_id, false)}
                >
                  Decline application
                </button>
              </div>
            </article>
          ))}
          {!rows.length && !busy && (
            <p className="empty-table">
              No pending applications. Once a provider submits their document,
              their approval controls appear here.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
function AdminConsole() {
  const path = useLocation().pathname;
  if (
    [
      "/admin/map",
      "/admin/pricing",
      "/admin/users",
      "/admin/disputes",
    ].includes(path)
  )
    return <Operations key={path} />;
  if (path === "/admin/providers") return <ProviderApplications />;
  return <AdminRequestMonitor />;
}
function AdminRequestMonitor() {
  const [search, setSearch] = useState("");
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [rows, setRows] = useState<AdminRequest[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function refresh() {
    if (!supabase) return;
    setBusy(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      setAllowed(false);
      setBusy(false);
      return;
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", session.user.id)
      .maybeSingle();
    if (profile?.role !== "admin") {
      setAllowed(false);
      setBusy(false);
      return;
    }
    setAllowed(true);
    const { data, error } = await supabase
      .from("service_requests")
      .select(
        "id,service_type,status,price,created_at,customer_id,provider_id,pickup,pickup_label,dropoff_label",
      )
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) setMessage(error.message);
    else {
      setRows((data ?? []) as AdminRequest[]);
      setMessage("");
    }
    setBusy(false);
  }
  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 15000);
    return () => window.clearInterval(timer);
  }, []);
  if (allowed === null)
    return <main className="app-shell">Checking admin access…</main>;
  if (allowed === false)
    return (
      <main className="app-shell">
        <header className="app-header">
          <Link to="/">
            <Brand />
          </Link>
          <span className="eyebrow">ADMIN</span>
        </header>
        <section className="placeholder">
          <h1>Admin access required.</h1>
          <p>This console is limited to accounts with the admin role.</p>
          <Link className="primary-cta" to="/">
            Back to AtowIN
          </Link>
        </section>
      </main>
    );
  return (
    <main className="admin-shell">
      <header className="app-header">
        <Link to="/">
          <Brand />
        </Link>
        <span className="eyebrow">ATOWIN / ADMIN CONSOLE</span>
        <AccountSwitch />
        <button
          className="secondary-button"
          aria-label="Refresh all service requests"
          onClick={() => void refresh()}
          disabled={busy}
        >
          {busy ? "Refreshing…" : "Refresh"}
        </button>
      </header>
      <section className="admin-content">
        <AdminNav />
        <div className="admin-title">
          <div>
            <div className="eyebrow">LIVE OPERATIONS · AUTO-REFRESH 15 SEC</div>
            <h1>Service monitor</h1>
            <Balance />
            <p>Monitor assignments and review pending providers.</p>
          </div>
          <span className="live-indicator">LIVE</span>
        </div>
        <p>
          <Link className="primary-cta" to="/admin/providers">
            Review provider applications <ArrowRight size={14} />
          </Link>
        </p>
        <div className="metric-grid">
          <article>
            <span>Latest requests</span>
            <b>{rows.length}</b>
          </article>
          <article>
            <span>Searching</span>
            <b>{rows.filter((r) => r.status === "searching").length}</b>
          </article>
          <article>
            <span>Assigned</span>
            <b>{rows.filter((r) => r.provider_id !== null).length}</b>
          </article>
          <article>
            <span>Completed</span>
            <b>{rows.filter((r) => r.status === "completed").length}</b>
          </article>
        </div>
        {message && (
          <p role="alert" className="notice">
            {message}
          </p>
        )}
        <section className="admin-panel">
          <div className="panel-head">
            <h2>Service requests</h2>
            <label>
              Filter latest requests{" "}
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Reference, status or landmark"
              />
            </label>
            <span>{rows.length} latest</span>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Service</th>
                  <th>Status</th>
                  <th>Pickup and destination</th>
                  <th>Price</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {rows
                  .filter((r) =>
                    Object.values(r)
                      .join(" ")
                      .toLowerCase()
                      .includes(search.trim().toLowerCase()),
                  )
                  .map((r) => (
                    <tr key={r.id}>
                      <td>
                        <code>{r.id.slice(0, 8)}</code>
                        <small>
                          {r.customer_id.slice(0, 8)} ·{" "}
                          {r.provider_id?.slice(0, 8) ?? "unassigned"}
                        </small>
                      </td>
                      <td>
                        {r.service_type === "tow" ? "Towing" : "Fuel delivery"}
                      </td>
                      <td>
                        <span className={`status-pill status-${r.status}`}>
                          {r.status.replaceAll("_", " ")}
                        </span>
                      </td>
                      <td>
                        {r.pickup_label ?? "Landmark unavailable"}
                        {r.dropoff_label && (
                          <small>Drop-off: {r.dropoff_label}</small>
                        )}
                      </td>
                      <td>{r.price === null ? "Not priced" : `₹${r.price}`}</td>
                      <td>{new Date(r.created_at).toLocaleString("en-IN")}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {!rows.length && !busy && (
              <p className="empty-table">No requests have been submitted.</p>
            )}
          </div>
        </section>
        <Link className="text-link" to="/">
          Return to app
        </Link>
      </section>
    </main>
  );
}
function ServiceDesk({ provider = false }: { provider?: boolean }) {
  const rates = useRates();
  const path = useLocation().pathname;
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [service, setService] = useState<"tow" | "fuel">(
    path === "/app/fuel" ? "fuel" : "tow",
  );
  const [pickupLat, setPickupLat] = useState("13.0827");
  const [pickupLng, setPickupLng] = useState("80.2707");
  const [dropLat, setDropLat] = useState("13.0604");
  const [dropLng, setDropLng] = useState("80.2496");
  const [pickupLabel, setPickupLabel] = useState("");
  const [dropoffLabel, setDropoffLabel] = useState("");
  const [fuelType, setFuelType] = useState<"petrol" | "diesel">("petrol");
  const [litres, setLitres] = useState("5");
  const [jobs, setJobs] = useState<
    Array<{
      id: string;
      service_type: string;
      created_at: string;
      fuel_type: string | null;
      litres: number | null;
      pickup: string;
      pickup_label: string | null;
      dropoff_label: string | null;
    }>
  >([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [quote, setQuote] = useState<{
    price_inr: number;
    distance_km?: number;
  } | null>(null);
  useEffect(() => {
    if (supabase)
      supabase.auth.getSession().then(({ data }) => setSession(data.session));
  }, []);
  async function loadJobs() {
    if (!supabase || !session) return;
    setBusy(true);
    setNotice("");
    const { data, error } = await supabase.rpc("open_service_requests");
    if (error) {
      setJobs([]);
      setNotice(
        "You need an approved provider account. Go online from your provider dashboard and share GPS.",
      );
    } else setJobs((data ?? []) as typeof jobs);
    setBusy(false);
  }
  useEffect(() => {
    if (provider && session) {
      void loadJobs();
      const timer = setInterval(() => void loadJobs(), 5000);
      return () => clearInterval(timer);
    }
  }, [provider, session]);
  async function createRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !session) return;
    setBusy(true);
    setNotice("");
    if (!quote) {
      setNotice("Get a server price estimate before sending the request.");
      setBusy(false);
      return;
    }
    const { data, error } = await supabase.rpc(
      "create_priced_service_request",
      {
        p_service_type: service,
        p_pickup_lat: Number(pickupLat),
        p_pickup_lon: Number(pickupLng),
        p_pickup_label: pickupLabel.trim(),
        p_dropoff_lat: service === "tow" ? Number(dropLat) : null,
        p_dropoff_lon: service === "tow" ? Number(dropLng) : null,
        p_dropoff_label: service === "tow" ? dropoffLabel.trim() : null,
        p_fuel_type: service === "fuel" ? fuelType : null,
        p_litres: service === "fuel" ? Number(litres) : null,
      },
    );
    if (error) {
      setNotice(error.message);
      setBusy(false);
      return;
    }
    const requestId = (data as { id: string }).id;
    setQuote(null);
    navigate("/app/orders/" + requestId);
    setBusy(false);
  }
  async function getPriceEstimate() {
    if (
      !supabase ||
      pickupLabel.trim().length < 3 ||
      (service === "tow" && dropoffLabel.trim().length < 3)
    ) {
      setNotice("Enter pickup and drop-off landmarks before estimating.");
      return;
    }
    setBusy(true);
    setNotice("");
    setQuote(null);
    const { data, error } = await supabase.rpc("estimate_service_price", {
      p_service_type: service,
      p_pickup_lat: Number(pickupLat),
      p_pickup_lon: Number(pickupLng),
      p_dropoff_lat: service === "tow" ? Number(dropLat) : null,
      p_dropoff_lon: service === "tow" ? Number(dropLng) : null,
      p_fuel_type: service === "fuel" ? fuelType : null,
      p_litres: service === "fuel" ? Number(litres) : null,
    });
    if (error || typeof data?.price_inr !== "number")
      setNotice(
        error?.code === "42501"
          ? "Use a customer account to request service."
          : "Check your service details and map pins.",
      );
    else setQuote(data);
    setBusy(false);
  }
  async function accept(id: string) {
    if (!supabase) return;
    setBusy(true);
    setNotice("");
    const { data, error } = await supabase.rpc("accept_request", {
      p_request_id: id,
    });
    if (error) setNotice(error.message);
    else {
      navigate("/provider/job");
    }
    setBusy(false);
  }
  return (
    <main className="app-shell">
      <header className="app-header">
        <Link to="/">
          <Brand />
        </Link>
        <span className="eyebrow">
          {provider ? "PROVIDER DISPATCH" : "CUSTOMER REQUEST"}
        </span>
      </header>
      <section className="service-desk">
        <div className="eyebrow">
          ATOWIN / {provider ? "AVAILABLE REQUESTS" : "REQUEST ROADSIDE HELP"}
        </div>
        <h1>{provider ? "Open requests" : "Get roadside help"}</h1>
        {!session ? (
          <>
            <p>
              Sign in with Google to continue. Provider dispatch is limited to
              approved, online providers.
            </p>
            <Link className="primary-cta" to="/login">
              Continue with Google <ArrowRight size={16} />
            </Link>
          </>
        ) : provider ? (
          <>
            <p>
              Share GPS and stay online. Each matching request has a 30-second
              acceptance window.
            </p>
            <button
              className="primary-cta"
              disabled={busy}
              onClick={() => void loadJobs()}
            >
              {busy ? "Refreshing…" : "Refresh requests"}
            </button>
            <Position />
            <Link to="/provider">Provider dashboard</Link>
            <div className="job-list">
              {jobs.map((job) => (
                <article className="job-card" key={job.id}>
                  <b>
                    {job.service_type === "tow"
                      ? "Tow request"
                      : "Fuel request"}
                  </b>
                  <span>
                    {job.pickup_label ?? job.pickup}
                    {job.dropoff_label ? ` → ${job.dropoff_label}` : ""}
                    {job.fuel_type
                      ? ` · ${job.fuel_type} · ${job.litres} L`
                      : ""}
                  </span>
                  <small>{new Date(job.created_at).toLocaleString()}</small>
                  <button disabled={busy} onClick={() => void accept(job.id)}>
                    Accept request
                  </button>
                </article>
              ))}
              {!jobs.length && (
                <p>
                  No active offer. The Accept request button appears when a
                  nearby job is offered to you.
                </p>
              )}
            </div>
          </>
        ) : (
          <form onSubmit={createRequest}>
            <Balance />
            <fieldset
              className="request-form"
              style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
              disabled={busy}
            >
              <label>
                Service
                <select
                  value={service}
                  onChange={(e) => {
                    setService(e.target.value as "tow" | "fuel");
                    setQuote(null);
                  }}
                >
                  <option value="tow">Tow</option>
                  {ENABLE_FUEL_DELIVERY && <option value="fuel">Fuel</option>}
                </select>
              </label>
              <label>
                Pickup landmark or address
                <input
                  required
                  minLength={3}
                  maxLength={160}
                  placeholder="Near Phoenix Marketcity, Velachery, Chennai"
                  value={pickupLabel}
                  onChange={(e) => {
                    setPickupLabel(e.target.value);
                    setQuote(null);
                  }}
                />
              </label>
              <Lookup
                label={pickupLabel}
                choose={(name, lat, lon) => {
                  setPickupLabel(name);
                  setPickupLat(String(lat));
                  setPickupLng(String(lon));
                  setQuote(null);
                }}
              />
              <MapPreview
                label="Pickup"
                latitude={pickupLat}
                longitude={pickupLng}
                onSelect={(lat, lon) => {
                  setPickupLat(String(lat));
                  setPickupLng(String(lon));
                  setQuote(null);
                }}
              />
              {service === "tow" ? (
                <>
                  <label>
                    Drop-off landmark or address
                    <input
                      required
                      minLength={3}
                      maxLength={160}
                      placeholder="Near Government General Hospital, Park Town, Chennai"
                      value={dropoffLabel}
                      onChange={(e) => {
                        setDropoffLabel(e.target.value);
                        setQuote(null);
                      }}
                    />
                  </label>
                  <Lookup
                    label={dropoffLabel}
                    choose={(name, lat, lon) => {
                      setDropoffLabel(name);
                      setDropLat(String(lat));
                      setDropLng(String(lon));
                      setQuote(null);
                    }}
                  />
                  <MapPreview
                    label="Drop-off"
                    latitude={dropLat}
                    longitude={dropLng}
                    onSelect={(lat, lon) => {
                      setDropLat(String(lat));
                      setDropLng(String(lon));
                      setQuote(null);
                    }}
                  />
                </>
              ) : (
                <div className="coordinate-grid">
                  <label>
                    Fuel type
                    <select
                      value={fuelType}
                      onChange={(e) => {
                        setQuote(null);
                        setFuelType(e.target.value as "petrol" | "diesel");
                      }}
                    >
                      <option value="petrol">Petrol</option>
                      <option value="diesel">Diesel</option>
                    </select>
                  </label>
                  <label>
                    Litres
                    <input
                      required
                      type="number"
                      min="1"
                      max="100"
                      step="0.5"
                      value={litres}
                      onChange={(e) => {
                        setQuote(null);
                        setLitres(e.target.value);
                      }}
                    />
                  </label>
                </div>
              )}
              <p className="notice">
                {service === "tow"
                  ? "Towing · ₹" +
                    (rates?.tow ?? "—") +
                    "/km straight-line distance. Confirm both pins."
                  : "Fuel · ₹" +
                    (rates?.fuel ?? "—") +
                    "/L plus ₹" +
                    (rates?.delivery ?? "—") +
                    " delivery."}{" "}
                Credits are reserved when you send a request.
              </p>
              <button
                type="button"
                className="secondary-button"
                disabled={busy}
                onClick={() => void getPriceEstimate()}
              >
                {busy && !quote ? "Checking price…" : "Get price estimate"}
              </button>
              {quote && (
                <p className="notice">
                  Estimated total:{" "}
                  <strong>₹{quote.price_inr.toLocaleString("en-IN")}</strong>
                  {quote.distance_km ? ` · ${quote.distance_km} km` : ""}. Final
                  service request is priced again on the server.
                </p>
              )}
              <button className="primary-cta" disabled={busy || !quote}>
                {busy && quote ? "Sending…" : "Send request"}{" "}
                <ArrowRight size={16} />
              </button>
            </fieldset>
          </form>
        )}
        {notice && (
          <p role="status" className="notice">
            {notice}
          </p>
        )}
        <Link className="text-link" to="/">
          Back to home
        </Link>
      </section>
    </main>
  );
}
function RouteView() {
  const loc = useLocation();
  const route =
    screens.find((s) => s.path === loc.pathname) ??
    (loc.pathname.startsWith("/app/orders/")
      ? screens.find((s) => s.id === "order-detail")
      : undefined);
  if (
    !route ||
    (route.role.includes("Swiggy") && !ENABLE_SWIGGY) ||
    (route.id === "fuel-request" && !ENABLE_FUEL_DELIVERY)
  )
    return <Placeholder title="We can’t find that page" role="404 / ERROR" />;
  if (route.id === "privacy") return <PublicPolicy kind="privacy" />;
  if (route.id === "terms") return <PublicPolicy kind="terms" />;
  if (route.id === "onboarding") return <Onboarding />;
  if (route.id === "signup") return <ProviderApplication />;
  if (route.id === "home-map" || route.id === "choose-service")
    return <CustomerHome />;
  if (route.id === "provider-home") return <ProviderHome />;
  if (route.id === "payment") return <Balance history />;
  if (route.id === "earnings" || route.id === "payouts")
    return <Balance history title="Earnings and payouts" />;
  if (route.id === "support") return <Support />;
  if (
    route.id === "admin-dashboard" ||
    route.id === "provider-approvals" ||
    route.id === "admin-live-map" ||
    route.id === "pricing-zones" ||
    route.id === "user-management" ||
    route.id === "disputes"
  )
    return <AdminConsole />;
  return <Placeholder title={route.name} role={route.role} />;
}
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route path="/app/tow" element={<ServiceDesk />} />
      {ENABLE_FUEL_DELIVERY && (
        <Route path="/app/fuel" element={<ServiceDesk key="fuel" />} />
      )}
      <Route path="/app/orders" element={<Jobs />} />
      <Route path="/app/orders/:id" element={<Jobs />} />
      {["/app/tracking", "/app/searching", "/app/complete"].map((path) => (
        <Route key={path} path={path} element={<Jobs />} />
      ))}
      {["/provider/job", "/provider/complete", "/provider/history"].map(
        (path) => (
          <Route key={path} path={path} element={<Jobs provider />} />
        ),
      )}
      <Route path="/provider/kyc" element={<ProviderApplication />} />
      <Route path="/provider/verification" element={<ProviderHome />} />
      <Route path="/app/estimate" element={<ServiceDesk />} />
      <Route path="/provider/incoming" element={<ServiceDesk provider />} />
      <Route path="/app" element={<CustomerHome />} />
      <Route path="/admin/*" element={<AdminConsole />} />
      {screens
        .filter(
          (s) =>
            s.path !== "/" &&
            s.id !== "login" &&
            (ENABLE_SWIGGY || !s.role.includes("Swiggy")) &&
            (ENABLE_FUEL_DELIVERY || s.id !== "fuel-request"),
        )
        .map((s) => (
          <Route key={s.id} path={s.path} element={<RouteView />} />
        ))}
      <Route
        path="*"
        element={
          <Placeholder title="We can’t find that page" role="404 / ERROR" />
        }
      />
    </Routes>
  );
}
