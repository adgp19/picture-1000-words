export function navigateTo(router, href, language) {
  if (language === "en") {
    router.push(href);
  } else {
    window.location.assign(href);
  }
}