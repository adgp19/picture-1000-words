export const ENTRIES = [
  {
    file: "the-lights",
    title: "The Lights",
    author: "Alexis Guzman",
    category: "fiction",
    alt: "Green aurora borealis over a lighthouse and two buildings at night",
    credit: { by: "Dan Mold", source: "Digital Camera World", year: "2020",
      url: "https://www.digitalcameraworld.com/features/the-10-best-photographs-ive-ever-taken-photoplus-technique-editor-dan-mold" },
    image: "images/aurora.jpg",
    translations: { es: "Alexis Guzman" }
  },
  {
    file: "now-boarding",
    title: "Now Boarding",
    author: "Alexis Guzman",
    category: "fiction",
    alt: "Moving train at an empty station with a view of a bench in the foreground.",
    credit: { by: "Helen Hooker", source: "Helen Hooker Photography", year: "2025",
      url: "https://www.helenhookerphotography.co.uk/photoblog/2026/10/30/london-pinhole" },
    image: "images/subway.jpg",
    translations: { es: "Alexis Guzman" }
  },
  {
    file: "sunset-by-the-sea",
    title: "Sunset By The Sea",
    author: "Alexis Guzman",
    category: "fiction",
    alt: "An orange sunset with the sun covered by a mountain range in the background. Waves rest in the foreground.",
    credit: { by: "Alexis Guzman", source: "Camera Roll", year: "2025"},
    image: "images/sunset-by-the-sea.jpg",
    translations: { es: "Alexis Guzman" }
  },
  {
    file: "room-537",
    title: "Room 537",
    author: "Alexis Guzman",
    category: "fiction",
    alt: "A hotel hallway stretching out into the darkness.",
    credit: { by: "Chris Conard", source: "Instagram", year: "2026", url: "https://www.instagram.com/p/DVcJcoLjlIN/?img_index=9" },
    image: "images/hotel.jpg",
    translations: { es: "Alexis Guzman" }
  },
  {
    file: "weeping-angel",
    title: "Weeping Angel",
    author: "Alexis Guzman",
    category: "fiction",
    alt: "A weeping angel stands next a man sitting on grass next to a body of water.",
    credit: { by: "Alan Clarke / BBC", source: "Penda's Fen", year: "1974", url: "https://www.bostonreview.net/articles/andy-battle-pendas-fen/" },
    image: "images/angel.jpg",
    translations: { es: "Alexis Guzman" }
  },
  {
    file: "the-arrival",
    title: "The Arrival",
    author: "Alexis Guzman",
    category: "fiction",
    alt: "A massive five piece monument sits in a park.",
    credit: { by: "Enigma Elysium", source: "Facebook", year: "2025", url: "https://www.facebook.com/photo/?fbid=608768245569057&set=pcb.608768298902385" },
    image: "images/monument.jpg",
    translations: { es: "Alexis Guzman" }
  },
  {
    file: "ashes-to-ashes",
    title: "Ashes To Ashes",
    author: "Alexis Guzman",
    category: "fiction",
    alt: "Two lovers kiss in the foreground and a building burns to the ground in the background.",
    credit: { by: "Shªwty", source: "Pinterest", url: "https://www.pinterest.com/pin/255579347606325096/" },
    image: "images/burn.jpg",
    translations: { es: "Alexis Guzman" }
  },
  {
    file: "black-chariot",
    title: "Black Chariot",
    author: "Alexis Guzman",
    category: "fiction",
    alt: "A cowboy on top of a brown horse looks away from a cross in the dry plains.",
    credit: { by: "grizzbroady98", source: "Instagram", url: "https://www.instagram.com/p/De0J8xUGTbU/?img_index=2" },
    image: "images/horse.jpg",
    translations: { es: "Alexis Guzman" }
  },
  {
    file: "can-you-see-the-light",
    title: "Can You See The Light?",
    author: "Pricila Guzman",
    category: "fiction",
    alt: "A figure stands in a blurry vision with blue lights scattered throughout.",
    credit: { by: "Pricila Guzman", source: "Camera Roll", year: "2025"},
    image: "images/blur.jpg",
    translations: { }
  },
  {
    file: "the-bison",
    title: "The Bison",
    author: "Alexis Guzman",
    category: "fiction",
    alt: "A bison stands in the middle of a waiting room.",
    credit: { by: "Doug Aitkin", source: "Doug Aitken Workshop", year: "2008", url: "https://www.dougaitkenworkshop.com/selected-works/migration" },
    image: "images/bison.jpg",
    translations: { es: "Alexis Guzman" }
  },
  {
    file: "nothing-but-the-truth",
    title: "Nothing But The Truth",
    author: "Alexis Guzman",
    category: "fiction",
    alt: "A man stands in front of old television sets stacked on top of each other in grayscale.",
    credit: { by: "Daniel Aviles", source: "Nocturne Shadows", year: "2026", url: "https://www.pinterest.com/pin/255579347606326217/" },
    image: "images/tvs.jpg",
    translations: { es: "Alexis Guzman" }
  }
];
export function wordCount(text = "") {
  return text
    .split(/\s+/)
    .filter(word => /[\p{L}\p{N}]/u.test(word))
    .length;
}

export const storyPath = entry =>
  `/stories/${entry.file}.txt`;

export const imagePath = entry =>
  `/${entry.image}`;

export const translationPath = (entry, lang) =>
  `/translations/${lang}/${entry.file}.txt`;

export function getStory(slug) {
  return ENTRIES.find(entry => entry.file === slug);
}

export function getStoryNumber(entry) {
  return entry.number ?? ENTRIES.findIndex(e => e.file === entry.file) + 1;
}
