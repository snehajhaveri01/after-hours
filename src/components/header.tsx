import Link from "next/link";

type HeaderProps = {
  activePage?: "chat" | "letters" | "notes";
};

export default function Header({ activePage }: HeaderProps) {
  return (
    <header className="site-header">
      <Link className="wordmark" href="/" aria-label="after hours home">
        after hours
      </Link>
      <nav className="main-nav" aria-label="Main navigation">
        <Link
          className={activePage === "chat" ? "active-nav-link" : undefined}
          href="/video-journal"
          aria-current={activePage === "chat" ? "page" : undefined}
        >
          video-journal
        </Link>
        <Link
          className={activePage === "letters" ? "active-nav-link" : undefined}
          href="/letters"
          aria-current={activePage === "letters" ? "page" : undefined}
        >
          letters
        </Link>
      </nav>
    </header>
  );
}