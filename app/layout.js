import { Suspense } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { LanguageProvider } from "@/contexts/LanguageContext";

import "./globals.css";

export const metadata = {
  title: "A Picture Is Worth 1000 Words",
  description:
    "Discover the stories behind the photographs. One picture. One thousand words. One story.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <LanguageProvider>
          <Suspense fallback={null}>
            <Header />
          </Suspense>

          <main>{children}</main>

          <Footer />
        </LanguageProvider>
      </body>
    </html>
  );
}