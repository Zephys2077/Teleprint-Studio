export interface DrawingListing {
  code: string;
  functions: Record<string, [number, number]>;
}
export function formatListing(
  source: string,
  language: string,
): Promise<DrawingListing>;
