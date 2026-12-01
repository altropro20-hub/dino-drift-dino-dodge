import { createRootRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { RaceInviteAlert } from "@/components/game/RaceInviteAlert";

const backend = vi.hoisted(() => {
  const raceQuery = {
    select: vi.fn(), eq: vi.fn(), order: vi.fn(), limit: vi.fn(), maybeSingle: vi.fn(),
  };
  raceQuery.select.mockReturnValue(raceQuery);
  raceQuery.eq.mockReturnValue(raceQuery);
  raceQuery.order.mockReturnValue(raceQuery);
  raceQuery.limit.mockReturnValue(raceQuery);
  raceQuery.maybeSingle.mockResolvedValue({ data: { id: "race-1", host_id: "host-1", laps: 4 } });

  const profileQuery = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn() };
  profileQuery.select.mockReturnValue(profileQuery);
  profileQuery.eq.mockReturnValue(profileQuery);
  profileQuery.maybeSingle.mockResolvedValue({ data: { username: "speedy" } });

  const channel = { on: vi.fn(), subscribe: vi.fn() };
  channel.on.mockReturnValue(channel);
  channel.subscribe.mockReturnValue(channel);

  return { raceQuery, profileQuery, channel, removeChannel: vi.fn() };
});

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "guest-1" } } }) },
    from: vi.fn((table: string) => table === "races" ? backend.raceQuery : backend.profileQuery),
    channel: vi.fn(() => backend.channel),
    removeChannel: backend.removeChannel,
  },
}));

describe("Home race invites", () => {
  it("loads the latest invite for the signed-in player and subscribes for changes", async () => {
    const rootRoute = createRootRoute({ component: RaceInviteAlert });
    const router = createRouter({ routeTree: rootRoute });
    const view = render(<RouterProvider router={router} />);

    expect(await screen.findByText("@speedy challenged you!")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View race invite from speedy" })).toBeVisible();
    expect(backend.raceQuery.eq).toHaveBeenCalledWith("guest_id", "guest-1");
    expect(backend.channel.subscribe).toHaveBeenCalledOnce();

    view.unmount();
    expect(backend.removeChannel).toHaveBeenCalledWith(backend.channel);
  });
});
