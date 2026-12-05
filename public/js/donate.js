const form = document.querySelector("#donate-form");
const amount = document.querySelector("#amount");
const error = document.querySelector("#error");
const thanks = document.querySelector("#thanks");
const mode = document.querySelector("#mode");

for (const button of document.querySelectorAll("[data-amount]")) {
  button.addEventListener("click", () => {
    amount.value = button.dataset.amount;
    for (const other of document.querySelectorAll("[data-amount]")) {
      other.setAttribute("aria-pressed", other === button ? "true" : "false");
    }
  });
}
document.querySelector('[data-amount="101"]').setAttribute("aria-pressed", "true");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  error.hidden = true;
  thanks.hidden = true;
  const body = Object.fromEntries(new FormData(form));
  body.amount = Number(body.amount);
  const response = await fetch("/api/donate/order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const order = await response.json();
  if (!response.ok) {
    error.textContent = order.error || "Could not start the donation.";
    error.hidden = false;
    return;
  }
  if (order.mock) {
    mode.textContent = "Razorpay keys are not set, so this stays a local test.";
    const paid = await fetch("/api/donate/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: order.orderId }),
    }).then((res) => res.json());
    thanks.textContent = `Recorded a local test of ₹${paid.amount}. Add Razorpay keys in .env for a real payment.`;
    thanks.hidden = false;
    return;
  }
  await loadCheckout();
  const checkout = new Razorpay({
    key: order.keyId,
    amount: order.amount,
    currency: order.currency,
    name: "Shivjagga",
    description: "Seva",
    order_id: order.orderId,
    prefill: { name: body.name, contact: body.phone },
    handler: async (result) => {
      const verified = await fetch("/api/donate/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: result.razorpay_order_id,
          paymentId: result.razorpay_payment_id,
          signature: result.razorpay_signature,
        }),
      });
      const data = await verified.json();
      if (!verified.ok) {
        error.textContent = data.error || "Payment could not be verified.";
        error.hidden = false;
        return;
      }
      thanks.textContent = `Thank you. ₹${data.amount} has been received.`;
      thanks.hidden = false;
    },
  });
  checkout.open();
});

function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
}
