const roastSelect = document.getElementById("roast");
const bagsInput = document.getElementById("bags");
const bagsLabel = document.getElementById("bags-label");
const cadenceRow = document.getElementById("cadence");
const totalPrice = document.getElementById("total-price");
const reserveBtn = document.getElementById("reserve-btn");
const statusEl = document.getElementById("status");

let cadenceWeeks = 2;

function renderPrice() {
  const option = roastSelect.options[roastSelect.selectedIndex];
  const unitPrice = Number(option.dataset.price || 18);
  const bags = Number(bagsInput.value || 2);
  bagsLabel.textContent = String(bags);
  const discounted = unitPrice * bags * 0.9;
  totalPrice.textContent = `$${discounted.toFixed(2)}`;
}

roastSelect.addEventListener("change", () => {
  statusEl.textContent = "";
  renderPrice();
});

bagsInput.addEventListener("input", () => {
  statusEl.textContent = "";
  renderPrice();
});

cadenceRow.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-weeks]");
  if (!button) return;
  cadenceWeeks = Number(button.dataset.weeks);
  cadenceRow.querySelectorAll("button").forEach((btn) => {
    btn.classList.toggle("is-active", btn === button);
  });
  statusEl.textContent = "";
});

reserveBtn.addEventListener("click", () => {
  const bags = Number(bagsInput.value || 2);
  const label =
    cadenceWeeks === 1
      ? "every week"
      : cadenceWeeks === 2
        ? "every 2 weeks"
        : "monthly";
  statusEl.textContent = `Preview saved: ${bags} bag${bags > 1 ? "s" : ""} delivered ${label} (${totalPrice.textContent}).`;
});

renderPrice();
