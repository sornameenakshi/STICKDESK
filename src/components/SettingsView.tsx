import React, { useState } from "react";
import {
  Check,
  CloudUpload,
  Download,
  FileSpreadsheet,
  HelpCircle,
  Languages,
  RefreshCw,
  Upload,
} from "lucide-react";
import {
  AppSettings,
  Language,
  MeasurementUnit,
  ShopProfile,
  StitchMateData,
} from "../types";
import { t } from "../i18n";
import { exportCustomersExcel, exportOrdersExcel } from "../utils/reports";

interface SettingsViewProps {
  data: StitchMateData;
  lang: Language;
  onSaveShopProfile: (profile: ShopProfile) => void;
  onSaveSettings: (settings: AppSettings) => void;
  onRestoreData: (restored: StitchMateData) => void;
  onResetEmptyShop: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  data,
  lang,
  onSaveShopProfile,
  onSaveSettings,
  onRestoreData,
  onResetEmptyShop,
}) => {
  const [shop, setShop] = useState<ShopProfile>(data.shopProfile);
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [syncBusy, setSyncBusy] = useState(false);

  const flashMsg = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(""), 3500);
  };

  const handleSaveShop = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveShopProfile({
      ...shop,
      setupCompleted: true,
    });
    flashMsg(
      lang === "ta" ? "கடை விவரங்கள் சேமிக்கப்பட்டன." : "Shop details updated!"
    );
  };

  const handleDownloadJsonBackup = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `StitchMate_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flashMsg(
      lang === "ta" ? "காப்பு கோப்பு பதிவிறக்கப்பட்டது." : "Backup JSON file downloaded."
    );
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "")) as StitchMateData;
        if (!parsed || !Array.isArray(parsed.customers) || !Array.isArray(parsed.orders)) {
          throw new Error("Invalid backup file.");
        }
        onRestoreData(parsed);
        setShop(parsed.shopProfile);
        flashMsg(
          lang === "ta" ? "தரவு வெற்றிகரமாக மீட்டெடுக்கப்பட்டது!" : "Backup restored successfully!"
        );
      } catch {
        flashMsg(
          lang === "ta"
            ? "செல்லுபடியாகும் StitchMate காப்பு கோப்பைத் தேர்ந்தெடுக்கவும்."
            : "Invalid backup file. Please select a valid StitchMate JSON backup."
        );
      }
    };
    reader.readAsText(file);
  };

  const handleServerSyncBackup = async () => {
    setSyncBusy(true);
    try {
      const resp = await fetch("/api/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || "Sync failed");
      onSaveSettings({
        ...data.settings,
        lastSyncedAt: json.serverSyncedAt,
      });
      flashMsg(
        lang === "ta"
          ? "தரவு பாதுகாப்பாக காப்பு ஒத்திசைக்கப்பட்டது!"
          : "Backup synced securely!"
      );
    } catch {
      flashMsg(
        lang === "ta"
          ? "இணைய இணைப்பு இல்லை. உங்கள் சாதனத்தில் தரவு பாதுகாப்பாக உள்ளது."
          : "Offline right now — all data remains safely saved locally on your device."
      );
    } finally {
      setSyncBusy(false);
    }
  };

  const handleServerRestore = async () => {
    setSyncBusy(true);
    try {
      const resp = await fetch("/api/backup");
      const json = await resp.json();
      if (!json.exists || !json.data) {
        flashMsg(
          lang === "ta"
            ? "சர்வரில் சேமித்த காப்பு எதுவும் இல்லை."
            : "No server backup found yet."
        );
      } else {
        onRestoreData(json.data);
        setShop(json.data.shopProfile);
        flashMsg(
          lang === "ta" ? "சர்வர் காப்பிலிருந்து மீட்டெடுக்கப்பட்டது!" : "Restored from server backup!"
        );
      }
    } catch {
      flashMsg(
        lang === "ta"
          ? "சர்வர் காப்பை அணுக முடியவில்லை."
          : "Unable to reach server backup while offline."
      );
    } finally {
      setSyncBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-[#221836]">
          {t(lang, "navSettings")}
        </h1>
        <p className="text-xs text-[#584B70]">
          {lang === "ta"
            ? "உள்நுழைவு தேவையில்லை · எல்லா தரவுகளும் உங்கள் சாதனத்தில் சேமிக்கப்படும்"
            : "No login required · All data is saved automatically on your device"}
        </p>
      </div>

      {statusMsg && (
        <div className="p-4 rounded-2xl bg-[#ECF8F1] border border-[#BDE5CC] text-sm font-semibold text-[#155734] flex items-center gap-2">
          <Check className="w-5 h-5 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Shop Details */}
        <form
          onSubmit={handleSaveShop}
          className="lg:col-span-6 rounded-3xl bg-white border border-[#E8DFF3] p-5 sm:p-6 space-y-4"
        >
          <h2 className="font-display font-bold text-lg text-[#221836]">
            {lang === "ta" ? "கடை விவரங்களைத் திருத்து" : "Edit Shop Details"}
          </h2>

          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-[#221836] mb-1">
                {t(lang, "shopName")}
              </label>
              <input
                type="text"
                value={shop.shopName}
                onChange={(e) => setShop({ ...shop, shopName: e.target.value })}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#221836] mb-1">
                {t(lang, "ownerName")}
              </label>
              <input
                type="text"
                value={shop.ownerName}
                onChange={(e) => setShop({ ...shop, ownerName: e.target.value })}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#221836] mb-1">
                {t(lang, "shopPhone")}
              </label>
              <input
                type="tel"
                value={shop.phone}
                onChange={(e) => setShop({ ...shop, phone: e.target.value })}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#221836] mb-1">
                {t(lang, "shopAddress")}
              </label>
              <input
                type="text"
                value={shop.address}
                onChange={(e) => setShop({ ...shop, address: e.target.value })}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#221836] mb-1">
                {t(lang, "emailOptional")}
              </label>
              <input
                type="email"
                value={shop.email || ""}
                onChange={(e) => setShop({ ...shop, email: e.target.value })}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[50px] rounded-2xl bg-[#6D3FD6] text-white font-semibold text-sm hover:bg-[#5B32B8]"
          >
            {t(lang, "saveShopDetails")}
          </button>
        </form>

        {/* Language, Notifications & Data Backup */}
        <div className="lg:col-span-6 space-y-5">
          {/* Language & Measurement Unit */}
          <section className="rounded-3xl bg-white border border-[#E8DFF3] p-5 space-y-4">
            <h2 className="font-display font-bold text-lg text-[#221836] flex items-center gap-2">
              <Languages className="w-5 h-5 text-[#6D3FD6]" />
              <span>{t(lang, "languageOption")}</span>
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onSaveSettings({ ...data.settings, language: "en" })}
                className={`min-h-[52px] rounded-2xl border font-semibold text-sm ${
                  data.settings.language === "en"
                    ? "bg-[#6D3FD6] text-white border-[#6D3FD6]"
                    : "bg-[#FCF9F5] text-[#221836] border-[#E8DFF3]"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onSaveSettings({ ...data.settings, language: "ta" })}
                className={`min-h-[52px] rounded-2xl border font-semibold text-sm ${
                  data.settings.language === "ta"
                    ? "bg-[#6D3FD6] text-white border-[#6D3FD6]"
                    : "bg-[#FCF9F5] text-[#221836] border-[#E8DFF3]"
                }`}
              >
                தமிழ் (Tamil)
              </button>
            </div>

            <div className="pt-2 border-t border-[#E8DFF3] flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-[#221836]">
                {lang === "ta" ? "இயல்பு அளவு அலகு" : "Default Measurement Unit"}
              </span>
              <div className="inline-flex p-1 rounded-xl bg-[#F4EEFF]">
                {(["in", "cm"] as MeasurementUnit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => onSaveSettings({ ...data.settings, defaultUnit: u })}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold uppercase ${
                      data.settings.defaultUnit === u
                        ? "bg-[#6D3FD6] text-white"
                        : "text-[#221836]"
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Notification Settings */}
          <section className="rounded-3xl bg-white border border-[#E8DFF3] p-5 space-y-3">
            <h2 className="font-display font-bold text-lg text-[#221836]">
              {lang === "ta" ? "நினைவூட்டல் அமைப்புகள்" : "Notification Settings"}
            </h2>
            {(
              [
                {
                  key: "remindDueToday",
                  en: "Alert for today's deliveries",
                  ta: "இன்றைய டெலிவரி நினைவூட்டல்",
                },
                {
                  key: "remindDueTomorrow",
                  en: "Alert for tomorrow's deliveries",
                  ta: "நாளைய டெலிவரி நினைவூட்டல்",
                },
                {
                  key: "remindOverdue",
                  en: "Highlight overdue orders",
                  ta: "தாமத ஆர்டர்கள் எச்சரிக்கை",
                },
                {
                  key: "remindPendingPayment",
                  en: "Show pending payment reminders",
                  ta: "நிலுவை பணம் நினைவூட்டல்",
                },
              ] as const
            ).map((opt) => (
              <label
                key={opt.key}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#FCF9F5] border border-[#E8DFF3] cursor-pointer"
              >
                <span className="text-sm font-medium text-[#221836]">
                  {lang === "ta" ? opt.ta : opt.en}
                </span>
                <input
                  type="checkbox"
                  checked={data.settings[opt.key]}
                  onChange={(e) =>
                    onSaveSettings({
                      ...data.settings,
                      [opt.key]: e.target.checked,
                    })
                  }
                  className="w-5 h-5 accent-[#6D3FD6]"
                />
              </label>
            ))}
          </section>

          {/* Backup, Restore & Excel Exports */}
          <section className="rounded-3xl bg-white border border-[#E8DFF3] p-5 space-y-3">
            <h2 className="font-display font-bold text-lg text-[#221836]">
              {t(lang, "backupRestore")}
            </h2>
            {data.settings.lastSyncedAt && (
              <p className="text-xs text-[#584B70]">
                {lang === "ta" ? "கடைசி ஒத்திசைவு:" : "Last synced:"}{" "}
                <span className="font-mono-num">
                  {new Date(data.settings.lastSyncedAt).toLocaleString("en-IN")}
                </span>
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleDownloadJsonBackup}
                className="min-h-[48px] px-4 rounded-xl bg-[#F4EEFF] text-[#221836] font-semibold text-xs inline-flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4 text-[#6D3FD6]" />
                <span>{t(lang, "downloadBackup")}</span>
              </button>

              <label className="min-h-[48px] px-4 rounded-xl bg-[#FCEBF1] text-[#221836] font-semibold text-xs inline-flex items-center justify-center gap-2 cursor-pointer">
                <Upload className="w-4 h-4 text-[#9E3563]" />
                <span>{t(lang, "restoreBackup")}</span>
                <input
                  type="file"
                  accept="application/json"
                  onChange={handleRestoreFile}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                disabled={syncBusy}
                onClick={handleServerSyncBackup}
                className="min-h-[48px] px-4 rounded-xl bg-[#6D3FD6] text-white font-semibold text-xs inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <CloudUpload className="w-4 h-4" />
                <span>{t(lang, "syncServer")}</span>
              </button>

              <button
                type="button"
                disabled={syncBusy}
                onClick={handleServerRestore}
                className="min-h-[48px] px-4 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-[#221836] font-semibold text-xs inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <RefreshCw className="w-4 h-4" />
                <span>
                  {lang === "ta" ? "சர்வர் காப்பிலிருந்து மீட்டெடு" : "Restore Cloud Backup"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => exportCustomersExcel(data.customers)}
                className="min-h-[48px] px-4 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-[#221836] font-semibold text-xs inline-flex items-center justify-center gap-2"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#155734]" />
                <span>{t(lang, "exportCustomers")}</span>
              </button>

              <button
                type="button"
                onClick={() => exportOrdersExcel(data.orders)}
                className="min-h-[48px] px-4 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-[#221836] font-semibold text-xs inline-flex items-center justify-center gap-2"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#155734]" />
                <span>{t(lang, "exportOrders")}</span>
              </button>
            </div>

            <div className="pt-2 border-t border-[#E8DFF3]">
              <button
                type="button"
                onClick={onResetEmptyShop}
                className="text-xs font-semibold text-[#8E1C4A] hover:underline"
              >
                {lang === "ta"
                  ? "மாதிரி தரவை நீக்கி புதிதாக தொடங்கு"
                  : "Clear sample records & start with an empty shop"}
              </button>
            </div>
          </section>

          {/* Help & Beginner Guide */}
          <section className="rounded-3xl bg-[#F4EEFF] border border-[#DDD0FA] p-5 space-y-2">
            <h2 className="font-display font-bold text-base text-[#221836] flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-[#6D3FD6]" />
              <span>{t(lang, "helpSupport")}</span>
            </h2>
            <ul className="text-xs text-[#221836] space-y-1.5 list-disc pl-5">
              <li>
                {lang === "ta"
                  ? "அளவுகளை தட்டச்சு செய்யாமல் பேசலாம் அல்லது நோட்டுப் புத்தக புகைப்படத்தை ஸ்கேன் செய்யலாம்."
                  : "Use Voice-to-Text or Photo Scan (OCR) to record measurements without typing."}
              </li>
              <li>
                {lang === "ta"
                  ? "ஒவ்வொரு வாடிக்கையாளருக்கும் தனி QR குறியீடு உள்ளது — அதை ஸ்கேன் செய்து பழைய அளவுகளை உடனே பெறலாம்."
                  : "Scan any Customer QR card to instantly open their profile, saved measurements, and order list."}
              </li>
              <li>
                {lang === "ta"
                  ? "உங்கள் தரவு அனைத்தும் தானாகவே உங்கள் சாதனத்தில் சேமிக்கப்படும்."
                  : "All customer, measurement, and order records are saved automatically on your device, even offline."}
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};
