// Stable historical links. Content is supplied by the library RPC.
export const legacySlugs = ["the-lights","now-boarding","sunset-by-the-sea","room-537","weeping-angel","the-arrival","ashes-to-ashes","black-chariot","can-you-see-the-light","the-bison","nothing-but-the-truth"];
export const imagePath = entry => "/" + entry.image;
export const getStoryNumber = entry => entry.number;

export function wordCount(text = "") {
  return text
    .split(/\s+/)
    .filter(word => /[\p{L}\p{N}]/u.test(word))
    .length;
}

