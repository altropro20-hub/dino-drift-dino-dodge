import { createFileRoute } from "@tanstack/react-router";

import { DinoDrift } from "@/components/game/DinoDrift";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dino Drift — Escape the dinosaurs" },
      {
        name: "description",
        content:
          "Drift your little blue car through an endless jungle and trick chasing dinosaurs into crashing into each other.",
      },
      { property: "og:title", content: "Dino Drift — Escape the dinosaurs" },
      {
        property: "og:description",
        content: "Slide, dodge and make the dinosaurs clash in this top-down drift chase game.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <DinoDrift />;
}
