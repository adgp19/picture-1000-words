import { Suspense } from "react";
import PublicAnalytics from "@/components/PublicAnalytics";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { AdminProvider } from "@/contexts/AdminContext";

import "./globals.css";
import "./community.css";
import "./dandelion.css";
import "./writer.css";

export const metadata = {
  icons: { icon: [{ url: "/dandelion-96.png", sizes: "96x96", type: "image/png" }] },
  metadataBase: new URL("https://www.pictureonethousandwords.com"),
  robots: { index: process.env.VERCEL_ENV === "production", follow: process.env.VERCEL_ENV === "production" },
  openGraph: { siteName: "A Picture Is Worth 1000 Words", type: "website", locale: "en_US" },
  title: "A Picture Is Worth 1000 Words",
  description:
    "Discover the stories behind the photographs. One picture. One thousand words. One story.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,700;1,500&family=Courier+Prime:ital,wght@0,400;0,700;1,400&family=Special+Elite&display=swap" />
      </head>
      <body>
        <a className="skip-link" href="#main-content">Skip to main content</a>
        <AuthProvider>
          <AdminProvider>
            <LanguageProvider>
              <Suspense fallback={null}>
                <Header />
              </Suspense>

              <main id="main-content" tabIndex={-1}>{children}</main>

              <Footer />
            </LanguageProvider>
          </AdminProvider>
        </AuthProvider>
        <Suspense fallback={null}><PublicAnalytics /></Suspense>
      </body>
    </html>
  );
}
