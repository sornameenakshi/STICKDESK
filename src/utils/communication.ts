import { DeliveryExtensionRequest, Language, Order, ShopProfile } from "../types";
import { ORDER_STATUS_LABELS } from "../constants/measurements";

export function formatIndianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const formatted = formatIndianPhone(phone);
  return `https://wa.me/${formatted}?text=${encodeURIComponent(message)}`;
}

export function buildSmsUrl(phone: string, message: string): string {
  return `sms:${phone}?body=${encodeURIComponent(message)}`;
}

export function formatReadableDate(iso: string): string {
  if (!iso) return "-";
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const [y, m, d] = parts.map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function buildOrderReceiptMessage(
  order: Order,
  shop: ShopProfile,
  lang: Language
): string {
  if (lang === "ta") {
    return `வணக்கம் ${order.customerName},\n${shop.shopName} சார்பாக உங்கள் தையல் ஆர்டர் ரசீது:\nஆர்டர் எண்: ${order.id}\nமொத்த உருப்படிகள்: ${order.totalItems}\nடெலிவரி தேதி: ${formatReadableDate(order.expectedDeliveryDate)}\nமொத்த தொகை: ₹${order.totalAmount}\nமுன்பணம்: ₹${order.advancePayment}\nமீதி தொகை: ₹${order.remainingBalance}\nதொடர்புக்கு: ${shop.phone}`;
  }
  return `Hello ${order.customerName},\nHere is your stitching order receipt from ${shop.shopName}:\nOrder ID: ${order.id}\nItems: ${order.totalItems}\nDelivery Date: ${formatReadableDate(order.expectedDeliveryDate)}\nTotal: ₹${order.totalAmount}\nAdvance Paid: ₹${order.advancePayment}\nBalance: ₹${order.remainingBalance}\nShop Contact: ${shop.phone}`;
}

export function buildDeliveryReminderMessage(
  order: Order,
  shop: ShopProfile,
  lang: Language
): string {
  if (lang === "ta") {
    return `அன்புள்ள ${order.customerName}, ${shop.shopName}-ல் உங்கள் தையல் ஆர்டர் (${order.id}) ${formatReadableDate(order.expectedDeliveryDate)} அன்று வழங்கத் தயாராக உள்ளது. தயவுசெய்து கடைக்கு வரவும். தொடர்புக்கு: ${shop.phone}`;
  }
  return `Dear ${order.customerName}, your stitching order (${order.id}) from ${shop.shopName} is scheduled for collection on ${formatReadableDate(order.expectedDeliveryDate)}. Kindly visit our shop. Contact: ${shop.phone}`;
}

export function buildStatusUpdateMessage(
  order: Order,
  shop: ShopProfile,
  lang: Language
): string {
  const statusLabel = ORDER_STATUS_LABELS[order.status][lang];
  if (lang === "ta") {
    return `அன்புள்ள ${order.customerName}, உங்கள் ஆர்டர் (${order.id}) தற்போதைய நிலை: ${statusLabel}. டெலிவரி தேதி: ${formatReadableDate(order.expectedDeliveryDate)}. - ${shop.shopName}`;
  }
  return `Dear ${order.customerName}, update on your order (${order.id}) from ${shop.shopName}: Current status is "${statusLabel}". Expected delivery: ${formatReadableDate(order.expectedDeliveryDate)}.`;
}

export function buildExtensionRequestMessage(
  req: Pick<
    DeliveryExtensionRequest,
    "customerName" | "orderId" | "additionalDays" | "revisedDeliveryDate" | "reason"
  >,
  shop: ShopProfile,
  lang: Language
): string {
  if (lang === "ta") {
    return `அன்புள்ள ${req.customerName}, தவிர்க்க முடியாத காரணத்தால் (${req.reason}) உங்கள் ஆர்டர் (${req.orderId}) குறித்த தேதியில் முடிக்க இயலவில்லை. மேலும் ${req.additionalDays} நாட்கள் அவகாசம் கேட்டுக்கொள்கிறோம். புதிய டெலிவரி தேதி: ${formatReadableDate(req.revisedDeliveryDate)}. இது உங்களுக்கு சம்மதமா? தொடர்புக்கு: ${shop.phone} (${shop.shopName})`;
  }
  return `Dear ${req.customerName}, due to ${req.reason}, we are unable to complete your order (${req.orderId}) on the scheduled delivery date. We kindly request an additional ${req.additionalDays} day(s). Your revised delivery date is ${formatReadableDate(req.revisedDeliveryDate)}. Would this be acceptable? Reply YES to accept or NO to call us at ${shop.phone}. - ${shop.shopName}`;
}
