"use client";

import { useState } from "react";
import AddCardButton from "@/components/buttons";

type GlassCardGridProps = {
  label: string;
  cardLabel: string;
};

export default function GlassCardGrid({
  label,
  cardLabel,
}: GlassCardGridProps) {
  const [cardCount, setCardCount] = useState(6);

  return (
    <div className="gallery-content">
      <div className="gallery-toolbar">
        <AddCardButton
          accessibleLabel={`Add a ${cardLabel.toLowerCase()}`}
          onClick={() => setCardCount((count) => count + 1)}
        />
      </div>
      <section className="glass-card-grid" aria-label={label}>
        {Array.from({ length: cardCount }, (_, index) => (
          <article
            className="glass-card gallery-card"
            aria-label={`${cardLabel} ${index + 1}`}
            key={index}
          />
        ))}
      </section>
    </div>
  );
}