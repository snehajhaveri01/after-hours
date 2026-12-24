import Header from "@/components/header";
import PolaroidCards from "@/components/polaroid-cards";

export default function Page() {
  return (
    <main className="landing-page">
      <Header />
      <section className="welcome" aria-labelledby="welcome-heading">
        <h1 id="welcome-heading">
          <span>welcome to my</span>
          <span>darkest hours</span>
        </h1>
        <PolaroidCards />
      </section>
    </main>
  );
}