import { legacySlugs } from "./stories.js";
import { publicationCatalog } from "./publications.js";

// Deterministic offline catalog for CI, with the same public routing and image pipeline.
export const offline = process.env.NEXT_PUBLIC_SUPABASE_URL === "https://example.invalid";
export const fixtures = offline ? publicationCatalog(legacySlugs.map((file,i) => ({
  file, number:i+1, words:120, fields:{
    title:file.replaceAll("-"," "), author:"Test author", category:i===1?"nonfiction":"fiction",
    width:i===2?600:800, height:i===2?800:640, alt:"Test photograph",
    by:"Photographer", year:"2020", source:"Test collection", body:"A sample paragraph for browser testing. ".repeat(20)
  }
}))) : [];
