import type { Scene } from "../grid";
import { renderJellyfish } from "./jellyfish";
import { renderCapybara } from "./capybara";
import { renderAurora } from "./aurora";
import { renderRose } from "./rose";
import { renderEclipse } from "./eclipse";
import { renderKoi } from "./koi";
import { renderMoth } from "./moth";
import { renderTram } from "./tram";
import { renderCastle } from "./castle";
import { renderKnight } from "./knight";
import { renderWhale } from "./whale";
import { renderOrrery } from "./orrery";
import { renderHeron } from "./heron";
import { renderKiln } from "./kiln";
import { renderNautilus } from "./nautilus";
import { renderSail } from "./sail";
import { renderImage } from "./image";
export const classicScenes: Record<string, (s: Scene) => void> = {
  capybara: renderCapybara,
  jellyfish: renderJellyfish,
  aurora: renderAurora,
  rose: renderRose,
  eclipse: renderEclipse,
  koi: renderKoi,
  moth: renderMoth,
  tram: renderTram,
  castle: renderCastle,
  knight: renderKnight,
  whale: renderWhale,
  orrery: renderOrrery,
  heron: renderHeron,
  kiln: renderKiln,
  nautilus: renderNautilus,
  sail: renderSail,
  image: renderImage,
};