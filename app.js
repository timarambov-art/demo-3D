const booking = document.querySelector("#booking");
const form = booking.querySelector("form");
const { arrival, departure, guests } = form.elements;
const status = form.querySelector("[role=status]");
const bookingContact = form.querySelector("[data-booking-contact]");

function localDateString(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function nextDay(value) {
  const day = new Date(`${value}T12:00:00`);
  day.setDate(day.getDate() + 1);
  return localDateString(day);
}

function updateDateLimits() {
  arrival.min = localDateString(new Date());
  departure.min = nextDay(arrival.value || arrival.min);
}

function resetResult() {
  departure.setCustomValidity("");
  status.textContent = "";
  bookingContact.hidden = true;
}

updateDateLimits();
document.querySelectorAll("[data-booking-open]").forEach((trigger) => {
  trigger.addEventListener("click", (event) => {
    event.preventDefault();
    updateDateLimits();
    booking.showModal();
  });
});

booking.querySelector("[data-booking-close]").addEventListener("click", () => booking.close());
form.addEventListener("input", () => {
  resetResult();
  updateDateLimits();
});

departure.addEventListener("invalid", () => {
  if (departure.validity.rangeUnderflow && arrival.value) {
    departure.setCustomValidity("Выберите дату выезда позже даты заезда.");
  }
});

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  updateDateLimits();
  if (!form.reportValidity()) return;

  const dates = dateFormatter.formatRange(
    new Date(`${arrival.value}T12:00:00`),
    new Date(`${departure.value}T12:00:00`),
  );
  const count = Number(guests.value);
  const guestWord = count === 1 ? "гость" : "гостя";
  status.textContent = `Тестовый запрос готов. ${dates}, ${count} ${guestWord}.`;
  bookingContact.hidden = false;
});

const viewer = document.querySelector("#photo-viewer");
const viewerImage = viewer.querySelector("img");
const viewerCaption = viewer.querySelector("[data-photo-caption]");

document.querySelectorAll("[data-photo-open]").forEach((trigger) => {
  trigger.addEventListener("click", (event) => {
    event.preventDefault();
    const image = trigger.querySelector("img");
    viewerImage.src = image.currentSrc || image.src;
    viewerImage.alt = image.alt;
    viewerCaption.textContent = trigger.closest("figure")?.querySelector("figcaption")?.textContent.trim() || image.alt;
    viewer.showModal();
  });
});

viewer.querySelector("[data-photo-close]").addEventListener("click", () => viewer.close());
