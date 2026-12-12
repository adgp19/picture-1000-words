import About from "@/components/About";
import LegacyRedirect from "@/components/LegacyRedirect";

export default function Home() {
  return (
    <>
      <LegacyRedirect />
      <About />
    </>
  );
}