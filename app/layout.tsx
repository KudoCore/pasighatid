import "@fontsource/squada-one/latin-400.css";
import "@fontsource-variable/source-sans-3/wght.css";
import "leaflet/dist/leaflet.css";
import "./style.css";
import "./ride.css";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fil">
      <body>{children}</body>
    </html>
  );
}
