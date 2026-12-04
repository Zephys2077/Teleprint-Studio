import type { ArtworkFrame } from "./artworkFrame";
import type { InkScore } from "./inkScore";

import type { RevealStyle } from "./reveal";

export interface Control {
    key: string;
    label: string;
    min: number;
    max: number;
    step: number;
    default: number;
    unit: string;
}
export interface PortraitSource {
    artist: string;
    work: string;
    url: string;
    license: string;
}
export interface Preset {
    id: string;
    name: string;
    category: string;
    description: string;
    unfolding?: string;
    after?: PortraitSource;
    columns: number;
    palettes: {
        name: string;
        colors: string[];
    }[];
    controls: Control[];
    variation: string;
    variationValues?: Record<string, number>;
}
export interface ArtOptions {
    inkScore?: InkScore;
    /** DrawingSequence can scrub its opening independently from the live subject pose. */
    inkScoreTime?: number;
    artworkFrame?: ArtworkFrame;
    /** The surrounding catalogue card already carries the studio imprint. */
    compactFrame?: boolean;
    motionVersion?: 1 | 2;
    id: string;
    time: number;
    duration?: number;
    processingSpeed?: number;
    revealStyle?: RevealStyle;
    revealReverse?: boolean;
    /** Optional independent drawing clock, in seconds, for the scroll study. */
    formationTime?: number;
    values: Record<string, number>;
    palette: number;
    colorOverrides?: string[];
    seed: number;
    columns?: number;
    audio?: number;
    image?: HTMLImageElement | null;
    glyphRamp?: string;
    message?: string;
}
export interface SourceBlock {
    file: string;
    language: string;
    text: string;
    startLine: number;
    symbol: string;
    at: number;
    /** Adjacent source lines that can fill unused space in a follow-mode panel. */
    context?: { before: string[]; after: string[] };
}
