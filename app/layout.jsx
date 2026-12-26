import "@fontsource-variable/inter/index.css";
import "../theme.css";
import "./globals.css";
export const metadata = {
  title: "Relay — Morning briefing",
  description: "Daily reliability, latency and spending across services.",
};
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

