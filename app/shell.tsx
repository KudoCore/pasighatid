"use client";
import { useState, useEffect, useRef } from "react";
import Information, { Preferences } from "./information";
import { Login } from "./staff";
import dynamic from "next/dynamic";
import {
  MapPin,
  ChevronDown,
  LocateFixed,
  BusFront,
  UsersRound,
  Menu,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  CircleHelp,
  Ban,
  List,
  Map as MapIcon,
  LogIn,
  ArrowLeftRight,
  X,
} from "lucide-react";
import { Snapshot, Stop, Bus, meters, clock, status } from "@/lib/model";
const MapView = dynamic(() => import("./map"), { ssr: false });
export function Brand() {
  return (
    <a href="/" className="brand" aria-label="Pasig HATID">
      <svg width="46" height="46" viewBox="0 0 50 50">
        <path d="M7 31V13Q7 5 15 5H35Q43 5 43 13V31Q25 41 7 31" fill="white" />
        <rect x="11" y="13" width="28" height="12" rx="2" fill="#0E2F66" />
        <path
          d="M21 9H29"
          stroke="#0E2F66"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <g fill="#0E2F66">
          <circle cx="15" cy="30" r="2.2" />
          <circle cx="35" cy="30" r="2.2" />
        </g>
        <path d="M1 35C19 30 27 47 49 33C34 55 14 36 1 41" fill="#53c1ff" />
      </svg>
      <span>
        HAT<i>i</i>D
      </span>
    </a>
  );
}
export function Capacity({
  bus: b,
  en,
  limit,
}: {
  bus: Bus;
  en: boolean;
  limit: number;
}) {
  const key = status(b, limit),
    Icon = {
      full: Ban,
      limited: AlertCircle,
      available: CheckCircle2,
      unknown: CircleHelp,
    }[key];
  return (
    <span className={"state " + key}>
      <Icon size={15} />
      {
        {
          full: en ? "Full" : "Puno",
          limited: en ? "Limited seats" : "Kaunti na lang",
          available: en ? "Available" : "May bakante",
          unknown: en ? "Unknown" : "Di matukoy",
        }[key]
      }
    </span>
  );
}
export default function Shell({
  initial,
  en,
  path,
  demo = false,
}: {
  demo?: boolean;
  initial: Snapshot;
  en: boolean;
  path: string;
}) {
  const [data, update] = useState(initial),
    [network, setNetwork] = useState(false),
    [nav, menu] = useState(false);
  const T = (a: string, b: string) => (en ? b : a),
    href = (url: string) => url + (en ? "?lang=en" : "");
  useEffect(() => {
    document.documentElement.lang = en ? "en" : "fil";
    if (
      path &&
      path !== "404" &&
      !path.startsWith("stops/") &&
      !path.startsWith("routes")
    )
      return;
    const channel = new EventSource("/api/v1/stream");
    channel.onmessage = (e) => {
      try {
        const d = JSON.parse(e.data);
        if (d.stops) {
          update(d);
          setNetwork(false);
        }
      } catch {}
    };
    channel.onerror = () => setNetwork(true);
    return () => channel.close();
  }, [en, path]);
  return (
    <>
      <a className="skip" href="#main">
        {T("Lumaktaw sa nilalaman", "Skip to content")}
      </a>
      <header>
        <div className="wrap top">
          <Brand />
          <div className="demo">
            <i />
            {data.field ? T("Pilot", "Pilot") : T("Pagsasanay", "Training")}
          </div>
          <nav className={nav ? "open" : ""}>
            <a href={href("/routes")}>{T("Mga ruta", "Routes")}</a>
            <a href={href("/how-it-works")}>
              {T("Paano gamitin", "How it works")}
            </a>
            <a href={href("/contact")}>{T("Tulong", "Help")}</a>
          </nav>
          <div className="lang">
            <a aria-current={!en} href={"/" + path}>
              FIL
            </a>
            <span>|</span>
            <a aria-current={en} href={"/" + path + "?lang=en"}>
              EN
            </a>
          </div>
          <a className="signin" href={href("/staff/login")}>
            <LogIn size={18} /> Staff sign-in
          </a>
          <button
            className="hamburger"
            aria-label={T("Buksan ang menu", "Toggle menu")}
            aria-expanded={nav}
            onClick={() => menu(!nav)}
          >
            {nav ? <X /> : <Menu />}
          </button>
        </div>
        <svg
          className="wave"
          viewBox="0 0 1440 16"
          preserveAspectRatio="none"
          aria-hidden
        >
          <path d="M0 4 Q220 -5 468 6 T970 6 T1440 4V16H0Z" fill="#118df0" />
          <path d="M0 5 Q220 1 468 10 T970 10 T1440 5V16H0Z" fill="#f2f6fb" />
        </svg>
      </header>
      <main id="main" className="wrap">
        {network && (
          <p className="notice" role="alert">
            {T(
              "Walang koneksyon. Huling datos ang nakikita mo.",
              "Offline. Showing last known data.",
            )}{" "}
            <button onClick={() => location.reload()}>
              {T("Subukan muli", "Retry")}
            </button>
          </p>
        )}
        {path && (
          <div className="crumb">
            <a href={href("/")}>{T("Simula", "Home")}</a> /{" "}
            {path.includes("/") && !path.startsWith("staff") && (
              <>
                <a
                  href={href(
                    path.startsWith("contact") ? "/contact" : "/routes",
                  )}
                >
                  {path.startsWith("contact")
                    ? T("Tulong", "Help")
                    : T("Mga ruta", "Routes")}
                </a>{" "}
                /{" "}
              </>
            )}
            <button
              onClick={() =>
                history.length > 1 ? history.back() : location.assign(href("/"))
              }
            >
              {T("Bumalik", "Back")}
            </button>
          </div>
        )}
        {path === "404" && (
          <p className="notice">
            404 · {T("Hindi nakita ang pahina.", "Page not found.")}
          </p>
        )}
        {path === "staff/login" ? (
          <Login demo={demo} en={en} />
        ) : !path || path === "404" || path.startsWith("stops/") ? (
          !data.routes.length || !data.stops.length ? (
            <section className="page">
              <h1>{T("Wala pang ruta", "Routes unavailable")}</h1>
              <p>
                {T(
                  "Hinihintay ang kumpirmasyon ng mga hintuan.",
                  "Waiting for verified stop information.",
                )}
              </p>
            </section>
          ) : (
            <Finder
              key={data.routes.map((r) => r.id).join()}
              data={
                network
                  ? {
                      ...data,
                      buses: data.buses.map((b) => ({
                        ...b,
                        tracking: false,
                        etas: Object.fromEntries(
                          Object.keys(b.etas).map((k) => [k, null]),
                        ),
                      })),
                    }
                  : data
              }
              en={en}
              path={path === "404" ? "" : path}
            />
          )
        ) : (
          <Information data={data} en={en} path={path} />
        )}
      </main>
      <footer className="wrap">
        <div>
          <strong>TakipBato</strong> ·{" "}
          {T("Proyektong pang-akademiko", "Academic project")} · Pasig Catholic
          College
        </div>
        <div className="links">
          {Object.entries({
            about: T("Tungkol", "About"),
            "case-study": T("Pag-aaral", "Case study"),
            privacy: T("Pagkapribado", "Privacy"),
            terms: T("Mga tuntunin", "Terms"),
            cookies: "Cookies",
            "refund-policy": T("Refund", "Refunds"),
          }).map(([key, v]) => (
            <a key={key} href={href("/" + key)}>
              {v}
            </a>
          ))}
        </div>
      </footer>
      {!path.startsWith("staff") && <Preferences en={en} />}
    </>
  );
}
export function Finder({
  data,
  en,
  path,
}: {
  data: Snapshot;
  en: boolean;
  path: string;
}) {
  const T = (a: string, b: string) => (en ? b : a);
  const start =
    data.stops.find((s) => s.id === path.split("/")[1]) ||
    data.stops.find((s) => s.id === "rosario") ||
    data.stops.find((s) => data.routes.some((r) => r.stops.includes(s.id))) ||
    data.stops[0];
  const [id, setId] = useState(start.id),
    [route, choose] = useState(
      data.routes.find((r) => r.stops.includes(id))?.id || data.routes[0].id,
    ),
    [chosen, setChosen] = useState(!!path),
    [query, setQ] = useState(start.name),
    [open, setOpen] = useState(false),
    [index, highlight] = useState(0),
    [msg, setMsg] = useState(""),
    [showMap, mode] = useState(true),
    [loc, setLoc] = useState(false),
    [panel, setPanel] = useState(false),
    [below, setBelow] = useState(false);
  const input = useRef<HTMLInputElement>(null),
    map = useRef<HTMLDivElement>(null),
    head = useRef<HTMLHeadingElement>(null);
  const stop = data.stops.find((s) => s.id === id) || start,
    line = data.routes.find((r) => r.id === route) || data.routes[0],
    byId = (s: string) => data.stops.find((t) => t.id === s)!;
  const options = data.stops.filter(
    (s) =>
      query === stop.name ||
      s.name.toLowerCase().includes(query.toLowerCase().trim()),
  );
  const incoming = data.buses
    .filter((b) => id in b.etas)
    .sort((a, b) => (a.etas[id] ?? Infinity) - (b.etas[id] ?? Infinity));
  const select = (s: Stop, commit = true) => {
    setId(s.id);
    setQ(s.name);
    highlight(0);
    setOpen(false);
    setMsg("");
    setLoc(false);
    if (!line.stops.includes(s.id))
      choose(
        data.routes.find((r) => r.stops.includes(s.id))?.id ||
          data.routes[0].id,
      );
    if (commit) {
      setChosen(true);
      requestAnimationFrame(() => head.current?.focus({ preventScroll: true }));
    }
  };
  function search() {
    const s =
      data.stops.find(
        (s) => s.name.toLowerCase() === query.trim().toLowerCase(),
      ) || (options.length === 1 ? options[0] : null);
    if (!s) {
      setMsg(
        T("Pumili ng hintuan sa listahan.", "Choose a stop from the list."),
      );
      input.current?.focus();
      return;
    }
    try {
      if (localStorage.getItem("hatid-choice") === "yes")
        void fetch("/api/v1/metrics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: '{"consent":true}',
        }).catch(() => {});
    } catch {}
    select(s);
    requestAnimationFrame(() => head.current?.focus());
  }
  function locate() {
    const fail = () =>
      setMsg(
        T(
          "Hindi makuha ang lokasyon. Pumili ng hintuan.",
          "Location unavailable. Select a stop manually.",
        ),
      );
    if (!navigator.geolocation) return fail();
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const dist = (s: Stop) =>
          meters(s, { lat: p.coords.latitude, lng: p.coords.longitude });
        select([...data.stops].sort((a, b) => dist(a) - dist(b))[0]);
      },
      fail,
      { timeout: 8000 },
    );
  }
  useEffect(() => {
    const handle = () =>
      setBelow(
        !!map.current &&
          map.current.getBoundingClientRect().top < window.innerHeight / 2,
      );
    window.addEventListener("scroll", handle);
    return () => window.removeEventListener("scroll", handle);
  }, []);
  return (
    <>
      <div className={"home " + (showMap ? "" : "only")}>
        <section className="finder" aria-label={T("Mga hintuan", "Bus stops")}>
          <div className="eyebrow">
            <BusFront size={19} />
            PASIG CITY <i /> LIBRENG SAKAY
          </div>
          <h1 tabIndex={-1} ref={head}>
            {chosen
              ? stop.name
              : T("Saan ka sasakay?", "Where will you board?")}
          </h1>
          {!chosen ? (
            <form
              method="post"
              onSubmit={(e) => {
                e.preventDefault();
                search();
              }}
            >
              <label htmlFor="stop">
                {T("Pangalan ng hintuan", "Stop name")}
              </label>
              <div className="combo">
                <MapPin />
                <input
                  ref={input}
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={open}
                  aria-controls="options"
                  aria-activedescendant={
                    open && options[index] ? "opt" + index : undefined
                  }
                  id="stop"
                  value={query}
                  autoComplete="off"
                  placeholder={T("Maghanap ng hintuan", "Find a stop")}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setOpen(true);
                    highlight(0);
                    setMsg("");
                  }}
                  onFocus={(e) => {
                    highlight(
                      Math.max(
                        0,
                        options.findIndex((s) => s.id === id),
                      ),
                    );
                    e.target.select();
                    setOpen(true);
                  }}
                  onClick={() => setOpen(true)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setOpen(false);
                    if (e.key.startsWith("Arrow")) {
                      e.preventDefault();
                      setOpen(true);
                      const n = Math.min(
                        options.length - 1,
                        Math.max(0, index + (e.key === "ArrowDown" ? 1 : -1)),
                      );
                      highlight(n);
                      document
                        .getElementById("opt" + n)
                        ?.scrollIntoView({ block: "nearest" });
                    }
                    if (e.key === "Enter" && open && options[index]) {
                      e.preventDefault();
                      select(options[index]);
                    }
                  }}
                  onBlur={() => setOpen(false)}
                />
                <button
                  aria-label={T("Mga pagpipilian", "Show stops")}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    input.current?.focus();
                    setOpen(!open);
                  }}
                >
                  <ChevronDown />
                </button>
                <div id="options" role="listbox" hidden={!open}>
                  {options.map((s, i) => (
                    <div
                      role="option"
                      id={"opt" + i}
                      key={s.id}
                      aria-selected={i === index}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => select(s)}
                    >
                      {s.name}
                    </div>
                  ))}
                  {!options.length && <p>{T("Walang tugma", "No matches")}</p>}
                </div>
              </div>
              <button className="primary wide">
                <BusFront size={21} />
                {T("Tingnan ang mga bus", "View buses")}
              </button>
              <button
                className="location"
                type="button"
                onClick={() => setLoc(!loc)}
              >
                <LocateFixed size={20} />
                {T("Gamitin ang lokasyon ko", "Use my location")}
              </button>
              {loc && (
                <div className="notice">
                  {T(
                    "Sa device lang hahanapin ang pinakamalapit na hintuan. Hindi ka isasama sa bilang ng naghihintay.",
                    "Your device will find the nearest stop. This does not count you as waiting.",
                  )}{" "}
                  <button type="button" onClick={locate}>
                    {T("Magpatuloy", "Continue")}
                  </button>
                </div>
              )}
              {msg && <p role="alert">{msg}</p>}
            </form>
          ) : (
            <div className="choice">
              <p>
                {line.stops.includes(id)
                  ? T("Papuntang ", "Towards ") + line.destination
                  : T("Walang ruta", "No route")}
              </p>
              <button
                onClick={() => {
                  setChosen(false);
                  requestAnimationFrame(() => input.current?.focus());
                }}
              >
                <ArrowLeftRight size={18} />
                {T("Palitan ang hintuan", "Change stop")}
              </button>
              {stop.verified && (
                <a
                  href={
                    "https://www.google.com/maps/dir/?api=1&destination=" +
                    stop.lat +
                    "," +
                    stop.lng
                  }
                >
                  {T("Direksyon", "Directions")}
                </a>
              )}
            </div>
          )}
          <div className="departures" key={id}>
            <div className="spread">
              <h2>
                {T("Susunod sa", "Next at")} {stop.name}
              </h2>
              <small>{clock(data.at)}</small>
            </div>
            {incoming.map((b, i) => {
              const eta = b.etas[id],
                remaining = b.capacity - b.onboard;
              const dest = data.routes.find(
                (r) => r.id === b.route,
              )?.destination;
              return (
                <article
                  className={i === 0 ? "nextRide" : "laterRide"}
                  key={b.id}
                >
                  <div className="tripTitle">
                    <BusFront size={18} /> Bus {b.id} <ArrowRight size={16} />{" "}
                    <strong>{dest}</strong>
                  </div>
                  <div
                    className="rideTime"
                    key={String(eta)}
                    aria-live={i === 0 ? "polite" : "off"}
                  >
                    {eta === null ? (
                      <small>{T("Walang GPS", "GPS unavailable")}</small>
                    ) : eta === 0 ? (
                      <small>{T("Nasa hintuan", "At stop")}</small>
                    ) : (
                      <>
                        {eta}
                        <span> min</span>
                      </>
                    )}
                  </div>
                  {i === 0 && <div className="coach" aria-hidden="true" />}
                  <div className="seats">
                    <Capacity bus={b} limit={data.limited} en={en} />
                    <span>
                      {remaining > 0
                        ? remaining + T(" bakante", " free")
                        : T("Walang bakante", "No seats")}
                    </span>
                  </div>
                  <details className="rideInfo">
                    <summary>{T("Detalye", "Details")}</summary>
                    {b.onboard}/{b.capacity} {T("sakay", "on board")} · GPS{" "}
                    {b.fix ? clock(b.fix) : "—"}
                    {eta === null && (
                      <p>
                        {T(
                          "Hindi pa matukoy ang oras ng dating",
                          "Arrival time unavailable",
                        )}
                      </p>
                    )}
                    <a href={`/routes/${b.route}${en ? "?lang=en" : ""}`}>
                      {T("Tingnan ang ruta", "View route")}
                    </a>
                  </details>
                </article>
              );
            })}
            {!incoming.length && (
              <p className="notice">
                {T(
                  "Walang paparating na bus dito. Pumili ng ibang hintuan.",
                  "No incoming buses here. Try another stop.",
                )}
              </p>
            )}
            {!data.field && (
              <div className="waiting">
                <UsersRound size={18} />{" "}
                {T("Tinatayang naghihintay", "Estimated waiting")} ·{" "}
                {stop.waiting}
              </div>
            )}
          </div>
        </section>
        <div className="mapbox" ref={map} id="map">
          {showMap && (
            <MapView
              data={data}
              route={route}
              selected={id}
              onPick={select}
              en={en}
            />
          )}
          <div className="mapActions">
            <button
              className="routeButton"
              aria-expanded={panel}
              onClick={() => setPanel(!panel)}
            >
              <span className="routeNum">{line.id}</span>
              <div>
                <small>
                  {T("Ruta", "Route")} {line.id}
                </small>
                {byId(line.stops[0]).name} <ArrowRight size={16} />{" "}
                {line.destination}
              </div>
              <ChevronDown size={19} />
            </button>
            <button
              className="listBtn"
              onClick={() => {
                mode(!showMap);
                setPanel(false);
              }}
            >
              {showMap ? <List /> : <MapIcon />}
              {showMap ? T("Listahan", "List") : T("Mapa", "Map")}
            </button>
          </div>
          {(panel || !showMap) && (
            <div className="routeList">
              {data.routes.map((r) => (
                <button
                  key={r.id}
                  aria-pressed={route === r.id}
                  onClick={() => {
                    choose(r.id);
                    if (!r.stops.includes(id)) select(byId(r.stops[0]));
                    setPanel(false);
                  }}
                >
                  {r.id} · {r.destination}
                </button>
              ))}
              <ol>
                {line.stops.map((s) => (
                  <li key={s}>
                    <button
                      aria-current={s === id}
                      onClick={() => {
                        select(byId(s));
                        setPanel(false);
                      }}
                    >
                      {byId(s).name}
                    </button>
                  </li>
                ))}
              </ol>
              <a href={"/routes/" + route + (en ? "?lang=en" : "")}>
                {T("Detalye ng ruta", "Route details")} →
              </a>
            </div>
          )}
          {showMap && (
            <div className="legend">
              <span>
                <i className="miniLine" />
                {T("Ruta", "Route")}
              </span>
              <span>
                <i className="point" />
                {T("Hintuan", "Stop")}
              </span>
              <span>
                <BusFront size={18} />
                Bus
              </span>
              <span>
                <MapPin size={18} color="#087de8" />
                {T("Napili", "Selected")}
              </span>
            </div>
          )}
        </div>
      </div>
      <div className="after">
        <div>
          <AlertCircle size={17} />
          {data.field
            ? T(
                "Tantiya ang oras at bilang ng bakante.",
                "Arrival times and free seats are estimates.",
              )
            : T(
                "Simulasyon lamang. Hindi aktuwal na datos ng Pasig City.",
                "Simulation only. No live Pasig City data.",
              )}
        </div>
        <span>
          {T("Huling update", "Last update")} · {clock(data.at)} PHT
        </span>
      </div>
      <button
        className="sticky primary"
        onClick={() =>
          below ? window.scrollTo(0, 0) : map.current?.scrollIntoView()
        }
      >
        {below ? <List /> : <MapIcon />}
        {below
          ? T("Bumalik sa listahan", "Back to list")
          : showMap
            ? T("Tingnan ang mapa", "View map")
            : T("Mga hintuan", "Stops")}
      </button>
    </>
  );
}
