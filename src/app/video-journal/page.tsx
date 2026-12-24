import Header from "@/components/header";
import VideoJournal from "@/components/video-journal";

export default function ChatPage() {
  return (
    <main className="chat-page">
      <Header activePage="chat" />
      <VideoJournal />
    </main>
  );
}
