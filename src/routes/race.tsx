import { createFileRoute } from "@tanstack/react-router";
import { Multiplayer } from "@/components/game/Multiplayer";

export const Route = createFileRoute("/race")({
  head: () => ({
    meta: [
      { title: "Drift Race — Race friends or AI" },
      { name: "description", content: "Race a friend by username or challenge the AI on an obstacle track with your chosen lap count." },
      { property: "og:title", content: "Drift Race — Race friends or AI" },
      { property: "og:description", content: "Live friend races and solo AI challenges with obstacles and custom lap counts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Multiplayer,
});
