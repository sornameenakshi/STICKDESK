import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Download,
  Image as ImageIcon,
  MessageCircle,
  Phone,
  Plus,
  Receipt,
  Search,
  Share2,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import {
  ClothingCategory,
  Customer,
  DesignItem,
  Employee,
  Language,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ShopProfile,
} from "../types";
import { t } from "../i18n";
import {
  ORDER_STATUS_FLOW,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from "../constants/measurements";
import { addDaysISO, toDateInput } from "../storage/db";
import {
  buildDeliveryReminderMessage,
  buildOrderReceiptMessage,
  buildSmsUrl,
  buildStatusUpdateMessage,
  buildWhatsAppUrl,
  formatReadableDate,
} from "../utils/communication";
import { downloadOrderReceiptPdf } from "../utils/reports";

interface OrdersViewProps {
  orders: Order[];
  customers: Customer[];
  designs: DesignItem[];
  employees: Employee[];
  shopProfile: ShopProfile;
  lang: Language;
  initialFilter: string;
  preselectedCustomerId: string | null;
  showNewOrderSignal: number;
  onCreateOrder: (
    order: Omit<Order, "id" | "createdAt" | "updatedAt">
  ) => Order;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onRecordPayment: (orderId: string, amountAdded: number, method: PaymentMethod) => void;
  onAssignEmployee: (orderId: string, employeeId: string) => void;
  onOpenExtensionForOrder: (order: Order) => void;
  onOpenMeasurementsForCustomer: (customerId: string) => void;
}

export const OrdersView: React.FC<OrdersViewProps> = ({
  orders,
  customers,
  designs,
  employees,
  shopProfile,
  lang,
  initialFilter,
  preselectedCustomerId,
  showNewOrderSignal,
  onCreateOrder,
  onUpdateOrderStatus,
  onRecordPayment,
  onAssignEmployee,
  onOpenExtensionForOrder,
  onOpenMeasurementsForCustomer,
}) => {
  const today = toDateInput(new Date());
  const tomorrow = addDaysISO(today, 1);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<string>(initialFilter || "all");
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [paymentModalOrder, setPaymentModalOrder] = useState<Order | null>(null);
  const [paymentAddAmount, setPaymentAddAmount] = useState<string>("");
  const [paymentAddMethod, setPaymentAddMethod] = useState<PaymentMethod>("Cash");

  // New Order Form State
  const [customerId, setCustomerId] = useState<string>(
    preselectedCustomerId || customers[0]?.id || ""
  );
  const [orderDate, setOrderDate] = useState<string>(today);
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState<string>(
    addDaysISO(today, 4)
  );
  const [blouses, setBlouses] = useState<number>(1);
  const [chudidhars, setChudidhars] = useState<number>(0);
  const [sarees, setSarees] = useState<number>(0);
  const [pants, setPants] = useState<number>(0);
  const [otherCount, setOtherCount] = useState<number>(0);
  const [designPreferences, setDesignPreferences] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [selectedDesignIds, setSelectedDesignIds] = useState<string[]>([]);
  const [uploadedRefs, setUploadedRefs] = useState<string[]>([]);
  const [totalAmount, setTotalAmount] = useState<string>("900");
  const [advancePayment, setAdvancePayment] = useState<string>("400");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Cash");
  const [assignedEmployeeId, setAssignedEmployeeId] = useState<string>("");

  React.useEffect(() => {
    if (initialFilter) setFilter(initialFilter);
  }, [initialFilter]);

  React.useEffect(() => {
    if (showNewOrderSignal > 0) {
      if (preselectedCustomerId) setCustomerId(preselectedCustomerId);
      setNewOrderOpen(true);
    }
  }, [showNewOrderSignal, preselectedCustomerId]);

  const totalItems = blouses + chudidhars + sarees + pants + otherCount;
  const numTotal = Math.max(0, Number(totalAmount) || 0);
  const numAdvance = Math.min(numTotal, Math.max(0, Number(advancePayment) || 0));
  const remainingBalance = Math.max(0, numTotal - numAdvance);

  const selectedCustomer = customers.find((c) => c.id === customerId);

  const handleUploadReferenceImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result) {
        setUploadedRefs((prev) => [...prev, String(reader.result)]);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || totalItems === 0) return;

    const cats: ClothingCategory[] = [];
    if (blouses > 0) cats.push("blouse");
    if (chudidhars > 0) cats.push("chudidhar");
    if (sarees > 0) cats.push("saree");
    if (pants > 0 || otherCount > 0) cats.push("other");

    const payStatus: PaymentStatus =
      remainingBalance === 0 && numTotal > 0
        ? "Fully Paid"
        : numAdvance > 0
          ? "Partially Paid"
          : "Pending Payment";

    const created = onCreateOrder({
      customerId: selectedCustomer.id,
      customerName: selectedCustomer.name,
      customerPhone: selectedCustomer.phone,
      orderDate,
      expectedDeliveryDate,
      categories: cats,
      itemCounts: {
        blouses,
        chudidhars,
        sarees,
        pants,
        other: otherCount,
      },
      totalItems,
      measurementsSnapshot: selectedCustomer.measurements,
      designPreferences,
      specialInstructions,
      referenceImages: uploadedRefs,
      designGalleryIds: selectedDesignIds,
      totalAmount: numTotal,
      advancePayment: numAdvance,
      remainingBalance,
      paymentDate: numAdvance > 0 ? orderDate : "",
      paymentMethod,
      paymentStatus: payStatus,
      status: "New Order",
      assignedEmployeeId: assignedEmployeeId || undefined,
    });

    setNewOrderOpen(false);
    setDesignPreferences("");
    setSpecialInstructions("");
    setSelectedDesignIds([]);
    setUploadedRefs([]);
    setReceiptOrder(created);
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const q = search.trim().toLowerCase();
      if (
        q &&
        !o.customerName.toLowerCase().includes(q) &&
        !o.customerPhone.includes(q) &&
        !o.id.toLowerCase().includes(q)
      ) {
        return false;
      }

      if (filter === "all") return true;
      if (filter === "pending") return o.status !== "Delivered";
      if (filter === "stitching")
        return o.status === "Stitching Started" || o.status === "Stitching in Progress";
      if (filter === "overdue")
        return o.status !== "Delivered" && o.expectedDeliveryDate < today;
      if (filter === "today")
        return o.status !== "Delivered" && o.expectedDeliveryDate === today;
      if (filter === "tomorrow")
        return o.status !== "Delivered" && o.expectedDeliveryDate === tomorrow;
      if (filter === "unpaid") return o.remainingBalance > 0;
      return o.status === filter;
    });
  }, [orders, search, filter, today, tomorrow]);

  const filterTabs = [
    { id: "all", label: lang === "ta" ? "அனைத்தும்" : "All" },
    { id: "today", label: lang === "ta" ? "இன்று" : "Today" },
    { id: "tomorrow", label: lang === "ta" ? "நாளை" : "Tomorrow" },
    { id: "overdue", label: lang === "ta" ? "தாமதம்" : "Overdue" },
    { id: "pending", label: lang === "ta" ? "நிலுவை" : "Active" },
    { id: "Ready for Delivery", label: lang === "ta" ? "தயார்" : "Ready" },
    { id: "unpaid", label: lang === "ta" ? "பணம் மீதி" : "Unpaid" },
    { id: "Delivered", label: lang === "ta" ? "வழங்கியவை" : "Delivered" },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#221836]">
            {t(lang, "navOrders")}
          </h1>
          <p className="text-sm text-[#584B70]">
            {orders.length} {lang === "ta" ? "மொத்த ஆர்டர்கள்" : "total orders"} ·{" "}
            {orders.filter((o) => o.status !== "Delivered").length}{" "}
            {lang === "ta" ? "செயலில் உள்ளவை" : "active"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setNewOrderOpen(true)}
          className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#6D3FD6] text-white font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#5B32B8] whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-5 h-5" />
          <span>{t(lang, "newOrder")}</span>
        </button>
      </div>

      {/* Search & Segmented Filter Tabs */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-5 h-5 text-[#584B70] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              lang === "ta"
                ? "ஆர்டர் எண், வாடிக்கையாளர் பெயர் அல்லது போன் தேடுக..."
                : "Search by Order ID, customer name, or phone..."
            }
            className="w-full min-h-[52px] pl-12 pr-4 rounded-2xl bg-white border border-[#E8DFF3] text-base text-[#221836]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {filterTabs.map((ft) => (
            <button
              key={ft.id}
              type="button"
              onClick={() => setFilter(ft.id)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                filter === ft.id
                  ? "bg-[#6D3FD6] text-white"
                  : "bg-white border border-[#E8DFF3] text-[#584B70] hover:bg-[#F4EEFF]"
              }`}
            >
              {ft.label}
            </button>
          ))}
        </div>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#E8DFF3] p-8 text-center">
          <p className="text-base font-semibold text-[#221836]">
            {lang === "ta" ? "இந்த பிரிவில் ஆர்டர்கள் இல்லை" : "No orders match this filter"}
          </p>
          <button
            type="button"
            onClick={() => setNewOrderOpen(true)}
            className="mt-4 min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#6D3FD6] text-white font-semibold text-sm inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>{t(lang, "newOrder")}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredOrders.map((order) => {
            const isOverdue =
              order.status !== "Delivered" && order.expectedDeliveryDate < today;
            const isToday =
              order.status !== "Delivered" && order.expectedDeliveryDate === today;
            const idx = ORDER_STATUS_FLOW.indexOf(order.status);
            const nextStatus =
              idx >= 0 && idx + 1 < ORDER_STATUS_FLOW.length
                ? ORDER_STATUS_FLOW[idx + 1]
                : null;
            const assignedEmp = employees.find(
              (e) => e.id === order.assignedEmployeeId
            );

            return (
              <article
                key={order.id}
                className={`rounded-3xl border p-5 space-y-4 ${
                  isOverdue
                    ? "bg-[#FFF7FA] border-[#EFA8C4]"
                    : "bg-white border-[#E8DFF3]"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-bold text-lg text-[#221836]">
                        {order.customerName}
                      </h3>
                      <span className="font-mono-num text-xs text-[#584B70]">
                        · {order.id}
                      </span>
                    </div>
                    <p className="text-sm text-[#584B70] mt-0.5 font-mono-num">
                      {order.customerPhone} · {order.totalItems}{" "}
                      {lang === "ta" ? "உருப்படிகள்" : "items"} ·{" "}
                      {lang === "ta" ? "டெலிவரி:" : "Due:"}{" "}
                      {formatReadableDate(order.expectedDeliveryDate)}
                    </p>
                  </div>

                  <div className="text-right">
                    {isOverdue && (
                      <p className="inline-flex items-center gap-1 text-xs font-bold text-[#8E1C4A]">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>{t(lang, "overdueTag")}</span>
                      </p>
                    )}
                    {isToday && !isOverdue && (
                      <p className="text-xs font-bold text-[#6D3FD6]">
                        {t(lang, "dueTodayTag")}
                      </p>
                    )}
                    <p className="text-sm font-semibold text-[#221836]">
                      {ORDER_STATUS_LABELS[order.status][lang]}
                    </p>
                  </div>
                </div>

                {/* Item Counts Breakdown */}
                <p className="text-xs text-[#584B70]">
                  {[
                    order.itemCounts.blouses > 0 && `Blouses: ${order.itemCounts.blouses}`,
                    order.itemCounts.chudidhars > 0 &&
                      `Chudidhars: ${order.itemCounts.chudidhars}`,
                    order.itemCounts.sarees > 0 && `Sarees: ${order.itemCounts.sarees}`,
                    order.itemCounts.pants > 0 && `Pants: ${order.itemCounts.pants}`,
                    order.itemCounts.other > 0 && `Other: ${order.itemCounts.other}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>

                {order.designPreferences && (
                  <p className="text-sm text-[#221836] bg-[#FCF9F5] rounded-xl px-3.5 py-2 border border-[#E8DFF3]">
                    {order.designPreferences}
                  </p>
                )}

                {/* Status Control + Employee Assignment */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={order.status}
                    onChange={(e) =>
                      onUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                    }
                    className="min-h-[44px] px-3 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm font-medium text-[#221836]"
                  >
                    {ORDER_STATUS_FLOW.map((st) => (
                      <option key={st} value={st}>
                        {ORDER_STATUS_LABELS[st][lang]}
                      </option>
                    ))}
                  </select>

                  {nextStatus ? (
                    <button
                      type="button"
                      onClick={() => onUpdateOrderStatus(order.id, nextStatus)}
                      className="min-h-[44px] px-3.5 rounded-xl bg-[#6D3FD6] text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 hover:bg-[#5B32B8]"
                    >
                      <span>{ORDER_STATUS_LABELS[nextStatus][lang]}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <div className="min-h-[44px] px-3.5 rounded-xl bg-[#ECF8F1] text-[#155734] font-semibold text-xs flex items-center justify-center">
                      {ORDER_STATUS_LABELS.Delivered[lang]}
                    </div>
                  )}
                </div>

                {/* Payment Summary & Employee */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E8DFF3]">
                  <div className="font-mono-num text-xs">
                    <span className="font-bold text-sm text-[#221836]">
                      ₹{order.totalAmount}
                    </span>{" "}
                    · {lang === "ta" ? "முன்பணம்" : "Paid"} ₹{order.advancePayment} ·{" "}
                    <span
                      className={
                        order.remainingBalance > 0
                          ? "font-bold text-[#8E1C4A]"
                          : "font-semibold text-[#155734]"
                      }
                    >
                      {lang === "ta" ? "மீதி" : "Bal"} ₹{order.remainingBalance}
                    </span>{" "}
                    · {PAYMENT_STATUS_LABELS[order.paymentStatus][lang]}
                  </div>

                  {employees.length > 0 && (
                    <select
                      value={order.assignedEmployeeId || ""}
                      onChange={(e) => onAssignEmployee(order.id, e.target.value)}
                      className="min-h-[36px] px-2.5 rounded-lg bg-[#FCF9F5] border border-[#E8DFF3] text-xs text-[#221836]"
                    >
                      <option value="">
                        {assignedEmp
                          ? assignedEmp.name
                          : lang === "ta"
                            ? "பணியாளர் ஒதுக்கு"
                            : "Assign Tailor"}
                      </option>
                      {employees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Action Shortcuts */}
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`tel:${order.customerPhone}`}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-xs font-medium text-[#221836] inline-flex items-center gap-1.5"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{t(lang, "callCustomer")}</span>
                  </a>
                  <a
                    href={buildWhatsAppUrl(
                      order.customerPhone,
                      buildStatusUpdateMessage(order, shopProfile, lang)
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#ECF8F1] text-xs font-medium text-[#155734] inline-flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{t(lang, "sendWhatsapp")}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setReceiptOrder(order)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#F4EEFF] text-xs font-medium text-[#221836] inline-flex items-center gap-1.5"
                  >
                    <Receipt className="w-3.5 h-3.5 text-[#6D3FD6]" />
                    <span>{t(lang, "digitalReceipt")}</span>
                  </button>
                  {order.remainingBalance > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentModalOrder(order);
                        setPaymentAddAmount(String(order.remainingBalance));
                      }}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#EAE0FF] text-xs font-semibold text-[#221836] inline-flex items-center gap-1.5"
                    >
                      <Wallet className="w-3.5 h-3.5 text-[#5B32B8]" />
                      <span>{t(lang, "recordPayment")}</span>
                    </button>
                  )}
                  {order.status !== "Delivered" && (
                    <button
                      type="button"
                      onClick={() => onOpenExtensionForOrder(order)}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FCEBF1] text-xs font-medium text-[#8E1C4A] inline-flex items-center gap-1.5"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{t(lang, "requestExtension")}</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* New Order Modal */}
      {newOrderOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl border border-[#E8DFF3] p-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-xl text-[#221836]">
                {t(lang, "newOrder")}
              </h2>
              <button
                type="button"
                onClick={() => setNewOrderOpen(false)}
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#584B70] hover:bg-[#F4EEFF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOrderSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#221836] mb-1">
                  {t(lang, "selectCustomerFirst")} *
                </label>
                <div className="flex gap-2">
                  <select
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    required
                    className="flex-1 min-h-[48px] px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-base"
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone}) · {c.id}
                      </option>
                    ))}
                  </select>
                  {selectedCustomer && (
                    <button
                      type="button"
                      onClick={() => {
                        setNewOrderOpen(false);
                        onOpenMeasurementsForCustomer(selectedCustomer.id);
                      }}
                      className="min-h-[48px] px-3.5 rounded-xl bg-[#F4EEFF] text-xs font-semibold text-[#5B32B8] whitespace-nowrap shrink-0"
                    >
                      {lang === "ta" ? "அளவுகள்" : "Measurements"}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#221836] mb-1">
                    {t(lang, "orderDate")}
                  </label>
                  <input
                    type="date"
                    value={orderDate}
                    onChange={(e) => setOrderDate(e.target.value)}
                    className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#221836] mb-1">
                    {t(lang, "expectedDeliveryDate")} *
                  </label>
                  <input
                    type="date"
                    value={expectedDeliveryDate}
                    onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                    required
                    className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm font-mono-num"
                  />
                </div>
              </div>

              {/* Multiple Clothing Categories Count */}
              <div className="rounded-2xl bg-[#FCF9F5] border border-[#E8DFF3] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display font-semibold text-sm text-[#221836]">
                    {lang === "ta" ? "ஆடை எண்ணிக்கை" : "Clothing Quantities"}
                  </span>
                  <span className="font-mono-num text-sm font-bold text-[#6D3FD6]">
                    {t(lang, "totalItems")}: {totalItems}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {[
                    { label: lang === "ta" ? "பிளவுஸ்" : "Blouses", val: blouses, set: setBlouses },
                    { label: lang === "ta" ? "சுடிதார்" : "Chudidhars", val: chudidhars, set: setChudidhars },
                    { label: lang === "ta" ? "சேலை" : "Sarees", val: sarees, set: setSarees },
                    { label: lang === "ta" ? "பேண்ட்" : "Pants", val: pants, set: setPants },
                    { label: lang === "ta" ? "பிற" : "Other", val: otherCount, set: setOtherCount },
                  ].map((item) => (
                    <div key={item.label} className="bg-white rounded-xl p-2.5 border border-[#E8DFF3]">
                      <span className="block text-xs text-[#584B70] mb-1">{item.label}</span>
                      <input
                        type="number"
                        min={0}
                        value={item.val}
                        onChange={(e) => item.set(Math.max(0, Number(e.target.value) || 0))}
                        className="w-full min-h-[40px] px-2 rounded-lg bg-[#FCF9F5] border border-[#E8DFF3] font-mono-num font-bold text-base text-[#221836]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Design Preferences & Reference Images */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#221836] mb-1">
                    {t(lang, "designPreferences")}
                  </label>
                  <input
                    type="text"
                    value={designPreferences}
                    onChange={(e) => setDesignPreferences(e.target.value)}
                    placeholder={
                      lang === "ta"
                        ? "எ.கா. படகு கழுத்து, பஃப் கை"
                        : "e.g. Boat neck, puff sleeve, piping"
                    }
                    className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#221836] mb-1">
                    {t(lang, "specialInstructions")}
                  </label>
                  <input
                    type="text"
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder={
                      lang === "ta" ? "எ.கா. 1 இன்ச் உள் தையல்" : "e.g. 1 inch inside margin"
                    }
                    className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm"
                  />
                </div>
              </div>

              {/* Attach from Gallery or Upload Photo */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[#221836] flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-[#6D3FD6]" />
                    <span>
                      {lang === "ta" ? "மாதிரி டிசைன் படம் (விருப்பம்)" : "Reference Design Photo (Optional)"}
                    </span>
                  </span>
                  <label className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#F4EEFF] text-xs font-semibold text-[#5B32B8] inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{lang === "ta" ? "படம் சேர்" : "Upload Photo"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadReferenceImage}
                      className="hidden"
                    />
                  </label>
                </div>
                {designs.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {designs.slice(0, 6).map((d) => {
                      const picked = selectedDesignIds.includes(d.id);
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() =>
                            setSelectedDesignIds((prev) =>
                              picked ? prev.filter((x) => x !== d.id) : [...prev, d.id]
                            )
                          }
                          className={`shrink-0 w-20 rounded-xl p-1 border text-left transition-colors ${
                            picked ? "border-[#6D3FD6] bg-[#F4EEFF]" : "border-[#E8DFF3] bg-white"
                          }`}
                        >
                          <img
                            src={d.imageUrl}
                            alt={d.title}
                            className="w-full h-14 object-cover rounded-lg"
                          />
                          <p className="text-[10px] font-medium truncate mt-1 text-[#221836]">
                            {d.title}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Payment Calculations */}
              <div className="rounded-2xl bg-[#F4EEFF] border border-[#DDD0FA] p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#221836] mb-1">
                    {t(lang, "totalAmount")} (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value)}
                    className="w-full min-h-[46px] px-3 rounded-xl bg-white border border-[#E8DFF3] font-mono-num font-bold text-base"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#221836] mb-1">
                    {t(lang, "advancePayment")} (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={advancePayment}
                    onChange={(e) => setAdvancePayment(e.target.value)}
                    className="w-full min-h-[46px] px-3 rounded-xl bg-white border border-[#E8DFF3] font-mono-num font-bold text-base"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#221836] mb-1">
                    {t(lang, "remainingBalance")}
                  </label>
                  <div className="min-h-[46px] px-3 rounded-xl bg-white/80 border border-[#E8DFF3] flex items-center font-mono-num font-bold text-base text-[#8E1C4A]">
                    ₹{remainingBalance}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#221836] mb-1">
                    {t(lang, "paymentMethod")}
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full min-h-[46px] px-3 rounded-xl bg-white border border-[#E8DFF3] text-sm"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Card">Card</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
              </div>

              {employees.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-[#221836] mb-1">
                    {lang === "ta" ? "பணியாளர் ஒதுக்கீடு (விருப்பம்)" : "Assign Employee (Optional)"}
                  </label>
                  <select
                    value={assignedEmployeeId}
                    onChange={(e) => setAssignedEmployeeId(e.target.value)}
                    className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm"
                  >
                    <option value="">{lang === "ta" ? "பிறகு ஒதுக்கலாம்" : "Assign later"}</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.role})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="submit"
                disabled={totalItems === 0 || !selectedCustomer}
                className="w-full min-h-[54px] rounded-2xl bg-[#6D3FD6] text-white font-semibold text-base hover:bg-[#5B32B8] disabled:opacity-50"
              >
                {t(lang, "createOrder")}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Digital Order Receipt Modal */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-[#E8DFF3] p-6 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-xl text-[#221836]">
                {t(lang, "digitalReceipt")}
              </h3>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#584B70]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#FCF9F5] border border-[#E8DFF3] p-4 space-y-2 text-sm">
              <p className="font-display font-bold text-base text-[#221836]">
                {shopProfile.shopName}
              </p>
              <p className="text-xs text-[#584B70]">
                {shopProfile.address} · {shopProfile.phone}
              </p>
              <div className="border-t border-[#E8DFF3] pt-2 mt-2 space-y-1.5 font-mono-num text-xs">
                <div className="flex justify-between">
                  <span className="text-[#584B70]">{t(lang, "orderId")}</span>
                  <span className="font-bold text-[#221836]">{receiptOrder.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#584B70]">{t(lang, "customerName")}</span>
                  <span className="font-semibold">{receiptOrder.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#584B70]">{t(lang, "expectedDeliveryDate")}</span>
                  <span className="font-semibold">
                    {formatReadableDate(receiptOrder.expectedDeliveryDate)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#584B70]">{t(lang, "totalItems")}</span>
                  <span>{receiptOrder.totalItems}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#E8DFF3]">
                  <span className="text-[#584B70]">{t(lang, "totalAmount")}</span>
                  <span className="font-bold">₹{receiptOrder.totalAmount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#584B70]">{t(lang, "advancePayment")}</span>
                  <span className="text-[#155734] font-semibold">
                    ₹{receiptOrder.advancePayment}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#584B70]">{t(lang, "remainingBalance")}</span>
                  <span className="text-[#8E1C4A] font-bold">
                    ₹{receiptOrder.remainingBalance}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => downloadOrderReceiptPdf(receiptOrder, shopProfile)}
                className="min-h-[48px] px-4 rounded-xl bg-[#EAE0FF] text-[#221836] font-semibold text-sm inline-flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>{lang === "ta" ? "PDF பதிவிறக்கம்" : "Download PDF"}</span>
              </button>
              <a
                href={buildWhatsAppUrl(
                  receiptOrder.customerPhone,
                  buildOrderReceiptMessage(receiptOrder, shopProfile, lang)
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] px-4 rounded-xl bg-[#6D3FD6] text-white font-semibold text-sm inline-flex items-center justify-center gap-2"
              >
                <Share2 className="w-4 h-4" />
                <span>{t(lang, "shareReceipt")}</span>
              </a>
            </div>
            <a
              href={buildSmsUrl(
                receiptOrder.customerPhone,
                buildDeliveryReminderMessage(receiptOrder, shopProfile, lang)
              )}
              className="w-full min-h-[44px] px-4 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-[#221836] font-medium text-sm flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{lang === "ta" ? "SMS மூலம் அனுப்பு" : "Send via SMS"}</span>
            </a>
          </div>
        </div>
      )}

      {/* Record Balance Payment Modal */}
      {paymentModalOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl border border-[#E8DFF3] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-[#221836]">
                {t(lang, "recordPayment")} · {paymentModalOrder.id}
              </h3>
              <button
                type="button"
                onClick={() => setPaymentModalOrder(null)}
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-[#584B70]">
              {paymentModalOrder.customerName} ·{" "}
              {lang === "ta" ? "மீதி தொகை:" : "Remaining Balance:"}{" "}
              <strong className="font-mono-num text-[#8E1C4A]">
                ₹{paymentModalOrder.remainingBalance}
              </strong>
            </p>
            <div>
              <label className="block text-sm font-medium text-[#221836] mb-1">
                {lang === "ta" ? "பெறப்பட்ட தொகை (₹)" : "Amount Received (₹)"}
              </label>
              <input
                type="number"
                min={1}
                max={paymentModalOrder.remainingBalance}
                value={paymentAddAmount}
                onChange={(e) => setPaymentAddAmount(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] font-mono-num font-bold text-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#221836] mb-1">
                {t(lang, "paymentMethod")}
              </label>
              <select
                value={paymentAddMethod}
                onChange={(e) => setPaymentAddMethod(e.target.value as PaymentMethod)}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                const amt = Number(paymentAddAmount) || 0;
                if (amt > 0) {
                  onRecordPayment(paymentModalOrder.id, amt, paymentAddMethod);
                }
                setPaymentModalOrder(null);
              }}
              className="w-full min-h-[52px] rounded-2xl bg-[#6D3FD6] text-white font-semibold text-base"
            >
              {t(lang, "recordPayment")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
