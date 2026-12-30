import LandingPage from "@/components/landing/LandingPage";

const softwareJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "MeetMind",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  url: "https://meetmind-ai-notes.vercel.app",
  description:
    "Transcribe recordings, find decisions, and keep track of who promised what by when.",
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }}
      />
      <LandingPage />
    </>
  );
}
