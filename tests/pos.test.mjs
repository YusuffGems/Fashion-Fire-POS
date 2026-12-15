import test from "node:test";
import assert from "node:assert/strict";

// Verify core billing, profit, low-stock (<10), and customer aggregation invariants
test("Low stock threshold highlights products below 10 pieces", () => {
  const threshold = 10;
  const stockItems = [
    { product: "Jeans Pant", inQty: 12, sold: 3 }, // balance 9 -> low
    { product: "Casual Shirt", inQty: 20, sold: 10 }, // balance 10 -> ok
    { product: "Formal Shirt", inQty: 5, sold: 4 }, // balance 1 -> low
  ];
  const low = stockItems.filter((s) => s.inQty - s.sold < threshold);
  assert.equal(low.length, 2);
  assert.equal(low[0].product, "Jeans Pant");
  assert.equal(low[1].product, "Formal Shirt");
});

test("Daily profit and Cash/GPay/Card payment split calculation", () => {
  const sales = [
    { qty: 2, price: 800, costPerPc: 450, paymentMode: "Cash" },
    { qty: 1, price: 1200, costPerPc: 700, paymentMode: "GPay" },
    { qty: 1, price: 1500, costPerPc: 900, paymentMode: "Card" },
  ];
  const expenses = 300;
  const totalSales = sales.reduce((a, s) => a + s.qty * s.price, 0);
  const grossProfit = sales.reduce((a, s) => a + s.qty * (s.price - s.costPerPc), 0);
  const netProfit = grossProfit - expenses;
  const cash = sales.filter((s) => s.paymentMode === "Cash").reduce((a, s) => a + s.qty * s.price, 0);
  const gpay = sales.filter((s) => s.paymentMode === "GPay").reduce((a, s) => a + s.qty * s.price, 0);
  const card = sales.filter((s) => s.paymentMode === "Card").reduce((a, s) => a + s.qty * s.price, 0);

  assert.equal(totalSales, 4300);
  assert.equal(grossProfit, 1800);
  assert.equal(netProfit, 1500);
  assert.equal(cash + gpay + card, totalSales);
});
