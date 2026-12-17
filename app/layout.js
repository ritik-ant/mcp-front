import { SiteHeader } from "../components/SiteHeader";
import { apiUrl } from "../lib/api";
import "./globals.css";

export const metadata = {
  title: {
    default: "Northline",
    template: "%s · Northline",
  },
  description: "Book a clinic appointment.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        <main>{children}</main>
        <footer className="site-footer">API {apiUrl()}</footer>
      </body>
    </html>
  );
}
