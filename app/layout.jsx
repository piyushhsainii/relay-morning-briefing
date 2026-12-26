import "@fontsource-variable/inter/index.css";
import "../theme.css";
import "./globals.css";

const title = "Relay — Morning briefing";
const description =
  "Compare service error rates, p95 latency and reported costs. Filter by service and date to see where reliability changed.";
const host =
  process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const origin =
  process.env.SITE_URL ||
  (host ? "https://" + host : "http://localhost:" + (process.env.PORT || 3000));
const image = {
  url: "/relay-preview.png",
  width: 1200,
  height: 630,
  alt: "Relay — Morning briefing for service operations",
};

export const metadata = {
  metadataBase: new URL(origin),
  applicationName: "Relay",
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Relay",
    title,
    description,
    url: "/",
    images: [image],
  },
  twitter: { card: "summary_large_image", title, description, images: [image] },
  appleWebApp: { title: "Relay", capable: true, statusBarStyle: "default" },
};

export const viewport = { themeColor: "#ffffff", colorScheme: "light" };

export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
