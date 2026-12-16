import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  Clock,
  MessageCircle,
  Phone,
  Send,
} from "lucide-react";
import {
  DeliveryExtensionRequest,
  Language,
  Order,
  ShopProfile,
} from "../types";
import { t } from "../i18n";
import { addDaysISO, toDateInput } from "../storage/db";
import {
  buildDeliveryReminderMessage,
  buildExtensionRequestMessage,
  buildSmsUrl,
  buildWhatsAppUrl,
  formatReadableDate,
} from "../utils/communication";

interface ExtensionsAndRemindersViewProps {
  mode: "extensions" | "reminders";
  orders: Order[];
  extensions: DeliveryExtensionRequest[];
  shopProfile: ShopProfile;
  lang: Language;
  preselectedOrder: Order | null;
  onCreateExtension: (
    req: Omit<DeliveryExtensionRequest, "id" | "createdAt" | "status">
  ) => DeliveryExtensionRequest;
  onRespondExtension: (extensionId: string, accept: boolean) => void;
  onBack: () => void;
}

export const ExtensionsAndRemindersView: React.FC<ExtensionsAndRemindersViewProps> = ({
  mode,
  orders,
  extensions,
  shopProfile,
  lang,
  preselectedOrder,
  onCreateExtension,
  onRespondExtension,
  onBack,
}) => {
  const today = toDateInput(new Date());
  const tomorrow = addDaysISO(today, 1);
  const activeOrders = orders.filter((o) => o.status !== "Delivered");

  const [activeTab, setActiveTab] = useState<"extensions" | "reminders">(mode);
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    preselectedOrder?.id || activeOrders[0]?.id || ""
  );
  const [reason, setReason] = useState<string>("heavy festive stitching workload");
  const [additionalDays, setAdditionalDays] = useState<number>(2);
  const [createdFeedback, setCreatedFeedback] = useState<string>("");

  useEffect(() => {
    setActiveTab(mode);
  }, [mode]);

  useEffect(() => {
    if (preselectedOrder) {
      setSelectedOrderId(preselectedOrder.id);
      setActiveTab("extensions");
    }
  }, [preselectedOrder]);

  const targetOrder = orders.find((o) => o.id === selectedOrderId) || activeOrders[0];
  const revisedDate = targetOrder
    ? addDaysISO(targetOrder.expectedDeliveryDate, additionalDays)
    : addDaysISO(today, additionalDays);

  const previewMessage = targetOrder
    ? buildExtensionRequestMessage(
        {
          customerName: targetOrder.customerName,
          orderId: targetOrder.id,
          additionalDays,
          revisedDeliveryDate: revisedDate,
          reason: reason || "unexpected circumstances",
        },
        shopProfile,
        lang
      )
    : "";

  const handleCreateExtension = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetOrder) return;
    onCreateExtension({
      orderId: targetOrder.id,
      customerId: targetOrder.customerId,
      customerName: targetOrder.customerName,
      customerPhone: targetOrder.customerPhone,
      currentDeliveryDate: targetOrder.expectedDeliveryDate,
      additionalDays,
      revisedDeliveryDate: revisedDate,
      reason: reason.trim() || "unexpected circumstances",
      customerMessage: previewMessage,
    });
    setCreatedFeedback(
      lang === "ta"
        ? "தேதி நீட்டிப்பு கோரிக்கை உருவாக்கப்பட்டது. வாட்ஸ்அப் மூலம் அனுப்பவும் அல்லது வாடிக்கையாளர் பதிலைப் பதிவு செய்யவும்."
        : "Delivery extension request saved! Send via WhatsApp/SMS or record customer response below."
    );
    setTimeout(() => setCreatedFeedback(""), 4000);
  };

  const dueToday = activeOrders.filter((o) => o.expectedDeliveryDate === today);
  const dueTomorrow = activeOrders.filter((o) => o.expectedDeliveryDate === tomorrow);
  const overdue = activeOrders.filter((o) => o.expectedDeliveryDate < today);
  const ready = activeOrders.filter((o) => o.status === "Ready for Delivery");
  const unpaid = orders.filter((o) => o.remainingBalance > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] rounded-2xl bg-white border border-[#E8DFF3] flex items-center justify-center text-[#221836]"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display font-bold text-2xl text-[#221836]">
              {activeTab === "extensions"
                ? t(lang, "deliveryExtensions")
                : t(lang, "automaticReminders")}
            </h1>
            <p className="text-xs text-[#584B70]">
              {lang === "ta"
                ? "வாடிக்கையாளர் நினைவூட்டல்கள் மற்றும் டெலிவரி தேதி நீட்டிப்பு கோரிக்கைகள்"
                : "Tailor alerts, customer WhatsApp reminders, and delivery extension approvals"}
            </p>
          </div>
        </div>

        <div className="inline-flex p-1 rounded-2xl bg-[#F4EEFF] border border-[#DDD0FA]">
          <button
            type="button"
            onClick={() => setActiveTab("extensions")}
            className={`min-h-[40px] px-4 rounded-xl text-sm font-semibold ${
              activeTab === "extensions" ? "bg-[#6D3FD6] text-white" : "text-[#221836]"
            }`}
          >
            {t(lang, "deliveryExtensions")}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("reminders")}
            className={`min-h-[40px] px-4 rounded-xl text-sm font-semibold ${
              activeTab === "reminders" ? "bg-[#6D3FD6] text-white" : "text-[#221836]"
            }`}
          >
            {t(lang, "automaticReminders")}
          </button>
        </div>
      </div>

      {activeTab === "extensions" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Create Extension Request Form */}
          <form
            onSubmit={handleCreateExtension}
            className="lg:col-span-6 rounded-3xl bg-white border border-[#E8DFF3] p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-display font-bold text-lg text-[#221836]">
              {t(lang, "requestExtension")}
            </h2>

            <div>
              <label className="block text-sm font-medium text-[#221836] mb-1">
                {lang === "ta" ? "வாடிக்கையாளர் & ஆர்டர் தேர்வு" : "Select Customer & Order"}
              </label>
              <select
                value={selectedOrderId}
                onChange={(e) => setSelectedOrderId(e.target.value)}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm"
              >
                {activeOrders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.customerName} ({o.id}) · Due {formatReadableDate(o.expectedDeliveryDate)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#221836] mb-1">
                {lang === "ta" ? "தாமதத்திற்கான காரணம்" : "Reason for Delay"}
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {[
                  "heavy festive stitching workload",
                  "embroidery / handwork finishing time",
                  "unexpected power / machine maintenance",
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setReason(preset)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#F4EEFF] text-xs font-medium text-[#221836] hover:bg-[#EAE0FF]"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#221836] mb-1.5">
                {lang === "ta" ? "கூடுதல் நாட்கள் தேவை" : "Additional Days Required"}
              </label>
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3, 5, 7].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setAdditionalDays(d)}
                    className={`min-h-[44px] px-4 rounded-xl font-mono-num font-bold text-sm border ${
                      additionalDays === d
                        ? "bg-[#6D3FD6] text-white border-[#6D3FD6]"
                        : "bg-[#FCF9F5] text-[#221836] border-[#E8DFF3]"
                    }`}
                  >
                    +{d} {lang === "ta" ? "நாள்" : "day(s)"}
                  </button>
                ))}
              </div>
            </div>

            {targetOrder && (
              <div className="rounded-2xl bg-[#F4EEFF] border border-[#DDD0FA] p-4 space-y-2">
                <p className="text-xs font-semibold text-[#584B70]">
                  {lang === "ta" ? "புதிய டெலிவரி தேதி:" : "Revised Delivery Date:"}{" "}
                  <strong className="font-mono-num text-sm text-[#221836]">
                    {formatReadableDate(revisedDate)}
                  </strong>
                </p>
                <p className="text-xs text-[#221836] bg-white rounded-xl p-3 border border-[#E8DFF3]">
                  {previewMessage}
                </p>
              </div>
            )}

            {createdFeedback && (
              <div className="p-3 rounded-xl bg-[#ECF8F1] text-[#155734] text-sm font-medium">
                {createdFeedback}
              </div>
            )}

            <div className="flex flex-wrap gap-2.5">
              <button
                type="submit"
                disabled={!targetOrder}
                className="flex-1 min-h-[50px] px-5 rounded-2xl bg-[#6D3FD6] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#5B32B8]"
              >
                <Send className="w-4 h-4" />
                <span>{lang === "ta" ? "கோரிக்கையை சேமி" : "Save Extension Request"}</span>
              </button>
              {targetOrder && (
                <>
                  <a
                    href={buildWhatsAppUrl(targetOrder.customerPhone, previewMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[50px] px-4 rounded-2xl bg-[#ECF8F1] text-[#155734] font-semibold text-sm inline-flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </a>
                  <a
                    href={buildSmsUrl(targetOrder.customerPhone, previewMessage)}
                    className="min-h-[50px] px-4 rounded-2xl bg-[#FCEBF1] text-[#8E1C4A] font-semibold text-sm inline-flex items-center justify-center gap-2"
                  >
                    <span>SMS</span>
                  </a>
                </>
              )}
            </div>
          </form>

          {/* Extension Requests & Customer Response Handling */}
          <section className="lg:col-span-6 rounded-3xl bg-white border border-[#E8DFF3] p-5 sm:p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-[#221836]">
              {lang === "ta"
                ? "நீட்டிப்பு கோரிக்கைகள் & வாடிக்கையாளர் பதில்"
                : "Extension Requests & Customer Responses"}
            </h2>

            {extensions.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[#FCF9F5] border border-[#E8DFF3] text-center text-sm text-[#584B70]">
                {lang === "ta"
                  ? "இதுவரை தேதி நீட்டிப்பு கோரிக்கைகள் இல்லை."
                  : "No delivery extension requests created yet."}
              </div>
            ) : (
              <div className="space-y-3">
                {extensions.map((ext) => (
                  <div
                    key={ext.id}
                    className="p-4 rounded-2xl bg-[#FCF9F5] border border-[#E8DFF3] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display font-bold text-base text-[#221836]">
                          {ext.customerName} ·{" "}
                          <span className="font-mono-num text-xs text-[#584B70]">
                            {ext.orderId}
                          </span>
                        </p>
                        <p className="text-xs text-[#584B70] mt-0.5">
                          {formatReadableDate(ext.currentDeliveryDate)} →{" "}
                          <strong className="text-[#221836]">
                            {formatReadableDate(ext.revisedDeliveryDate)}
                          </strong>{" "}
                          (+{ext.additionalDays}d) · {ext.reason}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                          ext.status === "Accepted"
                            ? "bg-[#ECF8F1] text-[#155734]"
                            : ext.status === "Contact Tailor"
                              ? "bg-[#FCEBF1] text-[#8E1C4A]"
                              : "bg-[#EAE0FF] text-[#5B32B8]"
                        }`}
                      >
                        {ext.status}
                      </span>
                    </div>

                    {ext.status === "Pending" && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onRespondExtension(ext.id, true)}
                          className="min-h-[44px] px-3 py-2 rounded-xl bg-[#ECF8F1] text-[#155734] font-semibold text-xs inline-flex items-center justify-center gap-1.5 border border-[#BDE5CC]"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>
                            {lang === "ta"
                              ? "ஆம் – புதிய தேதியை ஏற்கவும்"
                              : "YES – Accept New Delivery Date"}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRespondExtension(ext.id, false)}
                          className="min-h-[44px] px-3 py-2 rounded-xl bg-[#FCEBF1] text-[#8E1C4A] font-semibold text-xs inline-flex items-center justify-center gap-1.5 border border-[#F5C6D8]"
                        >
                          <Phone className="w-4 h-4" />
                          <span>
                            {lang === "ta"
                              ? "இல்லை – தையல்காரரை தொடர்பு கொள்க"
                              : "NO – Contact Tailor"}
                          </span>
                        </button>
                      </div>
                    )}

                    {ext.status === "Contact Tailor" && (
                      <div className="p-3 rounded-xl bg-[#FCEBF1] border border-[#F5C6D8] flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-[#8E1C4A] font-medium">
                          {lang === "ta"
                            ? `வாடிக்கையாளர் மாற்று ஏற்பாட்டிற்கு பேச விரும்புகிறார் · கடை எண்: ${shopProfile.phone}`
                            : `Customer requested to discuss an alternative date · Shop: ${shopProfile.phone}`}
                        </div>
                        <a
                          href={`tel:${ext.customerPhone}`}
                          className="min-h-[38px] px-3.5 rounded-xl bg-[#8E1C4A] text-white font-semibold text-xs inline-flex items-center gap-1.5"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{lang === "ta" ? "இப்போது அழை" : "Call Now"}</span>
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        /* Automatic Tailor Reminders & Customer Delivery Reminders */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            {
              title: lang === "ta" ? "தாமதமான ஆர்டர்கள்" : "Overdue Orders",
              list: overdue,
              tone: "bg-[#FCEBF1] border-[#F5C6D8]",
            },
            {
              title: lang === "ta" ? "இன்றைய டெலிவரிகள்" : "Orders Due Today",
              list: dueToday,
              tone: "bg-[#F4EEFF] border-[#DDD0FA]",
            },
            {
              title: lang === "ta" ? "நாளைய டெலிவரிகள்" : "Orders Due Tomorrow",
              list: dueTomorrow,
              tone: "bg-white border-[#E8DFF3]",
            },
            {
              title: lang === "ta" ? "வழங்கத் தயார் ஆர்டர்கள்" : "Ready for Delivery",
              list: ready,
              tone: "bg-[#ECF8F1] border-[#BDE5CC]",
            },
            {
              title: lang === "ta" ? "நிலுவை பணம் உள்ள ஆர்டர்கள்" : "Pending Payments",
              list: unpaid,
              tone: "bg-white border-[#E8DFF3]",
            },
          ].map((group) => (
            <section key={group.title} className={`rounded-3xl border p-5 space-y-3 ${group.tone}`}>
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-[#221836] flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#6D3FD6]" />
                  <span>{group.title}</span>
                </h2>
                <span className="font-mono-num font-bold text-sm text-[#221836]">
                  {group.list.length}
                </span>
              </div>

              {group.list.length === 0 ? (
                <p className="text-xs text-[#584B70]">
                  {lang === "ta" ? "எதுவும் இல்லை" : "All clear in this group."}
                </p>
              ) : (
                <div className="space-y-2">
                  {group.list.map((o) => {
                    const msg = buildDeliveryReminderMessage(o, shopProfile, lang);
                    return (
                      <div
                        key={o.id}
                        className="p-3 rounded-2xl bg-white border border-[#E8DFF3] flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-semibold text-sm text-[#221836]">
                            {o.customerName} ·{" "}
                            <span className="font-mono-num text-xs text-[#584B70]">
                              {o.id}
                            </span>
                          </p>
                          <p className="text-xs text-[#584B70] font-mono-num">
                            {o.totalItems} items · {formatReadableDate(o.expectedDeliveryDate)} · Bal ₹
                            {o.remainingBalance}
                          </p>
                        </div>
                        <div className="flex gap-1.5">
                          <a
                            href={`tel:${o.customerPhone}`}
                            className="min-h-[38px] px-3 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-xs font-medium inline-flex items-center gap-1"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>{t(lang, "callCustomer")}</span>
                          </a>
                          <a
                            href={buildWhatsAppUrl(o.customerPhone, msg)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[38px] px-3 rounded-xl bg-[#ECF8F1] text-[#155734] text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
