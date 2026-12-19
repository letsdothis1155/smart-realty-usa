(() => {
  "use strict";
  const nav = document.querySelector("#menu");
  const toggle = document.querySelector(".toggle");
  const explore = nav.querySelector("details");
  function menu(open) {
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("open", open);
    if (!open) explore.open = false;
  }
  toggle.addEventListener("click", () => {
    menu(!nav.classList.contains("open"));
    if (nav.classList.contains("open")) nav.querySelector("a").focus({ preventScroll: true });
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    if (explore.open) {
      explore.open = false;
      explore.querySelector("summary").focus();
    } else if (nav.classList.contains("open")) {
      menu(false);
      toggle.focus();
    }
  });
  document.addEventListener("click", event => {
    if (!toggle.contains(event.target) && (!nav.contains(event.target) || event.target.closest("a"))) menu(false);
  });
  document.addEventListener("focusin", event => {
    if (!nav.contains(event.target) && !toggle.contains(event.target)) menu(false);
  });

  const photo = document.querySelector(".gallery img");
  if (!photo) return;
  const caption = document.querySelector("#caption");
  const slides = [
    [photo.getAttribute("src"), photo.alt, caption.textContent],
    ["/images/gallery/g-06.jpg", "Sunlit living room with tall arched windows and a fireplace", "Sunlight framed by twin arches"],
    ["/images/gallery/g-01.jpg", "Living room with a wood ceiling and corner windows", "A living room wrapped in glass"],
    ["/images/gallery/g-14.jpg", "Covered porch with a blue floor", "A blue porch and a garden out back"]
  ];
  const number = value => String(value).padStart(2, "0");
  let index = 0;
  document.querySelectorAll(".slide-buttons button").forEach((button, i) => {
    button.addEventListener("click", () => {
      index = (index + (i ? 1 : -1) + slides.length) % slides.length;
      const [src, alt, title] = slides[index];
      photo.src = src;
      photo.alt = alt;
      caption.textContent = title;
      document.querySelector("#count").textContent = number(index + 1) + " of " + number(slides.length);
    });
  });
  const controls = document.querySelectorAll(".switch button");
  for (const button of controls) {
    button.addEventListener("click", () => {
      for (const other of controls) {
        other.setAttribute("aria-pressed", String(other === button));
        document.getElementById(other.getAttribute("aria-controls")).hidden = other !== button;
      }
    });
  }
})();
