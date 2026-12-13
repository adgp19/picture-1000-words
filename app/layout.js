import { Suspense } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { AdminProvider } from "@/contexts/AdminContext";

import "./globals.css";
import "./community.css";

export const metadata = {
  title: "A Picture Is Worth 1000 Words",
  description:
    "Discover the stories behind the photographs. One picture. One thousand words. One story.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <AdminProvider>
            <LanguageProvider>
              <Suspense fallback={null}>
                <Header />
              </Suspense>

              <main>{children}</main>

              <Footer />
            </LanguageProvider>
          </AdminProvider>
        </AuthProvider>
      </body>
    </html>
  );
}