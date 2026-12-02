import { createFileRoute } from "@tanstack/react-router";

import { DinoDrift } from "@/components/game/DinoDrift";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dino Drift — Drift, clash and unlock worlds" },
      {
        name: "description",
        content:
          "Drift through endless unlockable worlds, collect coins and trick your chasers into crashing into each other.",
      },
      { property: "og:title", content: "Dino Drift — Drift, clash and unlock worlds" },
      {
        property: "og:description",
        content: "Slide, dodge and clash across jungles, the Moon, Candyland and more unlockable worlds.",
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
