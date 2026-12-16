import React, { useEffect, useState } from "react";
import {
  Calendar as CalendarIcon,
  Home,
  Languages,
  QrCode,
  Scissors,
  Settings,
  ShoppingBag,
  Users,
} from "lucide-react";
import {
  AppSettings,
  ClothingCategory,
  Customer,
  DeliveryExtensionRequest,
  DesignItem,
  Employee,
  MainTab,
  MeasurementProfile,
  MeasurementTemplate,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ShopProfile,
  StitchMateData,
  SubView,
} from "./types";
import { t } from "./i18n";
import {
  createStarterData,
  loadStitchMateData,
  nextSequenceId,
  saveStitchMateData,
  toDateInput,
} from "./storage/db";
import { ORDER_STATUS_FLOW } from "./constants/measurements";
import { HomeDashboard } from "./components/HomeDashboard";
import { CustomersView } from "./components/CustomersView";
import { SmartMeasurementsView } from "./components/SmartMeasurementsView";
import { OrdersView } from "./components/OrdersView";
import { CalendarView } from "./components/CalendarView";
import { ExtensionsAndRemindersView } from "./components/ExtensionsAndRemindersView";
import { DesignGalleryView } from "./components/DesignGalleryView";
import { EmployeesWorkloadView } from "./components/EmployeesWorkloadView";
import { ReportsView } from "./components/ReportsView";
import { SettingsView } from "./components/SettingsView";
import { QrScannerModal } from "./components/QrCodeModal";

