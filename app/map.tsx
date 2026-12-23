"use client";
import L from "leaflet";
import { useEffect, useRef, useState } from "react";
import { Plus, Minus, LocateFixed } from "lucide-react";
import { Snapshot, Stop } from "@/lib/model";
const base: L.LatLngBoundsExpression = [
  [14.47723421015651, 120.9814453125],
  [14.68988136661877, 121.201171875],
];
const districts: [number, number, string][] = [
  [14.585, 121.059, "ORTIGAS CENTER"],
  [14.571, 121.063, "KAPITOLYO"],
  [14.573, 121.11, "SANTA LUCIA"],
  [14.556, 121.095, "SAN MIGUEL"],
  [14.609, 121.08, "BAGUMBAYAN"],
  [14.594, 121.114, "CAINTA"],
  [14.604, 121.064, "UGONG NORTE"],
  [14.55, 121.068, "PATEROS"],
  [14.583, 121.076, "PASIG"],
  [14.563, 121.051, "BGC"],
  [14.62, 121.116, "SAN ISIDRO"],
  [14.619, 121.065, "BLUE RIDGE"],
  [14.571, 121.042, "MANDALUYONG"],
  [14.59, 121.046, "WACK WACK"],
  [14.555, 121.126, "TAYTAY"],
];
const roads: [number, number, string, number][] = [
  [14.583, 121.108, "Ortigas Ave Ext", 18],
  [14.582, 121.066, "Meralco Ave", -63],
  [14.565, 121.072, "Pasig River", 30],
  [14.576, 121.098, "Manggahan Floodway", -65],
  [14.601, 121.074, "C-5", -66],
  [14.611, 121.099, "Amang Rodriguez Ave", -75],
];
function icon(html: string, w: number, h: number, cls = "symbol") {
  return L.divIcon({
    html,
    className: cls,
    iconSize: [w, h],
    iconAnchor: [w / 2, h / 2],
  });
}
const bus =
  '<svg width="21" height="21" viewBox="0 0 24 24" fill="white"><rect x="4" y="2" width="16" height="18" rx="4"/><path d="M7 18v4m10-4v4" stroke="white" stroke-width="3"/><g fill="#0e2f66"><rect x="6" y="6" width="12" height="7" rx="1"/><circle cx="8" cy="16.5" r="1.4"/><circle cx="16" cy="16.5" r="1.4"/></g></svg>';
