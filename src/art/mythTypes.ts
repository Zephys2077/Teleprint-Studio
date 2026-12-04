import type { PortraitSource } from "./model";

export interface MythPlate {
  id: string;
  name: string;
  description: string;
  gesture: string;
  unfolding: string;
  after: PortraitSource;
  stages: [string, string, string, string];
  symbols: [string, string, string];
  paper: number;
  colors: [string, string, string, string, string];
  focus: [number, number];
  accent: [number, number];
}
