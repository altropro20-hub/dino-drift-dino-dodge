import { createFileRoute } from "@tanstack/react-router";
import { Multiplayer } from "@/components/game/Multiplayer";

export const Route = createFileRoute("/race")({
  head: () => ({
    meta: [
      { title: "Drift Race — Race your friends online" },
      { name: "description", content: "Find a friend by username and race them live on a drift track full of obstacles. Pick how many laps." },
      { property: "og:title", content: "Drift Race — Race your friends online" },
      { property: "og:description", content: "Live 1v1 drift races with obstacles and custom lap counts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Multiplayer,
});
