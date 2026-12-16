import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  ChevronRight,
  Edit3,
  MessageCircle,
  Phone,
  Plus,
  QrCode,
  Ruler,
  Search,
  ShoppingBag,
  UserPlus,
  X,
} from "lucide-react";
import {
  ClothingCategory,
  Customer,
  Language,
  Order,
} from "../types";
import { t } from "../i18n";
import { normalizePhone, toDateInput } from "../storage/db";
import {
  CLOTHING_CATEGORIES,
  MEASUREMENT_FIELDS,
  ORDER_STATUS_LABELS,
} from "../constants/measurements";
import { buildWhatsAppUrl, formatReadableDate } from "../utils/communication";
import { CustomerQrDisplay } from "./QrCodeModal";

interface CustomersViewProps {
  customers: Customer[];
  orders: Order[];
  lang: Language;
  selectedCustomerId: string | null;
  onSelectCustomer: (id: string | null) => void;
  onSaveCustomer: (customer: Omit<Customer, "id" | "qrToken" | "registrationDate"> & { id?: string }) => Customer;
  onOpenMeasurementsForCustomer: (customerId: string, category?: ClothingCategory) => void;
  onOpenNewOrderForCustomer: (customerId: string) => void;
  onOpenQrScanner: () => void;
  showAddModalSignal: number;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  customers,
  orders,
  lang,
  selectedCustomerId,
  onSelectCustomer,
  onSaveCustomer,
  onOpenMeasurementsForCustomer,
  onOpenNewOrderForCustomer,
  onOpenQrScanner,
  showAddModalSignal,
}) => {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [duplicateCustomer, setDuplicateCustomer] = useState<Customer | null>(null);
  const [formError, setFormError] = useState("");

  React.useEffect(() => {
    if (showAddModalSignal > 0) {
      openAddModal();
    }
  }, [showAddModalSignal]);

  const openAddModal = () => {
    setEditingCustomer(null);
    setName("");
    setPhone("");
    setEmail("");
    setAddress("");
    setDuplicateCustomer(null);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (c: Customer) => {
    setEditingCustomer(c);
    setName(c.name);
    setPhone(c.phone);
    setEmail(c.email || "");
    setAddress(c.address || "");
    setDuplicateCustomer(null);
    setFormError("");
    setModalOpen(true);
  };

  const handlePhoneChange = (val: string) => {
    setPhone(val);
    const normalized = normalizePhone(val);
    if (normalized.length >= 10) {
      const existing = customers.find(
        (c) => normalizePhone(c.phone) === normalized && c.id !== editingCustomer?.id
      );
      setDuplicateCustomer(existing || null);
    } else {
      setDuplicateCustomer(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError(lang === "ta" ? "வாடிக்கையாளர் பெயரை உள்ளிடவும்." : "Please enter customer name.");
      return;
    }
    const normalized = normalizePhone(phone);
    if (normalized.length < 10) {
      setFormError(
        lang === "ta"
          ? "சரியான 10 இலக்க தொலைபேசி எண்ணை உள்ளிடவும்."
          : "Please enter a valid 10-digit phone number."
      );
      return;
    }
    if (duplicateCustomer) {
      setFormError(t(lang, "duplicateWarning"));
      return;
    }

    const saved = onSaveCustomer({
      id: editingCustomer?.id,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      measurements: editingCustomer?.measurements || {},
    });
    setModalOpen(false);
    onSelectCustomer(saved.id);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const activeCustomer = customers.find((c) => c.id === selectedCustomerId) || null;
  const activeCustomerOrders = useMemo(
    () =>
      activeCustomer
        ? orders.filter((o) => o.customerId === activeCustomer.id)
        : [],
    [activeCustomer, orders]
  );

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#221836]">
            {t(lang, "navCustomers")}
          </h1>
          <p className="text-sm text-[#584B70]">
            {customers.length} {lang === "ta" ? "பதிவு செய்யப்பட்ட வாடிக்கையாளர்கள்" : "registered customer profiles"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenQrScanner}
            className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#FCEBF1] text-[#221836] font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#F9DCE7] whitespace-nowrap shrink-0"
          >
            <QrCode className="w-5 h-5 text-[#9E3563]" />
            <span>{t(lang, "scanCustomerQr")}</span>
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#6D3FD6] text-white font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#5B32B8] whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-5 h-5" />
            <span>{t(lang, "addCustomer")}</span>
          </button>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-5 h-5 text-[#584B70] absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t(lang, "searchCustomerPlaceholder")}
          className="w-full min-h-[52px] pl-12 pr-4 rounded-2xl bg-white border border-[#E8DFF3] text-base text-[#221836] focus:outline-none focus:ring-2 focus:ring-[#6D3FD6]"
        />
      </div>

      {/* Responsive Split: Customer List + Profile Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className={`${activeCustomer ? "hidden lg:block lg:col-span-5" : "lg:col-span-12"} space-y-2.5`}>
          {filtered.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[#E8DFF3] p-8 text-center">
              <p className="text-base font-semibold text-[#221836]">
                {lang === "ta" ? "வாடிக்கையாளர் கிடைக்கவில்லை" : "No matching customers found"}
              </p>
              <button
                type="button"
                onClick={openAddModal}
                className="mt-4 min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#6D3FD6] text-white font-semibold text-sm inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>{t(lang, "addCustomer")}</span>
              </button>
            </div>
          ) : (
            <div className={`grid gap-3 ${activeCustomer ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"}`}>
              {filtered.map((c) => {
                const countOrders = orders.filter((o) => o.customerId === c.id).length;
                const savedCats = Object.keys(c.measurements) as ClothingCategory[];
                const isSelected = c.id === activeCustomer?.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelectCustomer(c.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-colors flex items-center justify-between gap-3 ${
                      isSelected
                        ? "bg-[#F4EEFF] border-[#6D3FD6]"
                        : "bg-white border-[#E8DFF3] hover:bg-[#FCF9F5]"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-display font-bold text-base text-[#221836] truncate">
                        {c.name}
                      </p>
                      <p className="text-sm text-[#584B70] font-mono-num mt-0.5">
                        {c.phone} · {c.id}
                      </p>
                      <p className="text-xs text-[#584B70] mt-1">
                        {countOrders} {lang === "ta" ? "ஆர்டர்கள்" : "orders"} ·{" "}
                        {savedCats.length > 0
                          ? savedCats
                              .map(
                                (cat) =>
                                  CLOTHING_CATEGORIES.find((x) => x.id === cat)?.[
                                    lang === "ta" ? "shortTa" : "shortEn"
                                  ] || cat
                              )
                              .join(", ")
                          : lang === "ta"
                            ? "அளவுகள் இல்லை"
                            : "No measurements yet"}
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-[#584B70] shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Customer Detail Panel */}
        {activeCustomer && (
          <div className="lg:col-span-7 rounded-3xl bg-white border border-[#E8DFF3] p-5 sm:p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E8DFF3]">
              <div>
                <button
                  type="button"
                  onClick={() => onSelectCustomer(null)}
                  className="lg:hidden text-xs font-semibold text-[#6D3FD6] mb-2 inline-block"
                >
                  ← {lang === "ta" ? "பட்டியலுக்கு திரும்பு" : "Back to all customers"}
                </button>
                <h2 className="font-display font-bold text-2xl text-[#221836]">
                  {activeCustomer.name}
                </h2>
                <p className="text-sm text-[#584B70] font-mono-num mt-1">
                  {activeCustomer.id} · {activeCustomer.phone} ·{" "}
                  {t(lang, "registrationDate")}: {formatReadableDate(activeCustomer.registrationDate)}
                </p>
                {(activeCustomer.address || activeCustomer.email) && (
                  <p className="text-sm text-[#584B70] mt-1">
                    {[activeCustomer.address, activeCustomer.email].filter(Boolean).join(" · ")}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <a
                  href={`tel:${activeCustomer.phone}`}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm font-medium text-[#221836] inline-flex items-center gap-1.5"
                >
                  <Phone className="w-4 h-4" />
                  <span>{t(lang, "callCustomer")}</span>
                </a>
                <a
                  href={buildWhatsAppUrl(
                    activeCustomer.phone,
                    lang === "ta"
                      ? `வணக்கம் ${activeCustomer.name}`
                      : `Hello ${activeCustomer.name}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#ECF8F1] text-sm font-medium text-[#155734] inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{t(lang, "sendWhatsapp")}</span>
                </a>
                <button
                  type="button"
                  onClick={() => openEditModal(activeCustomer)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F4EEFF] text-sm font-medium text-[#221836] inline-flex items-center gap-1.5"
                >
                  <Edit3 className="w-4 h-4" />
                  <span>{t(lang, "editCustomer")}</span>
                </button>
              </div>
            </div>

            {/* Quick Action Buttons for Customer */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onOpenNewOrderForCustomer(activeCustomer.id)}
                className="min-h-[52px] px-4 py-3 rounded-2xl bg-[#6D3FD6] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#5B32B8]"
              >
                <ShoppingBag className="w-5 h-5" />
                <span>{t(lang, "newOrder")}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenMeasurementsForCustomer(activeCustomer.id)}
                className="min-h-[52px] px-4 py-3 rounded-2xl bg-[#FCEBF1] text-[#221836] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#F9DCE7]"
              >
                <Ruler className="w-5 h-5 text-[#9E3563]" />
                <span>{t(lang, "addMeasurements")}</span>
              </button>
            </div>

            {/* Saved Measurement Profile (Current Saved Profile for Future Reuse - No History) */}
            <div>
              <h3 className="font-display font-bold text-base text-[#221836] mb-3">
                {t(lang, "savedMeasurements")}
              </h3>
              {Object.keys(activeCustomer.measurements).length === 0 ? (
                <div className="p-4 rounded-2xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm text-[#584B70]">
                  {lang === "ta"
                    ? "இதுவரை அளவுகள் சேமிக்கப்படவில்லை. 'அளவுகள் சேர்க்க' பொத்தானை அழுத்தவும்."
                    : "No saved measurement profile yet. Tap Add Measurements to record via voice, photo scan, or quick keypad."}
                </div>
              ) : (
                <div className="space-y-3">
                  {(Object.keys(activeCustomer.measurements) as ClothingCategory[]).map((cat) => {
                    const prof = activeCustomer.measurements[cat];
                    if (!prof) return null;
                    const catDef = CLOTHING_CATEGORIES.find((c) => c.id === cat);
                    const fieldDefs = MEASUREMENT_FIELDS[cat];

                    return (
                      <div
                        key={cat}
                        className="rounded-2xl bg-[#FCF9F5] border border-[#E8DFF3] p-4"
                      >
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="font-display font-semibold text-sm text-[#221836]">
                            {catDef?.[lang === "ta" ? "labelTa" : "labelEn"] || cat} ·{" "}
                            <span className="font-mono-num uppercase">{prof.unit}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenMeasurementsForCustomer(activeCustomer.id, cat)}
                            className="text-xs font-semibold text-[#6D3FD6] hover:underline whitespace-nowrap shrink-0"
                          >
                            {lang === "ta" ? "திருத்து" : "Edit / Reuse"}
                          </button>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-sm">
                          {fieldDefs.map((fd) => {
                            const val = prof.fields[fd.key];
                            if (!val) return null;
                            return (
                              <div key={fd.key} className="bg-white rounded-xl px-3 py-2 border border-[#E8DFF3]">
                                <span className="block text-xs text-[#584B70]">
                                  {lang === "ta" ? fd.labelTa : fd.labelEn}
                                </span>
                                <span className="font-mono-num font-semibold text-[#221836]">
                                  {val} {!fd.isText ? prof.unit : ""}
                                </span>
                              </div>
                            );
                          })}
                          {prof.customFields.map((cf) => (
                            <div key={cf.id} className="bg-white rounded-xl px-3 py-2 border border-[#E8DFF3]">
                              <span className="block text-xs text-[#584B70]">{cf.label}</span>
                              <span className="font-mono-num font-semibold text-[#221836]">
                                {cf.value} {prof.unit}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Customer QR Code */}
            <CustomerQrDisplay customer={activeCustomer} lang={lang} />

            {/* Previous Orders */}
            <div>
              <h3 className="font-display font-bold text-base text-[#221836] mb-3">
                {t(lang, "previousOrders")} ({activeCustomerOrders.length})
              </h3>
              {activeCustomerOrders.length === 0 ? (
                <p className="text-sm text-[#584B70]">
                  {lang === "ta" ? "முந்தைய ஆர்டர்கள் இல்லை." : "No orders recorded yet for this customer."}
                </p>
              ) : (
                <div className="divide-y divide-[#E8DFF3] border border-[#E8DFF3] rounded-2xl overflow-hidden">
                  {activeCustomerOrders.map((ord) => (
                    <div key={ord.id} className="p-3.5 bg-[#FCF9F5] flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-mono-num font-semibold text-sm text-[#221836]">
                          {ord.id} · {formatReadableDate(ord.expectedDeliveryDate)}
                        </p>
                        <p className="text-xs text-[#584B70]">
                          {ord.totalItems} {lang === "ta" ? "உருப்படிகள்" : "items"} ·{" "}
                          {ORDER_STATUS_LABELS[ord.status][lang]}
                        </p>
                      </div>
                      <div className="text-right font-mono-num">
                        <p className="font-semibold text-sm text-[#221836]">₹{ord.totalAmount}</p>
                        <p className="text-xs text-[#584B70]">
                          {lang === "ta" ? "மீதி:" : "Bal:"} ₹{ord.remainingBalance}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Customer Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-[#E8DFF3] p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-xl text-[#221836]">
                {editingCustomer ? t(lang, "editCustomer") : t(lang, "addCustomer")}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#584B70] hover:bg-[#F4EEFF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#221836] mb-1">
                  {t(lang, "customerName")} *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[#E8DFF3] bg-[#FCF9F5] text-base text-[#221836]"
                  placeholder={lang === "ta" ? "எ.கா. பிரியா சுந்தரம்" : "e.g. Priya Sundaram"}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#221836] mb-1">
                  {t(lang, "phoneNumber")} *
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  required
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[#E8DFF3] bg-[#FCF9F5] text-base text-[#221836] font-mono-num"
                  placeholder="9840551122"
                />
              </div>

              {duplicateCustomer && (
                <div className="p-3.5 rounded-2xl bg-[#FCEBF1] border border-[#F5C6D8] space-y-2">
                  <div className="flex items-start gap-2 text-xs font-medium text-[#8E1C4A]">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{t(lang, "duplicateWarning")}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setModalOpen(false);
                      onSelectCustomer(duplicateCustomer.id);
                    }}
                    className="w-full min-h-[40px] rounded-xl bg-white text-[#221836] font-semibold text-xs border border-[#E8DFF3]"
                  >
                    {t(lang, "openExistingProfile")}: {duplicateCustomer.name} ({duplicateCustomer.id})
                  </button>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-[#221836] mb-1">
                  {t(lang, "emailOptional")}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[#E8DFF3] bg-[#FCF9F5] text-base text-[#221836]"
                  placeholder="optional@email.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#221836] mb-1">
                  {t(lang, "addressOptional")}
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full p-3.5 rounded-xl border border-[#E8DFF3] bg-[#FCF9F5] text-base text-[#221836]"
                />
              </div>

              <p className="text-xs text-[#584B70]">
                {t(lang, "registrationDate")}:{" "}
                <span className="font-mono-num">
                  {editingCustomer ? editingCustomer.registrationDate : toDateInput(new Date())}
                </span>
              </p>

              {formError && (
                <p className="text-sm font-medium text-[#8E1C4A]">{formError}</p>
              )}

              <button
                type="submit"
                className="w-full min-h-[52px] rounded-2xl bg-[#6D3FD6] text-white font-semibold text-base hover:bg-[#5B32B8]"
              >
                {editingCustomer ? t(lang, "editCustomer") : t(lang, "addCustomer")}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
