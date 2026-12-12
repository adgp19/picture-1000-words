import Link from "@/components/SiteLink";

export default function Footer() {
  return (
    <footer>
      <Link href="/privacy">Privacy Policy</Link>
      {" · "}
      <Link href="/terms">Terms of Service</Link>
      <br />
      © A Picture Is Worth 1000 Words
    </footer>
  );
}