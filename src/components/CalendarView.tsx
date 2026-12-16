import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Clock, MessageCircle, Phone } from "lucide-react";
import { Language, Order, ShopProfile } from "../types";
import { t } from "../i18n";
import { addDaysISO, toDateInput } from "../storage/db";
import { ORDER_STATUS_LABELS } from "../constants/measurements";
import {
  buildDeliveryReminderMessage,
  buildWhatsAppUrl,
  formatReadableDate,
} from "../utils/communication";

type CalendarMode = "daily" | "weekly" | "monthly";

interface CalendarViewProps {
  orders: Order[];
  shopProfile: ShopProfile;
  lang: Language;
  onAdvanceOrderStatus: (orderId: string) => void;
  onOpenExtensionForOrder: (order: Order) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  orders,
  shopProfile,
  lang,
  onAdvanceOrderStatus,
  onOpenExtensionForOrder,
}) => {
  const today = toDateInput(new Date());
  const tomorrow = addDaysISO(today, 1);

  const [mode, setMode] = useState<CalendarMode>("monthly");
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [cursorMonth, setCursorMonth] = useState<Date>(() => new Date());

  const getOrderCategoryTone = (o: Order) => {
    if (o.status === "Delivered") {
      return {
        label: lang === "ta" ? "முடிந்தது" : "Completed",
        badgeClass: "bg-[#ECF8F1] text-[#155734]",
      };
    }
    if (o.expectedDeliveryDate < today) {
      return {
        label: lang === "ta" ? "தாமதம்" : "Delayed",
        badgeClass: "bg-[#FCEBF1] text-[#8E1C4A]",
      };
    }
    if (o.expectedDeliveryDate === today) {
      return {
        label: lang === "ta" ? "இன்று" : "Today",
        badgeClass: "bg-[#EAE0FF] text-[#5B32B8]",
      };
    }
    if (o.expectedDeliveryDate === tomorrow) {
      return {
        label: lang === "ta" ? "நாளை" : "Tomorrow",
        badgeClass: "bg-[#FFF3E0] text-[#8A4B08]",
      };
    }
    return {
      label: lang === "ta" ? "வரவிருக்கும்" : "Upcoming",
      badgeClass: "bg-[#F4EEFF] text-[#221836]",
    };
  };

  const monthDays = useMemo(() => {
    const year = cursorMonth.getFullYear();
    const month = cursorMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{ iso: string; dayNum: number; inMonth: boolean }> = [];
    for (let i = 0; i < startWeekday; i++) {
      const prev = new Date(year, month, 1 - (startWeekday - i));
      cells.push({ iso: toDateInput(prev), dayNum: prev.getDate(), inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, month, d);
      cells.push({ iso: toDateInput(dt), dayNum: d, inMonth: true });
    }
    while (cells.length % 7 !== 0) {
      const last = cells[cells.length - 1];
      const nextIso = addDaysISO(last.iso, 1);
      cells.push({
        iso: nextIso,
        dayNum: Number(nextIso.split("-")[2]),
        inMonth: false,
      });
    }
    return cells;
  }, [cursorMonth]);

  const weekDays = useMemo(() => {
    const [y, m, d] = selectedDate.split("-").map(Number);
    const base = new Date(y, m - 1, d);
    const weekday = base.getDay();
    const start = new Date(y, m - 1, d - weekday);
    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(start);
      dt.setDate(start.getDate() + i);
      return toDateInput(dt);
    });
  }, [selectedDate]);

  const dayOrders = useMemo(
    () => orders.filter((o) => o.expectedDeliveryDate === selectedDate),
    [orders, selectedDate]
  );

  const legendItems = [
    { label: lang === "ta" ? "இன்று" : "Today", cls: "bg-[#6D3FD6]" },
    { label: lang === "ta" ? "நாளை" : "Tomorrow", cls: "bg-[#D97706]" },
    { label: lang === "ta" ? "தாமதம்" : "Delayed", cls: "bg-[#B91C5C]" },
    { label: lang === "ta" ? "வரவிருக்கும்" : "Upcoming", cls: "bg-[#8B6AD9]" },
    { label: lang === "ta" ? "முடிந்தது" : "Completed", cls: "bg-[#15803D]" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#221836]">
            {t(lang, "navCalendar")}
          </h1>
          <p className="text-sm text-[#584B70]">
            {lang === "ta"
              ? "தினசரி, வாராந்திர மற்றும் மாதாந்திர டெலிவரி அட்டவணை"
              : "Daily, weekly, and monthly stitching & delivery schedule"}
          </p>
        </div>

        {/* Daily / Weekly / Monthly Switcher */}
        <div className="inline-flex p-1 rounded-2xl bg-[#F4EEFF] border border-[#DDD0FA] self-start">
          {(
            [
              { id: "daily", label: lang === "ta" ? "தினசரி" : "Daily" },
              { id: "weekly", label: lang === "ta" ? "வாரம்" : "Weekly" },
              { id: "monthly", label: lang === "ta" ? "மாதம்" : "Monthly" },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`min-h-[40px] px-4 rounded-xl text-sm font-semibold transition-colors ${
                mode === m.id ? "bg-[#6D3FD6] text-white" : "text-[#221836]"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Color & Status Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#584B70]">
        {legendItems.map((item) => (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full ${item.cls}`} />
            <span>{item.label}</span>
          </span>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Calendar Surface */}
        <section className="lg:col-span-7 rounded-3xl bg-white border border-[#E8DFF3] p-5 space-y-4">
          {mode === "monthly" && (
            <>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    setCursorMonth(
                      new Date(cursorMonth.getFullYear(), cursorMonth.getMonth() - 1, 1)
                    )
                  }
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] flex items-center justify-center"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <h2 className="font-display font-bold text-lg text-[#221836]">
                  {cursorMonth.toLocaleDateString("en-IN", {
                    month: "long",
                    year: "numeric",
                  })}
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setCursorMonth(
                      new Date(cursorMonth.getFullYear(), cursorMonth.getMonth() + 1, 1)
                    )
                  }
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] flex items-center justify-center"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-[#584B70]">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                  <div key={d} className="py-1.5">
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {monthDays.map((cell) => {
                  const cellOrders = orders.filter(
                    (o) => o.expectedDeliveryDate === cell.iso
                  );
                  const isSelected = cell.iso === selectedDate;
                  const isToday = cell.iso === today;
                  const hasOverdue = cellOrders.some(
                    (o) => o.status !== "Delivered" && o.expectedDeliveryDate < today
                  );
                  const hasReadyOrPending = cellOrders.some(
                    (o) => o.status !== "Delivered"
                  );

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => setSelectedDate(cell.iso)}
                      className={`min-h-[54px] p-1.5 rounded-xl border flex flex-col items-center justify-between transition-colors ${
                        isSelected
                          ? "bg-[#6D3FD6] text-white border-[#6D3FD6]"
                          : isToday
                            ? "bg-[#F4EEFF] text-[#221836] border-[#6D3FD6]"
                            : cell.inMonth
                              ? "bg-[#FCF9F5] text-[#221836] border-[#E8DFF3] hover:bg-[#F4EEFF]"
                              : "bg-white text-[#9D90B2] border-transparent"
                      }`}
                    >
                      <span className="font-mono-num text-xs font-semibold">
                        {cell.dayNum}
                      </span>
                      {cellOrders.length > 0 && (
                        <span
                          className={`font-mono-num text-[10px] font-bold px-1.5 rounded ${
                            isSelected
                              ? "bg-white/20 text-white"
                              : hasOverdue
                                ? "bg-[#FCEBF1] text-[#8E1C4A]"
                                : hasReadyOrPending
                                  ? "bg-[#EAE0FF] text-[#5B32B8]"
                                  : "bg-[#ECF8F1] text-[#155734]"
                          }`}
                        >
                          {cellOrders.length}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {mode === "weekly" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setSelectedDate(addDaysISO(selectedDate, -7))}
                  className="min-h-[44px] px-3 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm font-medium inline-flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>{lang === "ta" ? "முந்தைய வாரம்" : "Prev Week"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDate(today)}
                  className="min-h-[40px] px-3 rounded-xl bg-[#F4EEFF] text-xs font-semibold text-[#5B32B8]"
                >
                  {lang === "ta" ? "இன்று" : "Today"}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDate(addDaysISO(selectedDate, 7))}
                  className="min-h-[44px] px-3 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm font-medium inline-flex items-center gap-1"
                >
                  <span>{lang === "ta" ? "அடுத்த வாரம்" : "Next Week"}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                {weekDays.map((iso) => {
                  const list = orders.filter((o) => o.expectedDeliveryDate === iso);
                  const isSel = iso === selectedDate;
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => setSelectedDate(iso)}
                      className={`w-full p-3.5 rounded-2xl border flex items-center justify-between text-left ${
                        isSel
                          ? "bg-[#F4EEFF] border-[#6D3FD6]"
                          : "bg-[#FCF9F5] border-[#E8DFF3]"
                      }`}
                    >
                      <div>
                        <p className="font-display font-bold text-sm text-[#221836]">
                          {formatReadableDate(iso)}
                          {iso === today ? (lang === "ta" ? " · இன்று" : " · Today") : ""}
                          {iso === tomorrow ? (lang === "ta" ? " · நாளை" : " · Tomorrow") : ""}
                        </p>
                        <p className="text-xs text-[#584B70]">
                          {list.length > 0
                            ? list.map((o) => o.customerName).join(", ")
                            : lang === "ta"
                              ? "டெலிவரி இல்லை"
                              : "No deliveries scheduled"}
                        </p>
                      </div>
                      <span className="font-mono-num font-bold text-base text-[#6D3FD6]">
                        {list.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {mode === "daily" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setSelectedDate(addDaysISO(selectedDate, -1))}
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] flex items-center justify-center"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="text-center">
                  <p className="font-display font-bold text-lg text-[#221836]">
                    {formatReadableDate(selectedDate)}
                  </p>
                  <p className="text-xs text-[#584B70]">
                    {dayOrders.length} {lang === "ta" ? "ஆர்டர்கள்" : "scheduled order(s)"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDate(addDaysISO(selectedDate, 1))}
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] flex items-center justify-center"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] font-mono-num text-sm"
              />
            </div>
          )}
        </section>

        {/* Selected Date Orders Detail */}
        <section className="lg:col-span-5 rounded-3xl bg-white border border-[#E8DFF3] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-[#221836]">
              {formatReadableDate(selectedDate)}
            </h2>
            <span className="font-mono-num text-xs font-semibold text-[#584B70]">
              {dayOrders.length} {lang === "ta" ? "ஆர்டர்கள்" : "orders"}
            </span>
          </div>

          {dayOrders.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#FCF9F5] border border-[#E8DFF3] text-center text-sm text-[#584B70]">
              {lang === "ta"
                ? "இந்த தேதியில் டெலிவரிகள் எதுவும் இல்லை."
                : "No deliveries scheduled for this date."}
            </div>
          ) : (
            <div className="space-y-3">
              {dayOrders.map((order) => {
                const tone = getOrderCategoryTone(order);
                return (
                  <div
                    key={order.id}
                    className="p-4 rounded-2xl bg-[#FCF9F5] border border-[#E8DFF3] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display font-bold text-base text-[#221836]">
                          {order.customerName}
                        </p>
                        <p className="text-xs text-[#584B70] font-mono-num">
                          {order.id} · {order.totalItems} {lang === "ta" ? "உருப்படிகள்" : "items"} ·{" "}
                          {ORDER_STATUS_LABELS[order.status][lang]}
                        </p>
                      </div>
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${tone.badgeClass}`}>
                        {tone.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <a
                        href={`tel:${order.customerPhone}`}
                        className="min-h-[38px] px-3 rounded-xl bg-white border border-[#E8DFF3] text-xs font-medium inline-flex items-center gap-1"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>{t(lang, "callCustomer")}</span>
                      </a>
                      <a
                        href={buildWhatsAppUrl(
                          order.customerPhone,
                          buildDeliveryReminderMessage(order, shopProfile, lang)
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[38px] px-3 rounded-xl bg-[#ECF8F1] text-xs font-medium text-[#155734] inline-flex items-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>{t(lang, "sendReminder")}</span>
                      </a>
                      {order.status !== "Delivered" && (
                        <>
                          <button
                            type="button"
                            onClick={() => onAdvanceOrderStatus(order.id)}
                            className="min-h-[38px] px-3 rounded-xl bg-[#EAE0FF] text-xs font-semibold text-[#221836]"
                          >
                            {t(lang, "advanceStatus")}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenExtensionForOrder(order)}
                            className="min-h-[38px] px-3 rounded-xl bg-[#FCEBF1] text-xs font-medium text-[#8E1C4A] inline-flex items-center gap-1"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>{t(lang, "requestExtension")}</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
