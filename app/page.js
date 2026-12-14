import Gallery from "@/components/Gallery";
import { loadStoryCounts } from "@/lib/stories.server";
import JsonLd from "@/components/JsonLd";
import About from "@/components/About";
import LegacyRedirect from "@/components/LegacyRedirect";

export const metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  return (
    <>
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "A Picture Is Worth 1000 Words",
        url: "https://www.pictureonethousandwords.com/",
        inLanguage: "en",
      }} />
      <LegacyRedirect />
      <Gallery landing counts={await loadStoryCounts()} />
      <About />
    </>
  );
}
