const get = (id) => document.getElementById(id);
const version =
  new URLSearchParams(location.search).get("version") === "b" ? "B" : "A";
const key = "consistency.is117.demo.v1";
const price = 2800;
function describe(o) {
  return (
    o.ref +
    " · Version " +
    o.version +
    " · " +
    o.item +
    " · " +
    o.size +
    " × " +
    o.quantity +
    " · " +
    money(o.totalCents)
  );
}
const money = (n) => "$" + (n / 100).toFixed(2);
const form = document.querySelector("form");
const qty = get("qty");
get("price").textContent = money(price) + " each · White";
if (version === "B") {
  get("edition").textContent = "02 / Style guide";
  get("tip").hidden = false;
  form.hidden = true;
  get("choose").onclick = () => {
    get("tip").hidden = true;
    form.hidden = false;
    form.querySelector("input").focus();
  };
}
function update() {
  get("error").textContent = "";
  get("summary").textContent = qty.validity.valid
    ? (form.elements.size.value || "Select size") +
      " × " +
      qty.value +
      " · Total " +
      money(price * qty.value)
    : "Total unavailable";
}
function read() {
  const orders = JSON.parse(localStorage.getItem(key) || "[]");
  if (!Array.isArray(orders)) throw new Error("Invalid history");
  return orders;
}
function historyList() {
  const list = get("orders");
  list.replaceChildren();
  try {
    const orders = read();
    if (!orders.length) list.textContent = "No demo orders yet.";
    for (const order of orders) {
      const item = document.createElement("li");
      item.textContent = describe(order);
      list.append(item);
    }
  } catch {
    list.textContent = "History unavailable. Check browser storage.";
  }
}
form.oninput = update;
form.onsubmit = (event) => {
  event.preventDefault();
  if (form.hidden) return;
  const size = form.elements.size.value;
  if (!size) {
    get("error").textContent = "Choose a size first.";
    form.querySelector("input").focus();
    return;
  }
  if (!qty.validity.valid) {
    get("error").textContent = "Enter a whole number from 1 to 10.";
    qty.focus();
    return;
  }
  const ref = "TEE-" + crypto.randomUUID().slice(0, 8).toUpperCase();
  const order = {
    ref,
    version,
    item: "White tee",
    size,
    quantity: Number(qty.value),
    totalCents: price * qty.value,
  };
  try {
    localStorage.setItem(key, JSON.stringify([order, ...read()]));
  } catch {
    get("error").textContent =
      "Order not saved. Enable browser storage and try again.";
    return;
  }
  window.history.replaceState(null, "", "#" + ref);
  show(order);
  historyList();
};
function show(order) {
  get("tip").hidden = true;
  form.hidden = true;
  get("details").textContent = describe(order);
  get("receipt").hidden = false;
  get("receipt").focus();
}
get("again").onclick = () => {
  window.history.replaceState(null, "", location.pathname + location.search);
  location.reload();
};
form.reset();
update();
historyList();
if (location.hash.startsWith("#TEE-")) {
  try {
    const saved = read().find(
      (o) => o.ref === location.hash.slice(1) && o.version === version,
    );
    if (saved) show(saved);
  } catch {
    get("error").textContent = "Receipt unavailable.";
  }
}
