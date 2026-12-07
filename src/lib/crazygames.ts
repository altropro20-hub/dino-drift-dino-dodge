/** Thin, safe wrapper around the CrazyGames HTML5 SDK v3. Does nothing outside CrazyGames. */
type CGSdk = {
  init: () => Promise<void>;
  environment: string;
  ad: { requestAd: (type: "midgame" | "rewarded", cb: { adStarted?: () => void; adFinished?: () => void; adError?: (e: unknown) => void }) => void };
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

let adsReady = false;
void (typeof window !== "undefined" ? sdk().then((cg) => (adsReady = !!cg)) : null);

/** True when running inside CrazyGames, so ads can be shown. */
export function cgAdsAvailable() {
  return adsReady;
}

let lastMidgame = 0;

/** Shows an ad; resolves true when it finished (rewarded ads grant only then). */
export function cgAd(type: "midgame" | "rewarded"): Promise<boolean> {
  if (type === "midgame" && Date.now() - lastMidgame < 120_000) return Promise.resolve(false);
  return sdk().then(
    (cg) =>
      new Promise<boolean>((resolve) => {
        if (!cg) return resolve(false);
        if (type === "midgame") lastMidgame = Date.now();
        cg.ad.requestAd(type, {
          adFinished: () => resolve(true),
          adError: () => resolve(false),
        });
      }),
  );
}