export default function MapView({
  data,
  route,
  selected,
  onPick,
  en = false,
  preview,
  all = false,
}: {
  data: Snapshot;
  route: string;
  selected: string;
  onPick: (s: Stop) => void;
  en?: boolean;
  preview?: Stop;
  all?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null),
    map = useRef<L.Map | null>(null),
    pick = useRef(onPick),
    [fail, setFail] = useState(false);
  useEffect(() => {
    pick.current = onPick;
  }, [onPick]);
  const r = data.routes.find((r) => r.id === route) || data.routes[0],
    list = r.stops.map((id) => data.stops.find((s) => s.id === id)!);
  const focus = () => {
    const m = map.current!;
    if (preview) {
      m.setView(preview, 16);
      return;
    }
    const bounds = L.latLngBounds(list.map((s) => L.latLng(s)));
    m.fitBounds(bounds, {
      paddingTopLeft: [55, 112],
      paddingBottomRight: [55, 100],
      maxZoom: 14,
      animate: false,
    });
  };
  const reframe = useRef(focus);
  useEffect(() => {
    reframe.current = focus;
  });
  useEffect(() => {
    const m = (map.current = L.map(root.current!, {
      zoomControl: false,
      zoomSnap: 0.1,
      zoomDelta: 0.5,
      minZoom: 12,
      maxZoom: 17,
      scrollWheelZoom: false,
      attributionControl: false,
      maxBounds: base,
      preferCanvas: true,
    }));
    L.imageOverlay("/pasig.webp", base)
      .on("error", () => setFail(true))
      .addTo(m);
    for (const [lat, lng, name] of districts)
      L.marker([lat, lng], {
        interactive: false,
        keyboard: false,
        icon: icon(
          name,
          150,
          20,
          "district " + (name === "PASIG" ? "city" : ""),
        ),
        zIndexOffset: -2000,
      }).addTo(m);
    for (const [lat, lng, name, angle] of roads)
      L.marker([lat, lng], {
        interactive: false,
        keyboard: false,
        icon: icon(
          '<div style="transform:rotate(' + angle + 'deg)">' + name + "</div>",
          140,
          20,
          "road " + (/River|Flood/.test(name) ? "river" : ""),
        ),
        zIndexOffset: -2100,
      }).addTo(m);
    const ob = new ResizeObserver(() => {
      m.invalidateSize();
      if (m.getZoom()) reframe.current();
    });
    ob.observe(root.current!);
    return () => {
      ob.disconnect();
      m.remove();
      map.current = null;
    };
  }, []);
  // Reframe only on explicit route or editor changes.
  useEffect(() => {
    reframe.current();
  }, [route, preview?.lat, preview?.lng]);
  const geometry = JSON.stringify([
    data.stops.map((s) => [s.id, s.lat, s.lng, s.name]),
    data.buses.map((b) => [b.id, b.route, b.lat, b.lng, b.tracking]),
    r,
    preview,
  ]);
  useEffect(() => {
    const m = map.current!,
      group = L.layerGroup().addTo(m);
    const points: L.LatLngExpression[] = [];
    for (const s of list) {
      if (!data.field && route === "01" && !preview) {
        if (s.id === "caniogan")
          points.push([14.564, 121.082], [14.566, 121.082]);
        if (s.id === "maybunga") points.push([14.5735, 121.0843]);
        if (s.id === "rosario")
          points.push([14.581, 121.086], [14.586, 121.0902]);
        if (s.id === "bridgetowne") points.push([14.5917, 121.0834]);
        if (s.id === "manggahan")
          points.push([14.5951, 121.084], [14.596, 121.088]);
        if (s.id === "ligaya")
          points.push(
            [14.604, 121.0902],
            [14.6104, 121.094],
            [14.614, 121.094],
          );
      }
      points.push(s);
    }
    if (!preview)
      for (const [color, weight] of [
        ["white", 10],
        ["#087de8", 6],
      ] as const)
        L.polyline(points, { color, weight }).addTo(group);
    for (const s of all || preview ? data.stops : list) {
      const active = selected === s.id;
      const marker = L.marker(s, {
        icon: active
          ? icon('<div class="drop"><i></i></div>', 34, 40, "selectedPin")
          : icon("", 16, 16, "point"),
        title: s.name,
        zIndexOffset: active ? 1500 : 10,
      })
        .on("click", () => pick.current(s))
        .addTo(group);
      marker.getElement()?.setAttribute("aria-label", s.name);
      if (!preview && (active || list.includes(s))) {
        const label = document.createElement("span");
        label.textContent = s.name;
        marker
          .bindTooltip(label, {
            permanent: true,
            direction: ["bridgetowne", "caniogan", "ilugin"].includes(s.id)
              ? "left"
              : "right",
            offset: [0, active ? -14 : 0],
            className: active ? "focusLabel" : "label",
          })
          .openTooltip();
      }
      if (active && !preview && !m.getBounds().contains(s)) m.panTo(s);
    }
    if (preview)
      L.circle(preview, { radius: preview.radius, color: "#087de8" }).addTo(
        group,
      );
    else
      for (const b of data.buses.filter(
        (b) => Number.isFinite(b.lat) && (b.route === route || all),
      )) {
        const mark = L.marker(b, {
          icon: icon(
            bus + "<b>" + b.id + "</b>",
            54,
            32,
            "buspin" + (b.tracking ? "" : " lost"),
          ),
          title: "Bus " + b.id,
          zIndexOffset: 700,
          keyboard: false,
          interactive: false,
        }).addTo(group);
        mark.getElement()!.style.left = (b.id === 8 ? 42 : -40) + "px";
        if (b.id === 17 && all) mark.getElement()!.style.top = "35px";
      }
    return () => {
      group.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geometry, selected, all, route]);
  return (
    <div className="carto">
      <div
        ref={root}
        className="leaf"
        role="region"
        aria-label={en ? "Route map" : "Mapa ng ruta"}
      />
      {fail && (
        <div className="fallback">
          {en ? "Route schematic" : "Balangkas ng ruta"}
        </div>
      )}
      <div className="zoom">
        <button
          aria-label={en ? "Zoom in" : "Ilapit"}
          onClick={() => map.current?.zoomIn()}
        >
          <Plus />
        </button>
        <button
          aria-label={en ? "Zoom out" : "Ilayo"}
          onClick={() => map.current?.zoomOut()}
        >
          <Minus />
        </button>
        <button
          aria-label={en ? "Fit route" : "Ipakita ang buong ruta"}
          onClick={focus}
        >
          <LocateFixed />
        </button>
      </div>
      <small className="credit">
        © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> ·
        OpenFreeMap
      </small>
    </div>
  );
}
