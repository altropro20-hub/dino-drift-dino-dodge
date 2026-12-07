/** Thin, safe wrapper around the CrazyGames HTML5 SDK v3. Does nothing outside CrazyGames. */
type CGSdk = {
  init: () => Promise<void>;
  environment: string;
  game: { gameplayStart: () => void; gameplayStop: () => void; loadingStart: () => void; loadingStop: () => void; happytime: () => void };
};

let ready: Promise<CGSdk | null> | null = null;
let playing = false;

function sdk(): Promise<CGSdk | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (!ready) {
    ready = new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = "https://sdk.crazygames.com/crazygames-sdk-v3.js";
      s.async = true;
      s.onload = async () => {
        const cg = (window as unknown as { CrazyGames?: { SDK?: CGSdk } }).CrazyGames?.SDK;
        if (!cg) return resolve(null);
        try {
          await cg.init();
          resolve(cg.environment === "disabled" ? null : cg);
        } catch {
          resolve(null);
        }
      };
      s.onerror = () => resolve(null);
      document.head.appendChild(s);
    });
  }
  return ready;
}

export function cgInit() {
  void sdk().then((cg) => cg?.game.loadingStop());
}

export function cgGameplay(active: boolean) {
  if (active === playing) return;
  playing = active;
  void sdk().then((cg) => (active ? cg?.game.gameplayStart() : cg?.game.gameplayStop()));
}

export function cgHappyTime() {
  void sdk().then((cg) => cg?.game.happytime());
}
