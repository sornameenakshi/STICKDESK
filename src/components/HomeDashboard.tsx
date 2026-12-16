import React, { useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronRight,
  Clock,
  Image as ImageIcon,
  MessageCircle,
  Phone,
  Plus,
  QrCode,
  Ruler,
  Scissors,
  ShoppingBag,
  Users,
  Briefcase,
} from "lucide-react";
import {
  AppNotification,
  Language,
  MainTab,
  Order,
  ShopProfile,
  StitchMateData,
  SubView,
} from "../types";
import { t } from "../i18n";
import { addDaysISO, toDateInput } from "../storage/db";
import { buildDeliveryReminderMessage, buildWhatsAppUrl, formatReadableDate } from "../utils/communication";
import { ORDER_STATUS_FLOW, ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "../constants/measurements";

interface HomeDashboardProps {
  data: StitchMateData;
  lang: Language;
  onSaveShopProfile: (profile: ShopProfile) => void;
  onSkipSetup: () => void;
  onNavigateTab: (tab: MainTab, filter?: string) => void;
  onOpenSubView: (view: SubView) => void;
  onOpenAddCustomer: () => void;
  onOpenNewOrder: () => void;
  onOpenQrScanner: () => void;
  onAdvanceOrderStatus: (orderId: string) => void;
  onOpenExtensionForOrder: (order: Order) => void;
  onMarkNotificationRead: (id: string) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  data,
  lang,
  onSaveShopProfile,
  onSkipSetup,
  onNavigateTab,
  onOpenSubView,
  onOpenAddCustomer,
  onOpenNewOrder,
  onOpenQrScanner,
  onAdvanceOrderStatus,
  onOpenExtensionForOrder,
  onMarkNotificationRead,
}) => {
  const today = toDateInput(new Date());
  const tomorrow = addDaysISO(today, 1);

  const [shopForm, setShopForm] = useState<ShopProfile>(data.shopProfile);

  const activeOrders = data.orders.filter((o) => o.status !== "Delivered");
  const newOrders = data.orders.filter((o) => o.status === "New Order");
  const pendingOrders = activeOrders;
  const stitchingOrders = data.orders.filter(
    (o) => o.status === "Stitching Started" || o.status === "Stitching in Progress"
  );
  const readyOrders = data.orders.filter((o) => o.status === "Ready for Delivery");
  const deliveredOrders = data.orders.filter((o) => o.status === "Delivered");
  const overdueOrders = activeOrders.filter((o) => o.expectedDeliveryDate < today);
  const todaysDeliveries = activeOrders.filter((o) => o.expectedDeliveryDate === today);
  const tomorrowsDeliveries = activeOrders.filter((o) => o.expectedDeliveryDate === tomorrow);
  const pendingPaymentOrders = data.orders.filter((o) => o.remainingBalance > 0);
  const totalPendingAmount = pendingPaymentOrders.reduce((sum, o) => sum + o.remainingBalance, 0);

  const showSetupBanner = !data.shopProfile.setupCompleted && !data.shopProfile.setupSkipped;

  const handleSaveSetup = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveShopProfile({
      ...shopForm,
      setupCompleted: true,
      setupSkipped: false,
    });
  };

  const kpiCards = [
    {
      label: t(lang, "totalCustomers"),
      value: String(data.customers.length),
      tone: "bg-[#F4EEFF] text-[#221836]",
      onClick: () => onNavigateTab("customers"),
    },
    {
      label: t(lang, "totalOrders"),
      value: String(data.orders.length),
      tone: "bg-white text-[#221836]",
      onClick: () => onNavigateTab("orders", "all"),
    },
    {
      label: t(lang, "newOrders"),
      value: String(newOrders.length),
      tone: "bg-white text-[#221836]",
      onClick: () => onNavigateTab("orders", "New Order"),
    },
    {
      label: t(lang, "pendingOrders"),
      value: String(pendingOrders.length),
      tone: "bg-white text-[#221836]",
      onClick: () => onNavigateTab("orders", "pending"),
    },
    {
      label: t(lang, "stitchingInProgress"),
      value: String(stitchingOrders.length),
      tone: "bg-[#F4EEFF] text-[#221836]",
      onClick: () => onNavigateTab("orders", "stitching"),
    },
    {
      label: t(lang, "readyForDelivery"),
      value: String(readyOrders.length),
      tone: "bg-[#ECF8F1] text-[#155734]",
      onClick: () => onNavigateTab("orders", "Ready for Delivery"),
    },
    {
      label: t(lang, "deliveredOrders"),
      value: String(deliveredOrders.length),
      tone: "bg-white text-[#221836]",
      onClick: () => onNavigateTab("orders", "Delivered"),
    },
    {
      label: t(lang, "overdueOrders"),
      value: String(overdueOrders.length),
      tone: overdueOrders.length > 0 ? "bg-[#FCEBF1] text-[#8E1C4A]" : "bg-white text-[#221836]",
      onClick: () => onNavigateTab("orders", "overdue"),
    },
    {
      label: t(lang, "todaysDeliveries"),
      value: String(todaysDeliveries.length),
      tone: "bg-[#FCEBF1] text-[#221836]",
      onClick: () => onNavigateTab("orders", "today"),
    },
    {
      label: t(lang, "pendingPayments"),
      value: `₹${totalPendingAmount.toLocaleString("en-IN")}`,
      tone: "bg-white text-[#221836]",
      onClick: () => onNavigateTab("orders", "unpaid"),
    },
  ];

  const shortcuts = [
    {
      label: t(lang, "addCustomer"),
      icon: Users,
      accent: "bg-[#F4EEFF] text-[#5B32B8]",
      onClick: onOpenAddCustomer,
    },
    {
      label: t(lang, "newOrder"),
      icon: Plus,
      accent: "bg-[#6D3FD6] text-white",
      onClick: onOpenNewOrder,
    },
    {
      label: t(lang, "addMeasurements"),
      icon: Ruler,
      accent: "bg-[#FCEBF1] text-[#9E3563]",
      onClick: () => onOpenSubView("measurements"),
    },
    {
      label: t(lang, "viewCustomers"),
      icon: Users,
      accent: "bg-white text-[#221836] border border-[#E8DFF3]",
      onClick: () => onNavigateTab("customers"),
    },
    {
      label: t(lang, "viewOrders"),
      icon: ShoppingBag,
      accent: "bg-white text-[#221836] border border-[#E8DFF3]",
      onClick: () => onNavigateTab("orders", "all"),
    },
    {
      label: t(lang, "calendar"),
      icon: CalendarIcon,
      accent: "bg-white text-[#221836] border border-[#E8DFF3]",
      onClick: () => onNavigateTab("calendar"),
    },
    {
      label: t(lang, "reports"),
      icon: BarChart3,
      accent: "bg-white text-[#221836] border border-[#E8DFF3]",
      onClick: () => onOpenSubView("reports"),
    },
  ];

  const unreadNotifications: AppNotification[] = data.notifications.filter((n) => !n.read);

  return (
    <div className="space-y-6">
      {showSetupBanner && (
        <section className="rounded-3xl bg-[#F4EEFF] border border-[#DDD0FA] p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display font-bold text-lg sm:text-xl text-[#221836]">
                {t(lang, "welcomeSetupTitle")}
              </h2>
              <p className="text-sm text-[#584B70] mt-1 max-w-2xl">
                {t(lang, "welcomeSetupDesc")}
              </p>
            </div>
            <button
              type="button"
              onClick={onSkipSetup}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white text-[#221836] font-semibold text-sm border border-[#E8DFF3] hover:bg-[#FCF9F5] whitespace-nowrap shrink-0 self-start"
            >
              {t(lang, "skipNow")}
            </button>
          </div>

          <form onSubmit={handleSaveSetup} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              value={shopForm.shopName}
              onChange={(e) => setShopForm({ ...shopForm, shopName: e.target.value })}
              placeholder={t(lang, "shopName")}
              className="min-h-[48px] px-4 rounded-xl bg-white border border-[#E8DFF3] text-sm text-[#221836]"
            />
            <input
              type="text"
              value={shopForm.ownerName}
              onChange={(e) => setShopForm({ ...shopForm, ownerName: e.target.value })}
              placeholder={t(lang, "ownerName")}
              className="min-h-[48px] px-4 rounded-xl bg-white border border-[#E8DFF3] text-sm text-[#221836]"
            />
            <input
              type="tel"
              value={shopForm.phone}
              onChange={(e) => setShopForm({ ...shopForm, phone: e.target.value })}
              placeholder={t(lang, "shopPhone")}
              className="min-h-[48px] px-4 rounded-xl bg-white border border-[#E8DFF3] text-sm text-[#221836]"
            />
            <input
              type="text"
              value={shopForm.address}
              onChange={(e) => setShopForm({ ...shopForm, address: e.target.value })}
              placeholder={t(lang, "shopAddress")}
              className="min-h-[48px] px-4 rounded-xl bg-white border border-[#E8DFF3] text-sm text-[#221836]"
            />
            <button
              type="submit"
              className="min-h-[48px] px-5 rounded-xl bg-[#6D3FD6] text-white font-semibold text-sm hover:bg-[#5B32B8] transition-colors whitespace-nowrap"
            >
              {t(lang, "saveShopDetails")}
            </button>
          </form>
        </section>
      )}

      {/* Hero Greeting & Primary Actions */}
      <section className="rounded-3xl bg-white border border-[#E8DFF3] p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#584B70]">
            {data.shopProfile.shopName || "STITCHMATE"} · {t(lang, "tagline")}
          </p>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#221836] mt-1">
            {lang === "ta"
              ? `வணக்கம்${data.shopProfile.ownerName ? `, ${data.shopProfile.ownerName}` : ""}`
              : `Welcome${data.shopProfile.ownerName ? `, ${data.shopProfile.ownerName}` : ""}`}
          </h1>
          <p className="text-sm text-[#584B70] mt-1">
            {lang === "ta"
              ? `இன்று ${todaysDeliveries.length} டெலிவரிகள் · நாளை ${tomorrowsDeliveries.length} டெலிவரிகள் · நிலுவை ${pendingOrders.length} ஆர்டர்கள்`
              : `${todaysDeliveries.length} deliveries today · ${tomorrowsDeliveries.length} due tomorrow · ${pendingOrders.length} active orders`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onOpenQrScanner}
            className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#FCEBF1] text-[#221836] font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#F9DCE7] transition-colors whitespace-nowrap shrink-0"
          >
            <QrCode className="w-5 h-5 text-[#9E3563]" />
            <span>{t(lang, "scanCustomerQr")}</span>
          </button>
          <button
            type="button"
            onClick={onOpenNewOrder}
            className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#6D3FD6] text-white font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#5B32B8] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-5 h-5" />
            <span>{t(lang, "newOrder")}</span>
          </button>
        </div>
      </section>

      {/* Large Quick Shortcut Buttons */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-bold text-lg text-[#221836]">
            {t(lang, "quickActions")}
          </h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {shortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className={`min-h-[84px] p-4 rounded-2xl flex flex-col items-start justify-between gap-2 text-left transition-transform active:scale-[0.98] ${item.accent}`}
              >
                <Icon className="w-6 h-6 shrink-0" />
                <span className="font-display font-semibold text-sm leading-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Secondary Atelier Tools */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
          <button
            type="button"
            onClick={() => onOpenSubView("gallery")}
            className="min-h-[52px] px-4 py-3 rounded-2xl bg-[#FCF9F5] border border-[#E8DFF3] hover:bg-[#F4EEFF] flex items-center justify-between gap-2 text-left transition-colors"
          >
            <span className="flex items-center gap-2.5 font-medium text-sm text-[#221836]">
              <ImageIcon className="w-5 h-5 text-[#6D3FD6] shrink-0" />
              <span className="truncate">{t(lang, "designGallery")}</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[#584B70] shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => onOpenSubView("extensions")}
            className="min-h-[52px] px-4 py-3 rounded-2xl bg-[#FCF9F5] border border-[#E8DFF3] hover:bg-[#F4EEFF] flex items-center justify-between gap-2 text-left transition-colors"
          >
            <span className="flex items-center gap-2.5 font-medium text-sm text-[#221836]">
              <Clock className="w-5 h-5 text-[#9E3563] shrink-0" />
              <span className="truncate">{t(lang, "deliveryExtensions")}</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[#584B70] shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => onOpenSubView("employees")}
            className="min-h-[52px] px-4 py-3 rounded-2xl bg-[#FCF9F5] border border-[#E8DFF3] hover:bg-[#F4EEFF] flex items-center justify-between gap-2 text-left transition-colors"
          >
            <span className="flex items-center gap-2.5 font-medium text-sm text-[#221836]">
              <Briefcase className="w-5 h-5 text-[#6D3FD6] shrink-0" />
              <span className="truncate">{t(lang, "employeesWorkload")}</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[#584B70] shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => onOpenSubView("reminders")}
            className="min-h-[52px] px-4 py-3 rounded-2xl bg-[#FCF9F5] border border-[#E8DFF3] hover:bg-[#F4EEFF] flex items-center justify-between gap-2 text-left transition-colors"
          >
            <span className="flex items-center gap-2.5 font-medium text-sm text-[#221836]">
              <Bell className="w-5 h-5 text-[#9E3563] shrink-0" />
              <span className="truncate">{t(lang, "automaticReminders")}</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[#584B70] shrink-0" />
          </button>
        </div>
      </section>

      {/* 10 Business Metrics Grid */}
      <section>
        <h2 className="font-display font-bold text-lg text-[#221836] mb-3">
          {lang === "ta" ? "கடை சுருக்கம்" : "Shop Overview"}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {kpiCards.map((card) => (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className={`p-4 rounded-2xl border border-[#E8DFF3] text-left transition-transform active:scale-[0.98] hover:border-[#6D3FD6]/40 ${card.tone}`}
            >
              <p className="text-xs font-medium opacity-80 line-clamp-1">{card.label}</p>
              <p className="font-display font-bold text-2xl sm:text-3xl font-mono-num mt-1.5">
                {card.value}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Two-Column Split: Today & Tomorrow Deliveries + Tailor Reminders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Today's & Tomorrow's Deliveries */}
        <section className="lg:col-span-7 rounded-3xl bg-white border border-[#E8DFF3] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display font-bold text-lg text-[#221836]">
                {lang === "ta"
                  ? "இன்று மற்றும் நாளைய டெலிவரிகள்"
                  : "Today's & Tomorrow's Deliveries"}
              </h2>
              <p className="text-xs text-[#584B70] mt-0.5">
                {lang === "ta"
                  ? `${todaysDeliveries.length} இன்று · ${tomorrowsDeliveries.length} நாளை`
                  : `${todaysDeliveries.length} due today · ${tomorrowsDeliveries.length} due tomorrow`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("orders", "today")}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#F4EEFF] text-[#5B32B8] font-semibold text-xs whitespace-nowrap shrink-0"
            >
              {lang === "ta" ? "அனைத்தும்" : "View All"}
            </button>
          </div>

          {todaysDeliveries.length === 0 && tomorrowsDeliveries.length === 0 ? (
            <div className="py-8 text-center rounded-2xl bg-[#FCF9F5] border border-[#E8DFF3]">
              <CheckCircle2 className="w-8 h-8 text-[#155734] mx-auto mb-2" />
              <p className="text-sm font-medium text-[#221836]">
                {lang === "ta"
                  ? "இன்று மற்றும் நாளை டெலிவரிகள் எதுவும் இல்லை."
                  : "No pending deliveries scheduled for today or tomorrow."}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E8DFF3]">
              {[...todaysDeliveries, ...tomorrowsDeliveries].map((order) => {
                const isToday = order.expectedDeliveryDate === today;
                const nextIdx = ORDER_STATUS_FLOW.indexOf(order.status) + 1;
                const nextStatus =
                  nextIdx < ORDER_STATUS_FLOW.length ? ORDER_STATUS_FLOW[nextIdx] : null;
                const reminderMsg = buildDeliveryReminderMessage(
                  order,
                  data.shopProfile,
                  lang
                );

                return (
                  <div key={order.id} className="py-4 first:pt-1 last:pb-1 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display font-bold text-base text-[#221836]">
                            {order.customerName}
                          </span>
                          <span className="font-mono-num text-xs text-[#584B70]">
                            · {order.id}
                          </span>
                        </div>
                        <p className="text-xs text-[#584B70] mt-1">
                          {isToday ? t(lang, "dueTodayTag") : t(lang, "dueTomorrowTag")} ·{" "}
                          {formatReadableDate(order.expectedDeliveryDate)} ·{" "}
                          {order.totalItems} {lang === "ta" ? "உருப்படிகள்" : "items"} ·{" "}
                          {ORDER_STATUS_LABELS[order.status][lang]}
                        </p>
                        <p className="text-xs font-medium text-[#221836] mt-1 font-mono-num">
                          {PAYMENT_STATUS_LABELS[order.paymentStatus][lang]} ·{" "}
                          {lang === "ta" ? "மீதி:" : "Bal:"} ₹{order.remainingBalance}
                        </p>
                      </div>
                      {nextStatus && (
                        <button
                          type="button"
                          onClick={() => onAdvanceOrderStatus(order.id)}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#EAE0FF] text-[#221836] font-semibold text-xs hover:bg-[#DDD0FA] whitespace-nowrap shrink-0"
                        >
                          {t(lang, "advanceStatus")}: {ORDER_STATUS_LABELS[nextStatus][lang]}
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <a
                        href={`tel:${order.customerPhone}`}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-xs font-medium text-[#221836] inline-flex items-center gap-1.5 hover:bg-[#F4EEFF]"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>{t(lang, "callCustomer")}</span>
                      </a>
                      <a
                        href={buildWhatsAppUrl(order.customerPhone, reminderMsg)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#ECF8F1] text-xs font-medium text-[#155734] inline-flex items-center gap-1.5 hover:bg-[#DCF3E6]"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>{t(lang, "sendReminder")}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => onOpenExtensionForOrder(order)}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FCEBF1] text-xs font-medium text-[#8E1C4A] inline-flex items-center gap-1.5 hover:bg-[#F9DCE7]"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>{t(lang, "requestExtension")}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Automatic Tailor Reminders */}
        <section className="lg:col-span-5 rounded-3xl bg-white border border-[#E8DFF3] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-bold text-lg text-[#221836]">
              {t(lang, "automaticReminders")}
            </h2>
            <button
              type="button"
              onClick={() => onOpenSubView("reminders")}
              className="text-xs font-semibold text-[#6D3FD6] hover:underline whitespace-nowrap shrink-0"
            >
              {lang === "ta" ? "விவரம்" : "Open All"}
            </button>
          </div>

          <div className="space-y-3">
            {unreadNotifications.map((notif) => (
              <div
                key={notif.id}
                className="p-3.5 rounded-2xl bg-[#F4EEFF] border border-[#DDD0FA] flex items-start justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-[#221836]">{notif.title}</p>
                  <p className="text-xs text-[#584B70] mt-0.5">{notif.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onMarkNotificationRead(notif.id)}
                  className="text-xs font-semibold text-[#6D3FD6] whitespace-nowrap shrink-0"
                >
                  {lang === "ta" ? "சரி" : "Dismiss"}
                </button>
              </div>
            ))}

            {overdueOrders.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigateTab("orders", "overdue")}
                className="w-full text-left p-4 rounded-2xl bg-[#FCEBF1] border border-[#F5C6D8] hover:bg-[#F9DCE7] transition-colors"
              >
                <div className="flex items-center gap-2 text-[#8E1C4A] font-semibold text-sm">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === "ta"
                      ? `${overdueOrders.length} தாமதமான ஆர்டர்கள் கவனம் தேவை`
                      : `${overdueOrders.length} overdue order(s) need attention`}
                  </span>
                </div>
                <p className="text-xs text-[#584B70] mt-1">
                  {overdueOrders
                    .slice(0, 3)
                    .map((o) => `${o.customerName} (${o.totalItems})`)
                    .join(" · ")}
                </p>
              </button>
            )}

            <div className="p-4 rounded-2xl bg-[#FCF9F5] border border-[#E8DFF3]">
              <p className="text-sm font-semibold text-[#221836]">
                {lang === "ta"
                  ? `நாளை டெலிவரிக்கு ${tomorrowsDeliveries.length} ஆர்டர்கள் உள்ளன.`
                  : `You have ${tomorrowsDeliveries.length} order(s) scheduled for delivery tomorrow.`}
              </p>
              {tomorrowsDeliveries.length > 0 && (
                <p className="text-xs text-[#584B70] mt-1">
                  {tomorrowsDeliveries
                    .map(
                      (o) =>
                        `${o.customerName} (${o.totalItems} · ${formatReadableDate(o.expectedDeliveryDate)})`
                    )
                    .join(", ")}
                </p>
              )}
            </div>

            <div className="p-4 rounded-2xl bg-[#FCF9F5] border border-[#E8DFF3]">
              <p className="text-sm font-semibold text-[#221836]">
                {lang === "ta"
                  ? `தையல் நிலுவையில் ${stitchingOrders.length} ஆர்டர்கள் · வழங்கத் தயார் ${readyOrders.length}`
                  : `${stitchingOrders.length} stitching in progress · ${readyOrders.length} ready for delivery`}
              </p>
              <p className="text-xs text-[#584B70] mt-1 font-mono-num">
                {lang === "ta"
                  ? `நிலுவை தொகை: ₹${totalPendingAmount.toLocaleString("en-IN")} (${pendingPaymentOrders.length} ஆர்டர்கள்)`
                  : `Pending payments: ₹${totalPendingAmount.toLocaleString("en-IN")} across ${pendingPaymentOrders.length} order(s)`}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onOpenSubView("measurements")}
              className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-[#F4EEFF] text-[#221836] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#EAE0FF] transition-colors"
            >
              <Scissors className="w-4 h-4 text-[#6D3FD6]" />
              <span>
                {lang === "ta"
                  ? "குரல் / புகைப்படம் மூலம் அளவு சேர்க்க"
                  : "Record Measurements (Voice / Photo Scan)"}
              </span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
