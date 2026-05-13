import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { initUser } from "@/lib/initUser";

import Navbar from "@/components/landing/Navbar";
import HeroSection from "@/components/landing/HeroSection";
import MemoryEngine from "@/components/landing/MemoryEngine";
import RetrievalFlow from "@/components/landing/RetrievalFlow";
import WorkspacePreview from "@/components/landing/WorkspacePreview";
import ArchitectureSection from "@/components/landing/ArchitectureSection";
import CTASection from "@/components/landing/CTASection";
import Footer from "@/components/landing/Footer";

export default async function Page() {
  const { userId } = await auth();

  if (!userId) {
    return (
      <main className="landing-page">
        <Navbar />

        <HeroSection />

        <MemoryEngine />

        <RetrievalFlow />

        <WorkspacePreview />

        <ArchitectureSection />

        <CTASection />

        <Footer />
      </main>
    );
  }

  const workspaceId = await initUser(userId);

  redirect(`/workspace/${workspaceId}/chat`);
}