import React from "react";
import { ArrowLeft, Download, FileSpreadsheet } from "lucide-react";
import { Customer, Language, Order, ShopProfile } from "../types";
import { t } from "../i18n";
import { toDateInput } from "../storage/db";
import {
  downloadSummaryReportPdf,
  exportOrdersExcel,
} from "../utils/reports";

interface ReportsViewProps {
  customers: Customer[];
  orders: Order[];
  shopProfile: ShopProfile;
  lang: Language;
  onBack: () => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  customers,
  orders,
  shopProfile,
  lang,
  onBack,
}) => {
  const today = toDateInput(new Date());
  const currentMonth = today.slice(0, 7);

  const dailyOrders = orders.filter((o) => o.orderDate === today).length;
  const monthlyOrdersList = orders.filter((o) => o.orderDate.startsWith(currentMonth));
  const completedOrders = orders.filter((o) => o.status === "Delivered").length;
  const pendingOrders = orders.filter((o) => o.status !== "Delivered").length;
  const delayedOrders = orders.filter(
    (o) => o.status !== "Delivered" && o.expectedDeliveryDate < today
  ).length;
  const monthlyRevenue = monthlyOrdersList.reduce((sum, o) => sum + o.totalAmount, 0);
  const pendingPayments = orders.reduce((sum, o) => sum + o.remainingBalance, 0);

  const categoryCounts = [
    {
      name: lang === "ta" ? "பிளவுஸ்" : "Blouses",
      count: orders.reduce((s, o) => s + o.itemCounts.blouses, 0),
      color: "#6D3FD6",
    },
    {
      name: lang === "ta" ? "சுடிதார்" : "Chudidhars",
      count: orders.reduce((s, o) => s + o.itemCounts.chudidhars, 0),
      color: "#C04B82",
    },
    {
      name: lang === "ta" ? "சேலை" : "Sarees",
      count: orders.reduce((s, o) => s + o.itemCounts.sarees, 0),
      color: "#8A63D2",
    },
    {
      name: lang === "ta" ? "பேண்ட்" : "Pants",
      count: orders.reduce((s, o) => s + o.itemCounts.pants, 0),
      color: "#D97706",
    },
    {
      name: lang === "ta" ? "பிற" : "Other",
      count: orders.reduce((s, o) => s + o.itemCounts.other, 0),
      color: "#584B70",
    },
  ];
  const maxCategoryCount = Math.max(1, ...categoryCounts.map((c) => c.count));

  const statusBreakdown = [
    {
      label: lang === "ta" ? "முடிந்தது" : "Completed",
      value: completedOrders,
      color: "#15803D",
    },
    {
      label: lang === "ta" ? "நிலுவையில்" : "Pending",
      value: Math.max(0, pendingOrders - delayedOrders),
      color: "#6D3FD6",
    },
    {
      label: lang === "ta" ? "தாமதம்" : "Delayed",
      value: delayedOrders,
      color: "#B91C5C",
    },
  ];
  const maxStatus = Math.max(1, ...statusBreakdown.map((s) => s.value));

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
              {t(lang, "reports")}
            </h1>
            <p className="text-xs text-[#584B70]">
              {lang === "ta"
                ? "ஆர்டர்கள், வருமானம் மற்றும் அதிகம் கேட்கப்படும் ஆடை வகைகள்"
                : "Shop performance, revenue, pending payments, and category insights"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => downloadSummaryReportPdf(customers, orders, shopProfile)}
            className="min-h-[46px] px-4 rounded-2xl bg-[#6D3FD6] text-white font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#5B32B8]"
          >
            <Download className="w-4 h-4" />
            <span>{lang === "ta" ? "PDF அறிக்கை" : "Download PDF"}</span>
          </button>
          <button
            type="button"
            onClick={() => exportOrdersExcel(orders)}
            className="min-h-[46px] px-4 rounded-2xl bg-[#EAE0FF] text-[#221836] font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#DDD0FA]"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{lang === "ta" ? "Excel அறிக்கை" : "Download Excel"}</span>
          </button>
        </div>
      </div>

      {/* 9 Key Report Metrics */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: t(lang, "totalCustomers"), value: String(customers.length) },
          { label: t(lang, "totalOrders"), value: String(orders.length) },
          {
            label: lang === "ta" ? "இன்றைய ஆர்டர்கள்" : "Daily Orders",
            value: String(dailyOrders),
          },
          {
            label: lang === "ta" ? "மாதாந்திர ஆர்டர்கள்" : "Monthly Orders",
            value: String(monthlyOrdersList.length),
          },
          {
            label: lang === "ta" ? "முடிந்த ஆர்டர்கள்" : "Completed Orders",
            value: String(completedOrders),
          },
          { label: t(lang, "pendingOrders"), value: String(pendingOrders) },
          {
            label: lang === "ta" ? "தாமத ஆர்டர்கள்" : "Delayed Orders",
            value: String(delayedOrders),
          },
          {
            label: lang === "ta" ? "மாத வருமானம்" : "Monthly Revenue",
            value: `₹${monthlyRevenue.toLocaleString("en-IN")}`,
          },
          {
            label: t(lang, "pendingPayments"),
            value: `₹${pendingPayments.toLocaleString("en-IN")}`,
          },
        ].map((card) => (
          <div
            key={card.label}
            className="p-4 rounded-2xl bg-white border border-[#E8DFF3]"
          >
            <p className="text-xs text-[#584B70]">{card.label}</p>
            <p className="font-display font-bold text-2xl font-mono-num text-[#221836] mt-1">
              {card.value}
            </p>
          </div>
        ))}
      </section>

      {/* Simple Visual Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-3xl bg-white border border-[#E8DFF3] p-5 sm:p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-[#221836]">
            {lang === "ta"
              ? "அதிகம் தைக்கப்பட்ட ஆடை வகைகள்"
              : "Most Ordered Clothing Categories"}
          </h2>
          <div className="space-y-3">
            {categoryCounts.map((cat) => {
              const pct = Math.round((cat.count / maxCategoryCount) * 100);
              return (
                <div key={cat.name} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-[#221836]">{cat.name}</span>
                    <span className="font-mono-num font-bold text-[#221836]">
                      {cat.count}
                    </span>
                  </div>
                  <div className="h-3.5 rounded-full bg-[#F4EEFF] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: cat.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-3xl bg-white border border-[#E8DFF3] p-5 sm:p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-[#221836]">
            {lang === "ta" ? "ஆர்டர் நிலை சுருக்கம்" : "Order Completion Breakdown"}
          </h2>
          <div className="space-y-3">
            {statusBreakdown.map((st) => {
              const pct = Math.round((st.value / maxStatus) * 100);
              return (
                <div key={st.label} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-[#221836]">{st.label}</span>
                    <span className="font-mono-num font-bold text-[#221836]">
                      {st.value}
                    </span>
                  </div>
                  <div className="h-3.5 rounded-full bg-[#FCF9F5] border border-[#E8DFF3] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: st.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
