import About from "@/components/About";
import LegacyRedirect from "@/components/LegacyRedirect";

export const metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
      <LegacyRedirect />
      <About />
    </>
  );
}