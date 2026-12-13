import AdminDashboard from "@/components/community/AdminDashboard";

export const metadata = {
  title: "Moderation Dashboard | A Picture Is Worth 1000 Words",
  description: "Administrator moderation dashboard.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPage() {
  return <AdminDashboard />;
}