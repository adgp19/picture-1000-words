# A Picture Is Worth 1000 Words

A small website where each entry pairs one picture with a story of exactly
 1,000 words. Stories are sorted into Fiction and Nonfiction.

**Live site:** https://pictureonethousandwords.com

## How it works

The whole site is a single file, `index.html`. There is no build step and
nothing to install. Every entry is one item in the `ENTRIES` list near the
bottom of the file, with these fields:

- `title`: the story's title
- `author`: who wrote it
- `category`: `"fiction"` or `"nonfiction"`
- `alt`: a short description of the picture, for screen readers
- `credit`: who took the photo (`by`, `source`, `year` and `url`)
- `image`: the picture, embedded in the file
- `story`: the text, with a blank line between paragraphs

The page counts the words in each story automatically.

## Adding a new entry

1. Add a new item to the `ENTRIES` list in `index.html`.
2. Commit the change. GitHub Pages republishes the site within a minute or two.

## Credits

- Site design and story text: [your name and any other authors]
- Pictures are credited to their photographers on each entry's page.
  All pictures remain the property of their owners.

## Contact

support@pictureonethousandwords.com