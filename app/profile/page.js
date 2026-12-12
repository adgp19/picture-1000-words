import Profile from "@/components/community/Profile";

export const metadata = {
  title: "My Profile | A Picture Is Worth 1000 Words",
  description: "Manage your reader profile and story activity.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ProfilePage() {
  return <Profile />;
}