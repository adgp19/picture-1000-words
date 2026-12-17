// Stable historical links. Content is supplied by the library RPC.
export const legacySlugs = ["the-lights","now-boarding","sunset-by-the-sea","room-537","weeping-angel","the-arrival","ashes-to-ashes","black-chariot","can-you-see-the-light","the-bison","nothing-but-the-truth"];
export const imagePath = entry => "/" + entry.image;
export const getStoryNumber = entry => entry.number;

export function wordCount(text = "") {
  // Match the catalog's whitespace-based count, including standalone dashes
  // and zero-width spaces in pasted manuscripts.
  return text.match(/\S+/gu)?.length ?? 0;
}
