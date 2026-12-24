import Header from "@/components/header";
import GalleryWorkspace from "@/components/gallery-workspace";

export default function LettersPage() {
  return (
    <main className="landing-page">
      <Header activePage="letters" />
      <GalleryWorkspace collection="letters" label="Letters" itemLabel="Letter" />
    </main>
  );
}
