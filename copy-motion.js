(() => {
  const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
  if (!motion.matches || !("IntersectionObserver" in window)) return;

  const copy = document.querySelectorAll([
    "main h2",
    "main h3",
    "main figcaption",
    ".summer__note p",
    ".summer__details section > p",
    ".summer__details ul",
    ".summer__times",
    ".contact address",
  ].join(", "));

  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (!motion.matches) continue;

      target.classList.add("copy-in-view");
      target.addEventListener("animationend", () => {
        target.classList.remove("copy-in-view");
      }, { once: true });
    }
  }, { rootMargin: "0px 0px 16px" });

  copy.forEach((element) => observer.observe(element));
})();
