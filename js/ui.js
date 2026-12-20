function createPlaceholder(route) {
  const section = document.createElement("section");
  section.className = "placeholder-card";
  section.setAttribute("aria-labelledby", "placeholder-title");

  const symbol = document.createElement("div");
  symbol.className = "placeholder-symbol";
  symbol.setAttribute("aria-hidden", "true");
  symbol.textContent = route.symbol;

  const copy = document.createElement("div");
  const eyebrow = document.createElement("p");
  eyebrow.className = "eyebrow";
  eyebrow.textContent = "DE BASIS STAAT KLAAR";

  const heading = document.createElement("h2");
  heading.id = "placeholder-title";
  heading.textContent = `${route.title} wordt voorbereid`;

  const message = document.createElement("p");
  message.className = "placeholder-copy";
  message.textContent = "Deze pagina wordt in een volgende ontwikkelstap uitgewerkt.";

  copy.append(eyebrow, heading, message);
  section.append(symbol, copy);
  return section;
}

export function renderRoute(route) {
  const title = document.querySelector("#page-title");
  const subtitle = document.querySelector("#page-subtitle");
  const content = document.querySelector("#page-content");

  if (!title || !subtitle || !content) {
    return;
  }

  title.textContent = route.title;
  subtitle.textContent = route.subtitle;
  content.replaceChildren(createPlaceholder(route));
}
