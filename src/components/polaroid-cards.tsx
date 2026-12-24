const centralCaptions = Array.from({ length: 3 }, (_, index) => ({
  id: `polaroid-${index + 1}`,
  caption: "Polaroid 600 Format",
}));

export default function PolaroidCards() {
  return (
    <section className="polaroid-gallery" aria-label="Photographs">
      <figure className="polaroid-card polaroid-card--instax polaroid-card--left">
        <div className="polaroid-photo" aria-hidden="true" />
        <figcaption>
          Fujifilm Instax
          <br />
          Mini Format
        </figcaption>
      </figure>

      <div className="polaroid-center-group">
        {centralCaptions.map((item) => (
          <figure className="polaroid-card polaroid-card--classic" key={item.id}>
            <div className="polaroid-photo" aria-hidden="true" />
            <figcaption>{item.caption}</figcaption>
          </figure>
        ))}
      </div>

      <figure className="polaroid-card polaroid-card--instax polaroid-card--right">
        <div className="polaroid-photo" aria-hidden="true" />
        <figcaption>
          Fujifilm Instax
          <br />
          Mini Format
        </figcaption>
      </figure>
    </section>
  );
}