export default function App() {
  const [data, setData] = useState<StitchMateData | null>(null);
  const [activeTab, setActiveTab] = useState<MainTab>("home");
  const [subView, setSubView] = useState<SubView>("dashboard");

  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [measurementCustomerId, setMeasurementCustomerId] = useState<string | null>(null);
  const [measurementCategory, setMeasurementCategory] = useState<ClothingCategory | undefined>(
    undefined
  );
  const [ordersFilter, setOrdersFilter] = useState<string>("all");
  const [orderCustomerId, setOrderCustomerId] = useState<string | null>(null);
  const [addCustomerSignal, setAddCustomerSignal] = useState<number>(0);
  const [newOrderSignal, setNewOrderSignal] = useState<number>(0);
  const [qrScannerOpen, setQrScannerOpen] = useState<boolean>(false);
  const [extensionOrder, setExtensionOrder] = useState<Order | null>(null);

  useEffect(() => {
    loadStitchMateData().then((loaded) => {
      setData(loaded);
    });
  }, []);

  const updateStore = (updater: (prev: StitchMateData) => StitchMateData) => {
    setData((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      saveStitchMateData(next);
      return next;
    });
  };

  if (!data) {
    return (
      <div className="min-h-screen bg-[#FCF9F5] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#F4EEFF] flex items-center justify-center mx-auto text-[#6D3FD6]">
            <Scissors className="w-6 h-6" />
          </div>
          <p className="font-display font-bold text-xl text-[#221836]">STITCHMATE</p>
        </div>
      </div>
    );
  }

  const lang = data.settings.language;

  const handleSaveShopProfile = (profile: ShopProfile) => {
    updateStore((prev) => ({ ...prev, shopProfile: profile }));
  };

  const handleSkipSetup = () => {
    updateStore((prev) => ({
      ...prev,
      shopProfile: { ...prev.shopProfile, setupSkipped: true },
    }));
  };

  const handleSaveSettings = (settings: AppSettings) => {
    updateStore((prev) => ({ ...prev, settings }));
  };

  const handleSaveCustomer = (
    payload: Omit<Customer, "id" | "qrToken" | "registrationDate"> & { id?: string }
  ): Customer => {
    if (payload.id) {
      let updatedCustomer: Customer | undefined;
      updateStore((prev) => ({
        ...prev,
        customers: prev.customers.map((c) => {
          if (c.id !== payload.id) return c;
          updatedCustomer = {
            ...c,
            name: payload.name,
            phone: payload.phone,
            email: payload.email,
            address: payload.address,
          };
          return updatedCustomer;
        }),
      }));
      return updatedCustomer!;
    }

    const newId = nextSequenceId(
      "CUST",
      data.customers.map((c) => c.id),
      1001
    );
    const qrToken = `SM-QR-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const created: Customer = {
      id: newId,
      qrToken,
      name: payload.name,
      phone: payload.phone,
      email: payload.email,
      address: payload.address,
      registrationDate: toDateInput(new Date()),
      measurements: payload.measurements || {},
    };
    updateStore((prev) => ({
      ...prev,
      customers: [created, ...prev.customers],
    }));
    return created;
  };

  const handleSaveCustomerMeasurements = (
    customerId: string,
    profile: MeasurementProfile
  ) => {
    updateStore((prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c.id === customerId
          ? {
              ...c,
              measurements: {
                ...c.measurements,
                [profile.category]: profile,
              },
            }
          : c
      ),
    }));
  };

  const handleSaveTemplate = (
    tpl: Omit<MeasurementTemplate, "id" | "createdAt">
  ) => {
    const id = nextSequenceId(
      "TPL",
      data.templates.map((x) => x.id),
      1
    );
    updateStore((prev) => ({
      ...prev,
      templates: [
        { ...tpl, id, createdAt: toDateInput(new Date()) },
        ...prev.templates,
      ],
    }));
  };

  const handleCreateOrder = (
    orderInput: Omit<Order, "id" | "createdAt" | "updatedAt">
  ): Order => {
    const id = nextSequenceId(
      "ORD",
      data.orders.map((o) => o.id),
      2001
    );
    const today = toDateInput(new Date());
    const created: Order = {
      ...orderInput,
      id,
      createdAt: today,
      updatedAt: today,
    };
    updateStore((prev) => ({
      ...prev,
      orders: [created, ...prev.orders],
    }));
    return created;
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    updateStore((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId ? { ...o, status, updatedAt: toDateInput(new Date()) } : o
      ),
    }));
  };

  const handleAdvanceOrderStatus = (orderId: string) => {
    const ord = data.orders.find((o) => o.id === orderId);
    if (!ord) return;
    const idx = ORDER_STATUS_FLOW.indexOf(ord.status);
    if (idx >= 0 && idx + 1 < ORDER_STATUS_FLOW.length) {
      handleUpdateOrderStatus(orderId, ORDER_STATUS_FLOW[idx + 1]);
    }
  };

  const handleRecordPayment = (
    orderId: string,
    amountAdded: number,
    method: PaymentMethod
  ) => {
    updateStore((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        const nextAdvance = Math.min(o.totalAmount, o.advancePayment + amountAdded);
        const nextBalance = Math.max(0, o.totalAmount - nextAdvance);
        const nextStatus: PaymentStatus =
          nextBalance === 0
            ? "Fully Paid"
            : nextAdvance > 0
              ? "Partially Paid"
              : "Pending Payment";
        return {
          ...o,
          advancePayment: nextAdvance,
          remainingBalance: nextBalance,
          paymentMethod: method,
          paymentDate: toDateInput(new Date()),
          paymentStatus: nextStatus,
          updatedAt: toDateInput(new Date()),
        };
      }),
    }));
  };

  const handleAssignEmployee = (orderId: string, employeeId: string) => {
    updateStore((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId ? { ...o, assignedEmployeeId: employeeId || undefined } : o
      ),
    }));
  };

  const handleCreateExtension = (
    reqInput: Omit<DeliveryExtensionRequest, "id" | "createdAt" | "status">
  ): DeliveryExtensionRequest => {
    const id = nextSequenceId(
      "EXT",
      data.extensions.map((e) => e.id),
      101
    );
    const created: DeliveryExtensionRequest = {
      ...reqInput,
      id,
      status: "Pending",
      createdAt: toDateInput(new Date()),
    };
    updateStore((prev) => ({
      ...prev,
      extensions: [created, ...prev.extensions],
    }));
    return created;
  };

  const handleRespondExtension = (extensionId: string, accept: boolean) => {
    const ext = data.extensions.find((e) => e.id === extensionId);
    if (!ext) return;

    updateStore((prev) => ({
      ...prev,
      extensions: prev.extensions.map((e) =>
        e.id === extensionId
          ? {
              ...e,
              status: accept ? "Accepted" : "Contact Tailor",
              respondedAt: new Date().toISOString(),
            }
          : e
      ),
      orders: accept
        ? prev.orders.map((o) =>
            o.id === ext.orderId
              ? {
                  ...o,
                  expectedDeliveryDate: ext.revisedDeliveryDate,
                  updatedAt: toDateInput(new Date()),
                }
              : o
          )
        : prev.orders,
      notifications: [
        {
          id: `NOTIF-${Date.now()}`,
          type: accept ? "extension_accepted" : "extension_declined",
          title: accept
            ? `Delivery Extension Accepted (${ext.orderId})`
            : `Call Needed: ${ext.customerName} (${ext.orderId})`,
          message: accept
            ? `${ext.customerName} approved the revised delivery date ${ext.revisedDeliveryDate}. Order date updated automatically.`
            : `${ext.customerName} requested to speak with the tailor directly at ${prev.shopProfile.phone} / ${ext.customerPhone}.`,
          orderId: ext.orderId,
          customerId: ext.customerId,
          read: false,
          createdAt: new Date().toISOString(),
        },
        ...prev.notifications,
      ],
    }));
  };

  const handleAddDesign = (design: Omit<DesignItem, "id" | "createdAt">) => {
    const id = nextSequenceId(
      "DES",
      data.designs.map((d) => d.id),
      1
    );
    updateStore((prev) => ({
      ...prev,
      designs: [
        { ...design, id, createdAt: toDateInput(new Date()) },
        ...prev.designs,
      ],
    }));
  };

  const handleDeleteDesign = (id: string) => {
    updateStore((prev) => ({
      ...prev,
      designs: prev.designs.filter((d) => d.id !== id),
    }));
  };

  const handleAddEmployee = (emp: Omit<Employee, "id" | "createdAt" | "active">) => {
    const id = nextSequenceId(
      "EMP",
      data.employees.map((e) => e.id),
      1
    );
    updateStore((prev) => ({
      ...prev,
      employees: [
        ...prev.employees,
        { ...emp, id, active: true, createdAt: toDateInput(new Date()) },
      ],
    }));
  };

  const handleResetEmptyShop = () => {
    const emptyBase = createStarterData();
    const blank: StitchMateData = {
      ...emptyBase,
      shopProfile: {
        ...data.shopProfile,
        setupCompleted: false,
        setupSkipped: false,
      },
      customers: [],
      orders: [],
      extensions: [],
      employees: [],
      notifications: [],
    };
    setData(blank);
    saveStitchMateData(blank);
    setSelectedCustomerId(null);
    setActiveTab("home");
    setSubView("dashboard");
  };

  const navigateTab = (tab: MainTab, filter?: string) => {
    setActiveTab(tab);
    setSubView("dashboard");
    if (tab === "orders" && filter) {
      setOrdersFilter(filter);
    }
  };

  const navItems: Array<{ id: MainTab; label: string; icon: typeof Home }> = [
    { id: "home", label: t(lang, "navHome"), icon: Home },
    { id: "customers", label: t(lang, "navCustomers"), icon: Users },
    { id: "orders", label: t(lang, "navOrders"), icon: ShoppingBag },
    { id: "calendar", label: t(lang, "navCalendar"), icon: CalendarIcon },
    { id: "settings", label: t(lang, "navSettings"), icon: Settings },
  ];

  const renderMainContent = () => {
    if (activeTab === "home") {
      if (subView === "measurements") {
        return (
          <SmartMeasurementsView
            customers={data.customers}
            templates={data.templates}
            defaultUnit={data.settings.defaultUnit}
            lang={lang}
            initialCustomerId={measurementCustomerId}
            initialCategory={measurementCategory}
            onSaveCustomerMeasurements={handleSaveCustomerMeasurements}
            onSaveTemplate={handleSaveTemplate}
            onBack={() => setSubView("dashboard")}
          />
        );
      }
      if (subView === "gallery") {
        return (
          <DesignGalleryView
            designs={data.designs}
            customers={data.customers}
            lang={lang}
            onAddDesign={handleAddDesign}
            onDeleteDesign={handleDeleteDesign}
            onBack={() => setSubView("dashboard")}
          />
        );
      }
      if (subView === "employees") {
        return (
          <EmployeesWorkloadView
            employees={data.employees}
            orders={data.orders}
            lang={lang}
            onAddEmployee={handleAddEmployee}
            onAssignEmployee={handleAssignEmployee}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onBack={() => setSubView("dashboard")}
          />
        );
      }
      if (subView === "reports") {
        return (
          <ReportsView
            customers={data.customers}
            orders={data.orders}
            shopProfile={data.shopProfile}
            lang={lang}
            onBack={() => setSubView("dashboard")}
          />
        );
      }
      if (subView === "extensions" || subView === "reminders") {
        return (
          <ExtensionsAndRemindersView
            mode={subView}
            orders={data.orders}
            extensions={data.extensions}
            shopProfile={data.shopProfile}
            lang={lang}
            preselectedOrder={extensionOrder}
            onCreateExtension={handleCreateExtension}
            onRespondExtension={handleRespondExtension}
            onBack={() => {
              setExtensionOrder(null);
              setSubView("dashboard");
            }}
          />
        );
      }

      return (
        <HomeDashboard
          data={data}
          lang={lang}
          onSaveShopProfile={handleSaveShopProfile}
          onSkipSetup={handleSkipSetup}
          onNavigateTab={navigateTab}
          onOpenSubView={(view) => {
            if (view === "measurements") {
              setMeasurementCustomerId(data.customers[0]?.id || null);
              setMeasurementCategory(undefined);
            }
            setSubView(view);
          }}
          onOpenAddCustomer={() => {
            setActiveTab("customers");
            setAddCustomerSignal((n) => n + 1);
          }}
          onOpenNewOrder={() => {
            setActiveTab("orders");
            setOrderCustomerId(data.customers[0]?.id || null);
            setNewOrderSignal((n) => n + 1);
          }}
          onOpenQrScanner={() => setQrScannerOpen(true)}
          onAdvanceOrderStatus={handleAdvanceOrderStatus}
          onOpenExtensionForOrder={(ord) => {
            setExtensionOrder(ord);
            setSubView("extensions");
          }}
          onMarkNotificationRead={(id) =>
            updateStore((prev) => ({
              ...prev,
              notifications: prev.notifications.map((n) =>
                n.id === id ? { ...n, read: true } : n
              ),
            }))
          }
        />
      );
    }

    if (activeTab === "customers") {
      return (
        <CustomersView
          customers={data.customers}
          orders={data.orders}
          lang={lang}
          selectedCustomerId={selectedCustomerId}
          onSelectCustomer={setSelectedCustomerId}
          onSaveCustomer={handleSaveCustomer}
          onOpenMeasurementsForCustomer={(cid, cat) => {
            setMeasurementCustomerId(cid);
            setMeasurementCategory(cat);
            setActiveTab("home");
            setSubView("measurements");
          }}
          onOpenNewOrderForCustomer={(cid) => {
            setOrderCustomerId(cid);
            setActiveTab("orders");
            setNewOrderSignal((n) => n + 1);
          }}
          onOpenQrScanner={() => setQrScannerOpen(true)}
          showAddModalSignal={addCustomerSignal}
        />
      );
    }

    if (activeTab === "orders") {
      return (
        <OrdersView
          orders={data.orders}
          customers={data.customers}
          designs={data.designs}
          employees={data.employees}
          shopProfile={data.shopProfile}
          lang={lang}
          initialFilter={ordersFilter}
          preselectedCustomerId={orderCustomerId}
          showNewOrderSignal={newOrderSignal}
          onCreateOrder={handleCreateOrder}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onRecordPayment={handleRecordPayment}
          onAssignEmployee={handleAssignEmployee}
          onOpenExtensionForOrder={(ord) => {
            setExtensionOrder(ord);
            setActiveTab("home");
            setSubView("extensions");
          }}
          onOpenMeasurementsForCustomer={(cid) => {
            setMeasurementCustomerId(cid);
            setActiveTab("home");
            setSubView("measurements");
          }}
        />
      );
    }

    if (activeTab === "calendar") {
      return (
        <CalendarView
          orders={data.orders}
          shopProfile={data.shopProfile}
          lang={lang}
          onAdvanceOrderStatus={handleAdvanceOrderStatus}
          onOpenExtensionForOrder={(ord) => {
            setExtensionOrder(ord);
            setActiveTab("home");
            setSubView("extensions");
          }}
        />
      );
    }

    return (
      <SettingsView
        data={data}
        lang={lang}
        onSaveShopProfile={handleSaveShopProfile}
        onSaveSettings={handleSaveSettings}
        onRestoreData={(restored) => {
          setData(restored);
          saveStitchMateData(restored);
        }}
        onResetEmptyShop={handleResetEmptyShop}
      />
    );
  };

  return (
    <div className="min-h-screen bg-[#FCF9F5] text-[#221836] flex flex-col md:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-[#E8DFF3] p-5 justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-2xl bg-[#6D3FD6] text-white flex items-center justify-center shrink-0">
              <Scissors className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-display font-extrabold text-lg tracking-tight text-[#221836] truncate">
                STITCHMATE
              </p>
              <p className="text-xs text-[#584B70] truncate">
                {data.shopProfile.shopName || t(lang, "tagline")}
              </p>
            </div>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTab(item.id)}
                  className={`w-full min-h-[48px] px-4 rounded-2xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-[#F4EEFF] text-[#5B32B8]"
                      : "text-[#584B70] hover:bg-[#FCF9F5] hover:text-[#221836]"
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2.5 pt-4 border-t border-[#E8DFF3]">
          <button
            type="button"
            onClick={() => setQrScannerOpen(true)}
            className="w-full min-h-[46px] px-4 rounded-2xl bg-[#FCEBF1] text-[#221836] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#F9DCE7]"
          >
            <QrCode className="w-4 h-4 text-[#9E3563]" />
            <span>{t(lang, "scanCustomerQr")}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              handleSaveSettings({
                ...data.settings,
                language: lang === "en" ? "ta" : "en",
              })
            }
            className="w-full min-h-[44px] px-4 rounded-2xl bg-[#FCF9F5] border border-[#E8DFF3] text-xs font-semibold text-[#221836] flex items-center justify-center gap-2"
          >
            <Languages className="w-4 h-4 text-[#6D3FD6]" />
            <span>{lang === "en" ? "தமிழ் மொழிக்கு மாற்று" : "Switch to English"}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Top Bar (<= 52px so sticky total stays <= 15% viewport) */}
      <header className="md:hidden sticky top-0 z-30 h-13 bg-white/95 backdrop-blur-md border-b border-[#E8DFF3] px-4 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigateTab("home")}
          className="font-display font-extrabold text-base tracking-tight text-[#221836] whitespace-nowrap shrink-0 flex items-center gap-2"
        >
          <Scissors className="w-4 h-4 text-[#6D3FD6]" />
          <span>STITCHMATE</span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              handleSaveSettings({
                ...data.settings,
                language: lang === "en" ? "ta" : "en",
              })
            }
            className="min-h-[38px] px-2.5 rounded-xl bg-[#F4EEFF] text-xs font-semibold text-[#5B32B8] whitespace-nowrap"
          >
            {lang === "en" ? "தமிழ்" : "EN"}
          </button>
          <button
            type="button"
            onClick={() => setQrScannerOpen(true)}
            aria-label={t(lang, "scanCustomerQr")}
            className="min-h-[38px] min-w-[38px] rounded-xl bg-[#FCEBF1] text-[#8E1C4A] flex items-center justify-center"
          >
            <QrCode className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1 md:pl-64 lg:pl-72 pb-24 md:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
          {renderMainContent()}
        </div>
      </main>

      {/* Mobile 5-Tab Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E8DFF3] pb-safe">
        <div className="grid grid-cols-5 items-center h-15">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTab(item.id)}
                className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  isActive ? "text-[#6D3FD6]" : "text-[#584B70]"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-semibold tracking-tight truncate max-w-[64px]">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Customer QR Scanner Modal */}
      <QrScannerModal
        isOpen={qrScannerOpen}
        onClose={() => setQrScannerOpen(false)}
        customers={data.customers}
        lang={lang}
        onCustomerFound={(cust) => {
          setSelectedCustomerId(cust.id);
          setActiveTab("customers");
          setSubView("dashboard");
        }}
      />
    </div>
  );
}
