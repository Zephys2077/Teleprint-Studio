import { collectionStudies } from "./collections";

export const coverTimes: Readonly<Record<string, number | undefined>> = {
  ...Object.fromEntries(collectionStudies.map(study => [study.id, study.cover])),
  capybara: 9,
  jellyfish: 9,
  aurora: 11,
  rose: 16,
  eclipse: 9,
  koi: 9,
  moth: 7,
  tram: 13,
  castle: 9,
  knight: 13,
  whale: 11,
  orrery: 9,
  heron: 9,
  kiln: 13,
  nautilus: 13,
  sail: 9,
};
