import type { Scene } from "./grid";
import { sceneResources } from "./sceneResources";

const loaders = {
  medusa: () => import("./scenes/medusa").then(m => m.renderMedusa),
  daphne: () => import("./scenes/daphne").then(m => m.renderDaphne),
  ariadne: () => import("./scenes/ariadne").then(m => m.renderAriadne),
  psyche: () => import("./scenes/psyche").then(m => m.renderPsyche),
  eurydice: () => import("./scenes/eurydice").then(m => m.renderEurydice),
  penelope: () => import("./scenes/penelope").then(m => m.renderPenelope),
  persephone: () => import("./scenes/persephone").then(m => m.renderPersephone),
  atalanta: () => import("./scenes/atalanta").then(m => m.renderAtalanta),
  selene: () => import("./scenes/selene").then(m => m.renderSelene),
  iris: () => import("./scenes/iris").then(m => m.renderHebe),
  hestia: () => import("./scenes/hestia").then(m => m.renderHestia),
  amphitrite: () => import("./scenes/amphitrite").then(m => m.renderAmphitrite),
};

const portraits = sceneResources<(scene: Scene) => void>(loaders);
export const prepareArtwork = portraits.prepare;
export const portraitRenderer = portraits.get;

// The offline rendering and proof tools expose a synchronous renderer for every plate.
if (import.meta.env.SSR) await Promise.all(Object.keys(loaders).map(prepareArtwork));
