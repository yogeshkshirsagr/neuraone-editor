import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { initUser } from "@/lib/initUser";

import Navbar from "@/components/landing/Navbar";
import HeroSection from "@/components/landing/HeroSection";
import Footer from "@/components/landing/Footer";

export default async function Page() {
  const { userId } = await auth();

  if (userId) {
    const workspaceId = await initUser(userId);

    redirect(`/workspace/${workspaceId}/chat`);
  }

  return (
    <main className="landing-page">
      <Navbar />

      <HeroSection />

      <Footer />
    </main>
  );
}