import "./globals.css";

export const metadata = {
  title: "A Picture Is Worth 1000 Words",
  description: "Discover the stories behind the photographs. A collection of images, imagination, and storytelling.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
