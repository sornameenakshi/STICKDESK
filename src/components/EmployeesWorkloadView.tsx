import React, { useState } from "react";
import { ArrowLeft, ArrowRight, Briefcase, Plus, UserPlus, X } from "lucide-react";
import { Employee, Language, Order, OrderStatus } from "../types";
import { t } from "../i18n";
import { addDaysISO, toDateInput } from "../storage/db";
import { ORDER_STATUS_FLOW, ORDER_STATUS_LABELS } from "../constants/measurements";
import { formatReadableDate } from "../utils/communication";

interface EmployeesWorkloadViewProps {
  employees: Employee[];
  orders: Order[];
  lang: Language;
  onAddEmployee: (emp: Omit<Employee, "id" | "createdAt" | "active">) => void;
  onAssignEmployee: (orderId: string, employeeId: string) => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onBack: () => void;
}

export const EmployeesWorkloadView: React.FC<EmployeesWorkloadViewProps> = ({
  employees,
  orders,
  lang,
  onAddEmployee,
  onAssignEmployee,
  onUpdateOrderStatus,
  onBack,
}) => {
  const today = toDateInput(new Date());
  const tomorrow = addDaysISO(today, 1);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [phone, setPhone] = useState("");

  const assignedOrders = orders.filter((o) => Boolean(o.assignedEmployeeId));
  const unassignedOrders = orders.filter(
    (o) => !o.assignedEmployeeId && o.status !== "Delivered"
  );
  const completedOrders = orders.filter((o) => o.status === "Delivered");
  const pendingOrders = orders.filter((o) => o.status !== "Delivered");
  const delayedOrders = pendingOrders.filter((o) => o.expectedDeliveryDate < today);
  const todaysDeliveries = pendingOrders.filter((o) => o.expectedDeliveryDate === today);
  const tomorrowsDeliveries = pendingOrders.filter(
    (o) => o.expectedDeliveryDate === tomorrow
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddEmployee({
      name: name.trim(),
      role: role.trim() || "Tailor",
      phone: phone.trim(),
    });
    setModalOpen(false);
    setName("");
    setRole("");
    setPhone("");
  };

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
              {t(lang, "employeesWorkload")}
            </h1>
            <p className="text-xs text-[#584B70]">
              {lang === "ta"
                ? "தையல் பணியாளர்களுக்கு ஆர்டர்களை ஒதுக்கி வேலைப்பளுவை கண்காணிக்கவும்"
                : "Optional team workload tracking — no employee login required"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="min-h-[48px] px-5 rounded-2xl bg-[#6D3FD6] text-white font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#5B32B8]"
        >
          <UserPlus className="w-5 h-5" />
          <span>{lang === "ta" ? "பணியாளர் சேர்க்க" : "Add Employee"}</span>
        </button>
      </div>

      {/* Workload Summary Metrics */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          {
            label: lang === "ta" ? "ஒதுக்கப்பட்ட ஆர்டர்கள்" : "Assigned Orders",
            val: assignedOrders.length,
            cls: "bg-[#F4EEFF]",
          },
          {
            label: t(lang, "deliveredOrders"),
            val: completedOrders.length,
            cls: "bg-[#ECF8F1]",
          },
          {
            label: t(lang, "pendingOrders"),
            val: pendingOrders.length,
            cls: "bg-white",
          },
          {
            label: lang === "ta" ? "தாமத ஆர்டர்கள்" : "Delayed Orders",
            val: delayedOrders.length,
            cls: delayedOrders.length > 0 ? "bg-[#FCEBF1]" : "bg-white",
          },
          {
            label: t(lang, "todaysDeliveries"),
            val: todaysDeliveries.length,
            cls: "bg-white",
          },
          {
            label: t(lang, "tomorrowsDeliveries"),
            val: tomorrowsDeliveries.length,
            cls: "bg-white",
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className={`p-4 rounded-2xl border border-[#E8DFF3] ${kpi.cls}`}
          >
            <p className="text-xs text-[#584B70]">{kpi.label}</p>
            <p className="font-display font-bold text-2xl font-mono-num text-[#221836] mt-1">
              {kpi.val}
            </p>
          </div>
        ))}
      </section>

      {/* Unassigned Active Orders */}
      {unassignedOrders.length > 0 && employees.length > 0 && (
        <section className="rounded-3xl bg-[#F4EEFF] border border-[#DDD0FA] p-5 space-y-3">
          <h2 className="font-display font-bold text-base text-[#221836]">
            {lang === "ta"
              ? `ஒதுக்கப்படாத ஆர்டர்கள் (${unassignedOrders.length})`
              : `Unassigned Active Orders (${unassignedOrders.length})`}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {unassignedOrders.map((ord) => (
              <div
                key={ord.id}
                className="p-3.5 rounded-2xl bg-white border border-[#E8DFF3] flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <p className="font-semibold text-sm text-[#221836]">
                    {ord.customerName} ·{" "}
                    <span className="font-mono-num text-xs text-[#584B70]">{ord.id}</span>
                  </p>
                  <p className="text-xs text-[#584B70]">
                    {ord.totalItems} items · Due {formatReadableDate(ord.expectedDeliveryDate)}
                  </p>
                </div>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) onAssignEmployee(ord.id, e.target.value);
                  }}
                  className="min-h-[40px] px-3 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-xs font-semibold"
                >
                  <option value="">
                    {lang === "ta" ? "பணியாளரைத் தேர்ந்தெடு" : "Assign to..."}
                  </option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Employee Workload Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {employees.map((emp) => {
          const empOrders = orders.filter((o) => o.assignedEmployeeId === emp.id);
          const empPending = empOrders.filter((o) => o.status !== "Delivered");
          const empDone = empOrders.filter((o) => o.status === "Delivered");

          return (
            <div
              key={emp.id}
              className="rounded-3xl bg-white border border-[#E8DFF3] p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E8DFF3]">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#F4EEFF] flex items-center justify-center text-[#6D3FD6]">
                    <Briefcase className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-lg text-[#221836]">
                      {emp.name}
                    </h3>
                    <p className="text-xs text-[#584B70]">
                      {emp.role}
                      {emp.phone ? ` · ${emp.phone}` : ""}
                    </p>
                  </div>
                </div>
                <div className="text-right font-mono-num text-xs">
                  <p className="font-bold text-[#221836]">
                    {empPending.length} {lang === "ta" ? "நிலுவை" : "active"}
                  </p>
                  <p className="text-[#155734]">
                    {empDone.length} {lang === "ta" ? "முடிந்தது" : "done"}
                  </p>
                </div>
              </div>

              {empPending.length === 0 ? (
                <p className="text-sm text-[#584B70]">
                  {lang === "ta"
                    ? "தற்போது ஒதுக்கப்பட்ட ஆர்டர்கள் இல்லை."
                    : "No active assigned orders right now."}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {empPending.map((ord) => {
                    const idx = ORDER_STATUS_FLOW.indexOf(ord.status);
                    const next =
                      idx >= 0 && idx + 1 < ORDER_STATUS_FLOW.length
                        ? ORDER_STATUS_FLOW[idx + 1]
                        : null;
                    return (
                      <div
                        key={ord.id}
                        className="p-3.5 rounded-2xl bg-[#FCF9F5] border border-[#E8DFF3] flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-semibold text-sm text-[#221836]">
                            {ord.customerName} ·{" "}
                            <span className="font-mono-num text-xs text-[#584B70]">
                              {ord.id}
                            </span>
                          </p>
                          <p className="text-xs text-[#584B70]">
                            Due {formatReadableDate(ord.expectedDeliveryDate)} ·{" "}
                            {ORDER_STATUS_LABELS[ord.status][lang]}
                          </p>
                        </div>
                        {next && (
                          <button
                            type="button"
                            onClick={() => onUpdateOrderStatus(ord.id, next)}
                            className="min-h-[38px] px-3 rounded-xl bg-[#EAE0FF] text-xs font-semibold text-[#221836] inline-flex items-center gap-1"
                          >
                            <span>{ORDER_STATUS_LABELS[next][lang]}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Add Employee Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-[#E8DFF3] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-xl text-[#221836]">
                {lang === "ta" ? "புதிய பணியாளர் சேர்க்க" : "Add Tailoring Employee"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={lang === "ta" ? "பணியாளர் பெயர் *" : "Employee Name *"}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm"
              />
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder={
                  lang === "ta"
                    ? "பணி (எ.கா. பிளவுஸ் தையல் / எம்பிராய்டரி)"
                    : "Role (e.g. Blouse Master, Embroidery)"
                }
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm"
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={lang === "ta" ? "தொலைபேசி எண்" : "Phone Number (Optional)"}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm font-mono-num"
              />
              <button
                type="submit"
                className="w-full min-h-[52px] rounded-2xl bg-[#6D3FD6] text-white font-semibold text-base inline-flex items-center justify-center gap-2"
              >
                <Plus className="w-5 h-5" />
                <span>{lang === "ta" ? "பணியாளரை சேமி" : "Save Employee"}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
