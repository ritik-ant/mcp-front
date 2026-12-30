import { AppProvider } from "../components/AppContext";
import { SiteHeader } from "../components/SiteHeader";
import "./globals.css";

export const metadata = {
  title: { default: "Northline Market", template: "%s · Northline Market" },
  description: "Buy and sell products yourself or through AI agents with scoped access.",
  alternates: { types: { "text/plain": [{ url: "/llms.txt", title: "llms.txt" }] } },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AppProvider>
          <SiteHeader />
          <main className="wrap">{children}</main>
        </AppProvider>
      </body>
    </html>
  );
}
