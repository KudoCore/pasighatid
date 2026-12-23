import { snapshot } from "@/lib/db";
import { actor, demo } from "@/lib/auth";
import { operations } from "@/lib/read";
import Shell from "../shell";
import Staff from "../staff";
import { notFound, redirect } from "next/navigation";
import { titles, origin } from "@/lib/pages";
export const dynamic = "force-dynamic";
type Props = {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<{ lang?: string }>;
};
async function info({ params, searchParams }: Props) {
  const path = (await params).path?.join("/") || "",
    en = (await searchParams).lang === "en";
  return { path, en };
}
export async function generateMetadata(props: Props) {
  const { path, en } = await info(props),
    lang = en ? 1 : 0;
  const data = await snapshot();
  const title =
    (Object.hasOwn(titles, path)
      ? titles[path][lang]
      : path.startsWith("routes/")
        ? data.routes.find((r) => r.id === path.slice(7))?.destination
        : data.stops.find((s) => s.id === path.slice(6))?.name) || "404";
  const url = origin + "/" + path,
    canonical = url + (en ? "?lang=en" : "");
  const description = data.field
    ? title + " · Pasig HATID"
    : title +
      (en
        ? " · Explore the Pasig Libreng Sakay academic simulation by TakipBato."
        : " · Tuklasin ang simulasyon ng Pasig Libreng Sakay ng TakipBato.");
  return {
    title: title + " | Pasig HATID",
    description,
    alternates: { canonical, languages: { fil: url, en: url + "?lang=en" } },
    robots: { index: false, follow: !path.startsWith("staff") },
    icons: {
      icon: ["/stop.svg", "/icon.png", "/favicon.ico"],
      apple: "/apple-touch-icon.png",
    },
    openGraph: {
      title,
      description,
      url: canonical,
      locale: en ? "en_PH" : "fil_PH",
      images: [
        {
          url: origin + (en ? "/share-en.png" : "/share.png"),
          width: 1200,
          height: 630,
        },
      ],
    },
  };
}
export default async function Page(props: Props) {
  const { path, en } = await info(props);
  if (path === "staff") {
    const u = await actor();
    if (!u) redirect("/staff/login");
    return <Staff initial={await operations(u)} />;
  }
  const initial = await snapshot();
  if (
    !Object.hasOwn(titles, path) &&
    !initial.routes.some((r) => "routes/" + r.id === path) &&
    !initial.stops.some((s) => "stops/" + s.id === path)
  )
    notFound();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "Pasig HATID",
            url: origin,
            inLanguage: ["fil", "en"],
          }),
        }}
      />
      <Shell path={path} en={en} demo={demo} initial={initial} />
    </>
  );
}
