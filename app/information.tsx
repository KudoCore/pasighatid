"use client";
import { useRef, useState, useEffect } from "react";
import { Snapshot } from "@/lib/model";
import { titles } from "@/lib/pages";
import { ArrowRight, Play, Pause, RotateCcw } from "lucide-react";
export default function Information({
  path,
  en,
  data,
}: {
  path: string;
  en: boolean;
  data: Snapshot;
}) {
  const T = (a: string, b: string) => (en ? b : a),
    href = (s: string) => "/" + s + (en ? "?lang=en" : "");
  const r = data.routes.find((r) => "routes/" + r.id === path);
  const faqs = [
    [
      T("Paano ako hahanap ng bus?", "How do I find a bus?"),
      T(
        "Piliin ang hintuan at pindutin ang “Tingnan ang mga bus”. Tingnan ang destinasyon at oras bago sumakay.",
        "Choose a stop and select “View buses”. Check the destination and estimated arrival.",
      ),
    ],
    [
      T("Kailangan ba ang lokasyon ko?", "Do I need to share my location?"),
      T(
        "Hindi. Puwedeng mag-type ng hintuan. Kapag pumayag ka, sa device mo lang hahanapin ang pinakamalapit na hintuan.",
        "No. Type a stop name or allow a one-time search for the closest stop on your device.",
      ),
    ],
    [
      T(
        "Paano tinatantiya ang bilang ng naghihintay?",
        "How is the waiting estimate calculated?",
      ),
      T(
        "Sa simulasyon, isang beses lang binibilang ang bawat pumayag na gumagamit ng app sa loob ng hangganan ng hintuan. Hindi kasama ang paghahanap sa website. Walang reserbasyon.",
        "The simulation counts each consenting app user inside a stop boundary once. Web searches do not count or reserve a place.",
      ),
    ],
    [
      T("Paano kung puno na ang bus?", "What if the bus is full?"),
      T(
        "Tingnan ang susunod na bus na may bakante. Sundin ang gabay ng tauhan sa hintuan.",
        "Check the next bus with available space and follow staff instructions.",
      ),
    ],
    [
      T(
        "Paano kung hindi mabasa ang Pasig Pass?",
        "What if my Pasig Pass cannot be read?",
      ),
      T(
        "Magpatulong sa konduktor. Sa demo, puwedeng itama ng konduktor ang bilang. Ang opisyal na patakaran ay dapat kumpirmahin sa CTDMO.",
        "Ask the conductor. The demo lets conductors correct the count. Confirm actual boarding policy with CTDMO.",
      ),
    ],
  ];
  const [busy, wait] = useState(false),
    [error, set] = useState(""),
    id = useRef(""),
    film = useRef<HTMLVideoElement>(null),
    [playing, play] = useState(false);
  const [ready, enable] = useState(false);
  useEffect(() => enable(true), []);
  const article: Record<string, string[][]> = {
    about: [
      [
        "TakipBato · Pasig Catholic College",
        T(
          "Ang HATID ay Headcount and Arrival Tracking for Intelligent Dispatch. Isa itong proyektong pang-akademiko para pag-aralan ang Libreng Sakay ng Pasig. Simulasyon ang lahat ng biyahe.",
          "HATID stands for Headcount and Arrival Tracking for Intelligent Dispatch. This academic project explores Pasig’s Libreng Sakay service. Every trip here is simulated.",
        ),
      ],
    ],
    "case-study": [
      [
        T("Nakita sa kasalukuyang proseso", "Observed process"),
        T(
          "Ayon sa pag-aaral ng grupo, isinusulat ang impormasyon sa papel at muling inililipat sa spreadsheet. Manu-mano ang bilang. Sa Viber ipinapadala ang utos. Kulang ang datos sa bawat hintuan.",
          "The team’s field study describes paper forms retyped into spreadsheets, hand counts and instructions in Viber. Route totals hide how many people are waiting at each stop.",
        ),
      ],
      [
        T("Panukala", "Proposal"),
        T(
          "Pagsamahin ang mga scan, lokasyon ng bus at kumpirmasyon ng drayber. Ihiwalay ang pagtatantiya ng naghihintay sa aktuwal na pagsakay.",
          "Connect scans, bus positions and driver acknowledgement. Keep estimated demand separate from boarding events.",
        ),
      ],
      [
        T("Pagsubok sa demo", "Demo evidence"),
        T(
          "Sa pagsubok sa Bus 12, dalawang beses ipinadala ang parehong scan. Isang sakay lang ang naidagdag mula 15 hanggang 16.",
          "In a Bus 12 test, replaying the same scan added one boarding. Occupancy rose from 15 to 16.",
        ),
      ],
      [
        T("Susunod na pagsusuri", "Future evaluation"),
        T(
          "Sukatin ang bahagdan ng dobleng tala, karaniwang laki ng diperensya ng tantiya at tunay na oras, at median na tagal mula utos hanggang kumpirmasyon. Wala pang resulta sa aktuwal na serbisyo.",
          "Measure duplicate records divided by total records, mean absolute minutes between predicted and observed arrival, and median seconds from command to acknowledgement. Field results are pending.",
        ),
      ],
    ],
    privacy: [
      [
        T("Impormasyon at gamit", "What we use"),
        T(
          "Ang lokasyon para sa paghahanap ay nasa device mo lamang. Sa demo ng app, pansamantala ang ID at hintuan para sa tantiya. Itinatago ang test email at mensahe sa lokal na database nang hanggang pitong araw habang tumatakbo ang worker. Gumamit lamang ng gawa-gawang datos.",
          "A location lookup stays on your device. The app simulator temporarily pairs a test ID and stop to estimate waiting. Test enquiries store email and message in the local database for up to seven days while the worker runs. Use synthetic data only.",
        ),
      ],
      [
        T("Pagtingin at pagbura", "Access and deletion"),
        T(
          "Mga awtorisadong tagasuri lamang ang dapat tumingin sa mga tala ng pagsusulit. Naka-mask ang mga ID ng pasahero. Nabubura sa pag-reset ang mga test account, scan at audit log. Para sa pagtingin, pagwawasto, pagtutol o pagbura, makipag-ugnayan sa tagapangasiwa ng demo. Wala pang opisyal na contact.",
          "Only authorized testers should access the records. Passenger IDs are masked by default. Reset deletes test accounts, scans and audit entries. Ask the demo facilitator for access, correction, objection or deletion. A public rights contact is pending.",
        ),
      ],
    ],
    terms: [
      [
        T("Para sa pag-aaral", "Academic use"),
        T(
          "Mga halimbawa lamang ang mga hintuan, oras at bilang. Walang garantiya ng upuan. Sundin ang opisyal na abiso sa aktuwal na pagbiyahe. Huwag magsumite ng totoong personal na datos.",
          "Stops, times and counts are illustrative. Seats are never guaranteed. Follow official notices for travel. Do not submit real personal data.",
        ),
      ],
    ],
    cookies: [
      [
        T("Mga kinakailangang setting", "Essential settings"),
        T(
          "Ginagamit ng kawani ang cookies para sa ligtas na pag-sign in. Nasa browser ang pasya mo tungkol sa analytics. Lokal ang mapa, mga font at video. Walang naka-configure na analytics sa demo.",
          "Staff sessions use security cookies. Your browser stores your analytics choice. The map, fonts and video are local. Analytics is unconfigured in this demo.",
        ),
      ],
    ],
    "refund-policy": [
      [
        T("Walang bayad", "No payments"),
        T(
          "Hindi nangongolekta ng pamasahe o anumang bayad ang demo. Walang kailangang i-refund.",
          "The prototype collects no fares or payments. Refunds do not apply.",
        ),
      ],
    ],
  };
  if (data.field) {
    faqs[2][1] = T(
      "Wala pang bilang ng naghihintay. Hindi ka binibilang sa paghahanap.",
      "Waiting estimates are unavailable. Searching never counts you as waiting.",
    );
    faqs[4][1] = T(
      "Magtanong sa konduktor tungkol sa patakaran sa pagsakay.",
      "Ask the conductor about current boarding rules.",
    );
    article.about = [
      [
        "TakipBato · Pasig Catholic College",
        T(
          "Tumutulong ang HATID sa paghahanap ng bus at pagsubaybay sa mga biyahe.",
          "HATID helps riders find buses and staff coordinate trips.",
        ),
      ],
    ];
    article.privacy = [
      [
        T("Lokasyon", "Location"),
        T(
          "Sa device lang ang paghahanap. Ibinabahagi ng tauhan ang lokasyon ng bus habang bumibiyahe. Para sa mga kahilingan, lumapit sa tagapangasiwa.",
          "Stop lookup stays on your device. Crew share their phone position publicly during a trip. Staff actions and trip counts are logged. Contact the pilot supervisor for data requests.",
        ),
      ],
    ];
    article.terms = [
      [
        "HATID",
        T(
          "Tantiya ang oras at bakante. Sundin ang mga tagubilin ng tauhan.",
          "Times and seats are estimates. Follow crew instructions.",
        ),
      ],
    ];
    if (path.startsWith("contact"))
      return (
        <article className="page">
          <h1>{T("Tulong", "Help")}</h1>
          <p>
            {T(
              "Para sa tulong sa pagsakay, lumapit sa konduktor.",
              "Ask the conductor for boarding assistance.",
            )}
          </p>
          <a href={href("how-it-works")}>
            {T("Karaniwang tanong", "Frequently asked questions")}
          </a>
        </article>
      );
  }
  return (
    <article className="page">
      <h1>
        {r
          ? data.stops.find((s) => s.id === r.stops[0])?.name +
            " → " +
            r.destination
          : titles[path]?.[en ? 1 : 0]}
      </h1>
      {["privacy", "terms", "cookies", "refund-policy"].includes(path) && (
        <p className="notice">
          {T("Burador para sa pagsusuri", "Draft for review")}
        </p>
      )}
      {path === "routes" &&
        data.routes.map((line) => (
          <a
            className="routeLink"
            href={href("routes/" + line.id)}
            key={line.id}
          >
            <span className="routeNum">{line.id}</span>
            {data.stops.find((s) => s.id === line.stops[0])?.name} →{" "}
            {line.destination}
            <ArrowRight />
          </a>
        ))}
      {r && (
        <ol>
          {r.stops.map((s) => (
            <li key={s}>
              <a href={href("stops/" + s)}>
                {data.stops.find((a) => a.id === s)?.name}
              </a>
            </li>
          ))}
        </ol>
      )}
      {!data.field && (r || path === "routes") && (
        <p>
          {T(
            "Mga halimbawang hintuan at direksyon lamang. Hinihintay pa ang kumpirmasyon ng mga lokasyon.",
            "Illustrative stops and directions. Verified locations are pending.",
          )}
        </p>
      )}
      {path === "how-it-works" && (
        <>
          <video
            ref={film}
            muted
            playsInline
            preload="none"
            poster="/poster.png"
            onPlay={() => play(true)}
            onPause={() => play(false)}
            aria-label={T("Halimbawa ng pagsakay", "Boarding simulation")}
          >
            <source src="/ride.webm" type="video/webm" />
            <source src="/ride.mp4" type="video/mp4" />
          </video>
          <div>
            <button
              disabled={!ready}
              className="primary"
              onClick={() =>
                playing ? film.current?.pause() : film.current?.play()
              }
            >
              {playing ? <Pause /> : <Play />}
              {playing ? T("I-pause", "Pause") : T("I-play", "Play")}
            </button>
            <button
              disabled={!ready}
              onClick={() => {
                film.current!.currentTime = 0;
                film.current?.play();
              }}
            >
              <RotateCcw />
              {T("Ulitin", "Replay")}
            </button>
          </div>
          <p>
            {T(
              "Sa halimbawang ito, isang pasaherong pumayag ang binilang sa hintuan. Paparating ang bus sa loob ng 6 na minuto. Pagka-scan, naging 16/28 ang sakay mula 15/28 at inalis siya sa bilang ng naghihintay.",
              "In this example, one person consents and counts once at the stop. The bus is six minutes away. A boarding scan changes 15/28 to 16/28 and closes the waiting session.",
            )}
          </p>
          <h2>{T("Mga karaniwang tanong", "Frequently asked questions")}</h2>
          {faqs.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
          <a href={href("contact")}>{T("Humingi ng tulong", "Get help")}</a>
        </>
      )}
      {article[path]?.map(([h, p]) => (
        <section key={h}>
          <h2>{h}</h2>
          <p>{p}</p>
        </section>
      ))}
      {path === "contact" && (
        <>
          <a href={href("how-it-works")}>
            {T("Mga karaniwang tanong", "Frequently asked questions")}
          </a>
          <p>
            {T(
              "Para lang sa pagsubok. Gumamit ng kathang-isip na email at mensahe. Hindi ito ipapadala sa CTDMO. Hindi pa kumpirmado ang oras ng tugon.",
              "Testing only. Use a fictional email and message. Nothing is sent to CTDMO. Reply time is unconfirmed.",
            )}
          </p>
          <form
            method="post"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              wait(true);
              set("");
              const v = Object.fromEntries(new FormData(e.currentTarget));
              id.current ||= crypto.randomUUID();
              try {
                if (String(v.body).trim().length < 10) throw Error();
                const resp = await fetch("/api/v1/enquiries", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ ...v, id: id.current }),
                });
                if (resp.ok) {
                  location.assign(href("contact/thank-you"));
                  return;
                }
                if (resp.status === 429) {
                  set(
                    T(
                      "Masyadong maraming mensahe. Subukan mamaya.",
                      "Too many attempts. Try again later.",
                    ),
                  );
                  wait(false);
                  return;
                }
                throw Error();
              } catch {
                set(
                  T(
                    "Hindi nai-save. Suriin ang email at mensahe (10–1500 karakter) at subukan muli.",
                    "Unable to save. Check email and message (10–1500 characters) and retry.",
                  ),
                );
                wait(false);
              }
            }}
          >
            <label>
              {T("Email para sa tugon", "Reply email")}
              <input required type="email" name="email" maxLength={254} />
            </label>
            <label>
              {T("Mensahe", "Message")}
              <textarea
                name="body"
                rows={5}
                required
                minLength={10}
                maxLength={1500}
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={busy || !ready}>
              {T("I-save para sa pagsubok", "Save test enquiry")}
            </button>
          </form>
        </>
      )}
      {path === "contact/thank-you" && (
        <p>
          {T(
            "Lokal na nai-save para sa pagsubok. Walang ipinadala sa CTDMO.",
            "Saved locally for testing. No message was sent to CTDMO.",
          )}
        </p>
      )}
    </article>
  );
}
export function Preferences({ en }: { en: boolean }) {
  const [open, set] = useState(false),
    [custom, edit] = useState(false),
    [opt, toggle] = useState(false);
  const T = (a: string, b: string) => (en ? b : a);
  useEffect(() => {
    try {
      const v = localStorage.getItem("hatid-choice");
      set(!v);
      toggle(v === "yes");
    } catch {
      set(true);
    }
  }, []);
  function save(v: boolean) {
    try {
      localStorage.setItem("hatid-choice", v ? "yes" : "no");
    } catch {}
    toggle(v);
    set(false);
    edit(false);
  }
  return (
    <div className="wrap prefs">
      <button
        onClick={() => {
          set(true);
          edit(true);
        }}
      >
        {T("Mga setting ng cookie", "Cookie settings")}
      </button>
      {open && (
        <section aria-label="Cookies">
          <div>
            <b>{T("Mga opsyon sa cookie", "Cookie choices")}</b>
            <p>
              {T(
                "Opsyonal ang analytics. Naka-off ito sa demo.",
                "Analytics is optional and off in this demo.",
              )}
            </p>
          </div>
          {custom && (
            <label>
              <input
                type="checkbox"
                checked={opt}
                onChange={(e) => toggle(e.target.checked)}
              />{" "}
              Analytics
            </label>
          )}
          <button onClick={() => save(false)}>
            {T("Tanggihan", "Reject")}
          </button>
          <button onClick={() => (custom ? save(opt) : edit(true))}>
            {custom ? T("I-save", "Save") : T("I-customize", "Customize")}
          </button>
          <button onClick={() => save(true)}>{T("Tanggapin", "Accept")}</button>
        </section>
      )}
    </div>
  );
}
