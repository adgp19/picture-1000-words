import { Suspense } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { AdminProvider } from "@/contexts/AdminContext";

import "./globals.css";
import "./community.css";

export const metadata = {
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
      </body>
    </html>
  );
}