import { jsPDF } from "jspdf";
import * as XLSX from "xlsx";
import { Customer, Order, ShopProfile } from "../types";
import { formatReadableDate } from "./communication";

export function downloadOrderReceiptPdf(order: Order, shop: ShopProfile) {
  const doc = new jsPDF({ unit: "mm", format: "a5" });
  doc.setFillColor(244, 238, 255);
  doc.rect(0, 0, 148, 32, "F");

  doc.setTextColor(34, 24, 54);
  doc.setFontSize(16);
  doc.text(shop.shopName || "STITCHMATE Tailoring", 12, 14);
  doc.setFontSize(9);
  doc.setTextColor(88, 75, 112);
  doc.text(`${shop.address || ""}  |  Ph: ${shop.phone || "-"}`, 12, 22);
  doc.text("DIGITAL ORDER RECEIPT", 12, 28);

  doc.setTextColor(34, 24, 54);
  doc.setFontSize(11);
  let y = 44;
  const rows: Array<[string, string]> = [
    ["Order ID", order.id],
    ["Customer", `${order.customerName} (${order.customerPhone})`],
    ["Order Date", formatReadableDate(order.orderDate)],
    ["Expected Delivery", formatReadableDate(order.expectedDeliveryDate)],
    ["Status", order.status],
    ["Blouses", String(order.itemCounts.blouses)],
    ["Chudidhars", String(order.itemCounts.chudidhars)],
    ["Sarees", String(order.itemCounts.sarees)],
    ["Pants", String(order.itemCounts.pants)],
    ["Other Items", String(order.itemCounts.other)],
    ["Total Items", String(order.totalItems)],
    ["Design Notes", order.designPreferences || "-"],
    ["Total Amount", `Rs. ${order.totalAmount}`],
    ["Advance Paid", `Rs. ${order.advancePayment}`],
    ["Remaining Balance", `Rs. ${order.remainingBalance}`],
    ["Payment Status", `${order.paymentStatus} (${order.paymentMethod})`],
  ];

  for (const [label, value] of rows) {
    doc.setFont("helvetica", "bold");
    doc.text(label, 12, y);
    doc.setFont("helvetica", "normal");
    const wrapped = doc.splitTextToSize(value, 78);
    doc.text(wrapped, 62, y);
    y += Math.max(7, wrapped.length * 5.5);
  }

  doc.setFontSize(8);
  doc.setTextColor(110, 95, 135);
  doc.text("Generated with STITCHMATE – Simple Stitching. Smarter Management.", 12, 198);
  doc.save(`${order.id}_Receipt.pdf`);
}

export function downloadSummaryReportPdf(
  customers: Customer[],
  orders: Order[],
  shop: ShopProfile
) {
  const doc = new jsPDF();
  doc.setFillColor(244, 238, 255);
  doc.rect(0, 0, 210, 28, "F");
  doc.setTextColor(34, 24, 54);
  doc.setFontSize(18);
  doc.text(`${shop.shopName || "STITCHMATE"} — Business Report`, 14, 14);
  doc.setFontSize(10);
  doc.setTextColor(88, 75, 112);
  doc.text(`Generated on ${new Date().toLocaleDateString("en-IN")} | Phone: ${shop.phone || "-"}`, 14, 22);

  const totalRevenue = orders.reduce((s, o) => s + o.totalAmount, 0);
  const collected = orders.reduce((s, o) => s + o.advancePayment, 0);
  const pendingPay = orders.reduce((s, o) => s + o.remainingBalance, 0);
  const completed = orders.filter((o) => o.status === "Delivered").length;

  let y = 40;
  doc.setTextColor(34, 24, 54);
  doc.setFontSize(12);
  doc.text("Summary Metrics", 14, y);
  y += 8;
  doc.setFontSize(10);
  const summary = [
    `Total Customers: ${customers.length}`,
    `Total Orders: ${orders.length} (Delivered: ${completed}, Active: ${orders.length - completed})`,
    `Total Order Value: Rs. ${totalRevenue}`,
    `Collected Amount: Rs. ${collected}`,
    `Pending Balance: Rs. ${pendingPay}`,
  ];
  for (const line of summary) {
    doc.text(line, 14, y);
    y += 7;
  }

  y += 6;
  doc.setFontSize(12);
  doc.text("Recent Orders", 14, y);
  y += 8;
  doc.setFontSize(9);
  for (const o of orders.slice(0, 25)) {
    const line = `${o.id} | ${o.customerName} | Items: ${o.totalItems} | Due: ${o.expectedDeliveryDate} | ${o.status} | Rs.${o.totalAmount} (Bal: Rs.${o.remainingBalance})`;
    doc.text(line.slice(0, 105), 14, y);
    y += 6;
    if (y > 278) {
      doc.addPage();
      y = 20;
    }
  }

  doc.save(`StitchMate_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportCustomersExcel(customers: Customer[]) {
  const rows = customers.map((c) => ({
    "Customer ID": c.id,
    Name: c.name,
    Phone: c.phone,
    Email: c.email || "",
    Address: c.address || "",
    "Registration Date": c.registrationDate,
    "Saved Categories": Object.keys(c.measurements).join(", ") || "None",
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Customers");
  XLSX.writeFile(wb, `StitchMate_Customers_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportOrdersExcel(orders: Order[]) {
  const rows = orders.map((o) => ({
    "Order ID": o.id,
    "Customer Name": o.customerName,
    "Customer Phone": o.customerPhone,
    "Order Date": o.orderDate,
    "Delivery Date": o.expectedDeliveryDate,
    "Total Items": o.totalItems,
    Blouses: o.itemCounts.blouses,
    Chudidhars: o.itemCounts.chudidhars,
    Sarees: o.itemCounts.sarees,
    Pants: o.itemCounts.pants,
    Other: o.itemCounts.other,
    Status: o.status,
    "Total Amount": o.totalAmount,
    "Advance Paid": o.advancePayment,
    "Remaining Balance": o.remainingBalance,
    "Payment Status": o.paymentStatus,
    "Payment Method": o.paymentMethod,
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Orders");
  XLSX.writeFile(wb, `StitchMate_Orders_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
