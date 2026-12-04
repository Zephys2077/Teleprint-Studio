import { secondLook } from "./secondLook";
import { thirdLook } from "./thirdLook";
import { fourthLook } from "./fourthLook";
import { fifthLook } from "./fifthLook";
import { marbleStudies } from "./livingMarble";
import { gestureLeadIn } from "./timing";

export const timedStudies = [...thirdLook, ...fourthLook, ...fifthLook, ...marbleStudies];
export const collectionStudies = [...secondLook, ...timedStudies];
export const shelves = {
  "Field & Workshop": {
    hash: "#field-and-workshop",
    legacyHash: "#second-look",
    subtitle: "Fox tracks, woven indigo and the first pull of a woodcut.",
    studies: secondLook,
  },
  "Turning Points": {
    hash: "#turning-points",
    legacyHash: "#third-look",
    subtitle: "A rocket clears its tower. A birthday candle goes out. A performer takes a bow.",
    studies: thirdLook,
  },
  "Kindly Spells": {
    hash: "#kindly-spells",
    legacyHash: "#fourth-look",
    subtitle: "Witches who mend, give shelter and light the way home.",
    studies: fourthLook,
  },
  "Duets & Solos": {
    hash: "#duets-and-solos",
    legacyHash: "#fifth-look",
    subtitle: "Six love stories and six portraits of cats on their own.",
    studies: fifthLook,
  },
  "Living Marble": {
    hash: "#living-marble",
    subtitle: "Twelve women of Greek myth, seen up close in the turn of a head or the shape of a glance.",
    studies: marbleStudies,
  },
};

export type GalleryShelf = "All scenes" | keyof typeof shelves | "Saved";
export function catalogueAnchor(id: string) {
  return "preset-" + (id === "iris" ? "hebe" : id);
}
const editions = Object.keys(shelves) as (keyof typeof shelves)[];
export const collectionNames: GalleryShelf[] = ["All scenes", ...editions, "Saved"];

export function shelfLink(shelf: GalleryShelf): string {
  if (shelf === "All scenes") return "#presets";
  if (shelf === "Saved") return "#saved-variations";
  return shelves[shelf].hash;
}

export function findShelf(hash: string): GalleryShelf | undefined {
  if (hash === "#presets") return "All scenes";
  if (hash === "#saved-variations") return "Saved";
  return editions.find(name => {
    const shelf = shelves[name];
    return shelf.hash === hash || ("legacyHash" in shelf && shelf.legacyHash === hash);
  });
}

const firstGesture = new Map(timedStudies.map(study => [study.id, study.action.cycle[0]]));
export function collectionLeadIn(id: string, duration?: number) {
  return gestureLeadIn(firstGesture.get(id), duration);
}

export { sceneMotionVersion } from "./secondLook";
