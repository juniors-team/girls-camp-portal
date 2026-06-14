"use client";

import { useRef } from "react";
import type { DisplayArtifact } from "@/lib/artifact-display";
import "./artifact-gallery.css";

type Groups = {
  images: DisplayArtifact[];
  videos: DisplayArtifact[];
  files: DisplayArtifact[];
};

export function ArtifactGallery({ groups }: { groups: Groups }) {
  const { images, videos, files } = groups;
  const total = images.length + videos.length + files.length;

  if (total === 0) {
    return (
      <p className="ag-empty">
        Things you make — logo, ad, website — show up here as you finish each
        day.
      </p>
    );
  }

  return (
    <div className="ag-shell">
      {images.length > 0 && (
        <PhotoCarousel images={images} />
      )}

      {videos.length > 0 && (
        <div className="ag-section">
          <p className="ag-section-title">Your videos</p>
          <div className="ag-row">
            {videos.map((v) => (
              <figure key={v.id} className="ag-video-card">
                <video src={v.url} controls playsInline className="ag-video" />
                <figcaption className="ag-cap">
                  <span className="ag-cap-text">{v.caption}</span>
                  <span className="ag-cap-day">Day {v.day}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}

      {files.length > 0 && (
        <div className="ag-section">
          <p className="ag-section-title">Files</p>
          <div className="ag-files">
            {files.map((f) => (
              <a
                key={f.id}
                href={f.url}
                target="_blank"
                rel="noopener noreferrer"
                className="ag-file"
              >
                <span className="ag-file-icon" aria-hidden>
                  ↗
                </span>
                <span className="ag-file-main">
                  <span className="ag-cap-text">{f.caption}</span>
                  <span className="ag-cap-day">Day {f.day}</span>
                </span>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PhotoCarousel({ images }: { images: DisplayArtifact[] }) {
  const trackRef = useRef<HTMLDivElement | null>(null);

  function scrollByCard(dir: 1 | -1) {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>(".ag-photo-card");
    const step = card ? card.offsetWidth + 16 : track.clientWidth * 0.8;
    track.scrollBy({ left: dir * step, behavior: "smooth" });
  }

  return (
    <div className="ag-section">
      <div className="ag-section-head">
        <p className="ag-section-title">Your photos</p>
        {images.length > 1 && (
          <div className="ag-arrows">
            <button
              type="button"
              className="ag-arrow"
              aria-label="Previous photo"
              onClick={() => scrollByCard(-1)}
            >
              ‹
            </button>
            <button
              type="button"
              className="ag-arrow"
              aria-label="Next photo"
              onClick={() => scrollByCard(1)}
            >
              ›
            </button>
          </div>
        )}
      </div>

      <div className="ag-carousel" ref={trackRef}>
        {images.map((img) => (
          <figure key={img.id} className="ag-photo-card">
            <div className="ag-photo-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt={img.caption} className="ag-photo" loading="lazy" />
            </div>
            <figcaption className="ag-cap">
              <span className="ag-cap-text">{img.caption}</span>
              <span className="ag-cap-day">Day {img.day}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
