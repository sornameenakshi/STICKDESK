import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BookmarkPlus,
  Camera,
  Check,
  Copy,
  Delete,
  FolderOpen,
  History,
  Loader2,
  Mic,
  MicOff,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  ClothingCategory,
  CustomMeasurementField,
  Customer,
  Language,
  MeasurementProfile,
  MeasurementTemplate,
  MeasurementUnit,
} from "../types";
import { t } from "../i18n";
import { CLOTHING_CATEGORIES, MEASUREMENT_FIELDS } from "../constants/measurements";
import { toDateInput } from "../storage/db";

type EntryMethod = "voice" | "reuse" | "ocr" | "quick";

interface SmartMeasurementsViewProps {
  customers: Customer[];
  templates: MeasurementTemplate[];
  defaultUnit: MeasurementUnit;
  lang: Language;
  initialCustomerId: string | null;
  initialCategory?: ClothingCategory;
  onSaveCustomerMeasurements: (customerId: string, profile: MeasurementProfile) => void;
  onSaveTemplate: (template: Omit<MeasurementTemplate, "id" | "createdAt">) => void;
  onBack: () => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

export const SmartMeasurementsView: React.FC<SmartMeasurementsViewProps> = ({
  customers,
  templates,
  defaultUnit,
  lang,
  initialCustomerId,
  initialCategory,
  onSaveCustomerMeasurements,
  onSaveTemplate,
  onBack,
}) => {
  const [customerId, setCustomerId] = useState<string>(
    initialCustomerId || customers[0]?.id || ""
  );
  const [customerSearch, setCustomerSearch] = useState("");
  const [category, setCategory] = useState<ClothingCategory>(initialCategory || "blouse");
  const [unit, setUnit] = useState<MeasurementUnit>(defaultUnit);
  const [method, setMethod] = useState<EntryMethod>("quick");

  const [fields, setFields] = useState<Record<string, string>>({});
  const [customFields, setCustomFields] = useState<CustomMeasurementField[]>([]);
  const [activeFieldKey, setActiveFieldKey] = useState<string | null>(null);

  // Voice state
  const [speechLang, setSpeechLang] = useState<"en-IN" | "ta-IN">(
    lang === "ta" ? "ta-IN" : "en-IN"
  );
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState("");
  const [verificationBanner, setVerificationBanner] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  // Photo OCR state
  const [ocrPreview, setOcrPreview] = useState<string>("");
  const [ocrNotes, setOcrNotes] = useState<string>("");

  // Template / Custom field state
  const [newCustomLabel, setNewCustomLabel] = useState("");
  const [newTemplateName, setNewTemplateName] = useState("");
  const [saveFeedback, setSaveFeedback] = useState("");

  const selectedCustomer = customers.find((c) => c.id === customerId);
  const categoryFields = MEASUREMENT_FIELDS[category];
  const matchingTemplates = templates.filter((tpl) => tpl.category === category);

  useEffect(() => {
    if (!selectedCustomer) return;
    const saved = selectedCustomer.measurements[category];
    if (saved) {
      setFields({ ...saved.fields });
      setCustomFields(saved.customFields ? [...saved.customFields] : []);
      setUnit(saved.unit);
    } else {
      setFields({});
      setCustomFields([]);
    }
  }, [customerId, category, selectedCustomer]);

  const filteredCustomers = customers.filter((c) => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return true;
    return c.name.toLowerCase().includes(q) || c.phone.includes(q);
  });

  const handleLoadSaved = () => {
    if (!selectedCustomer) return;
    const saved = selectedCustomer.measurements[category];
    if (saved) {
      setFields({ ...saved.fields });
      setCustomFields([...saved.customFields]);
      setUnit(saved.unit);
      setSaveFeedback(
        lang === "ta"
          ? "சேமித்த அளவுகள் ஏற்றப்பட்டன."
          : "Loaded saved measurements for editing."
      );
      setTimeout(() => setSaveFeedback(""), 2500);
    } else {
      setSaveFeedback(
        lang === "ta"
          ? "இந்த வகைக்கு பழைய அளவுகள் இல்லை."
          : "No previously saved measurements for this category."
      );
      setTimeout(() => setSaveFeedback(""), 2500);
    }
  };

  const toggleVoiceRecognition = () => {
    setAiError("");
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setAiError(
        lang === "ta"
          ? "இந்த உலாவியில் நேரடி மைக் வசதி இல்லை. கீழே உள்ள பெட்டியில் பேசிய வாக்கியத்தை தட்டச்சு செய்து பிரித்தெடுக்கவும்."
          : "Live browser speech recognition is unavailable here. Type or paste the spoken measurements in the box below and tap Extract."
      );
      return;
    }

    const rec = new SpeechRec();
    rec.lang = speechLang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (event) => {
      let full = "";
      for (let i = 0; i < event.results.length; i++) {
        full += event.results[i][0].transcript + " ";
      }
      setTranscript(full.trim());
    };
    rec.onerror = () => {
      setIsListening(false);
      setAiError(
        lang === "ta"
          ? "மைக்ரோஃபோன் பிழை. உரையைத் திருத்தி பிரித்தெடுக்கலாம்."
          : "Microphone interrupted. You can edit the text below and extract."
      );
    };
    rec.onend = () => {
      setIsListening(false);
    };
    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
  };

  const applyAiExtractedPayload = (payload: {
    customerName?: string;
    category?: string;
    unit?: string;
    measurements?: Array<{ key: string; value: string }>;
    customFields?: Array<{ label: string; value: string }>;
    rawNotes?: string;
  }) => {
    const validCat: ClothingCategory =
      payload.category === "blouse" ||
      payload.category === "chudidhar" ||
      payload.category === "saree" ||
      payload.category === "other"
        ? payload.category
        : category;

    setCategory(validCat);
    if (payload.unit === "cm" || payload.unit === "in") {
      setUnit(payload.unit);
    }

    if (payload.customerName) {
      const matched = customers.find((c) =>
        c.name.toLowerCase().includes(payload.customerName!.toLowerCase())
      );
      if (matched) {
        setCustomerId(matched.id);
      }
    }

    const nextFields: Record<string, string> = {};
    for (const item of payload.measurements || []) {
      if (item.key && item.value) {
        nextFields[item.key] = item.value;
      }
    }
    setFields(nextFields);

    const nextCustom: CustomMeasurementField[] = (payload.customFields || []).map(
      (cf, idx) => ({
        id: `ai-cf-${Date.now()}-${idx}`,
        label: cf.label,
        value: cf.value,
      })
    );
    setCustomFields(nextCustom);

    if (payload.rawNotes) {
      setOcrNotes(payload.rawNotes);
    }
    setVerificationBanner(t(lang, "verifyBeforeSave"));
  };

  const handleExtractFromVoice = async () => {
    if (!transcript.trim()) return;
    setAiBusy(true);
    setAiError("");
    try {
      const resp = await fetch("/api/ai/parse-voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript,
          categoryHint: category,
          language: speechLang === "ta-IN" ? "Tamil" : "English",
        }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        throw new Error(json.error || "Unable to extract measurements.");
      }
      applyAiExtractedPayload(json);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Voice extraction failed.");
    } finally {
      setAiBusy(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAiError("");
    setAiBusy(true);

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || "");
      setOcrPreview(dataUrl);
      try {
        const resp = await fetch("/api/ai/ocr-measurements", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: dataUrl,
            mimeType: file.type || "image/jpeg",
            categoryHint: category,
          }),
        });
        const json = await resp.json();
        if (!resp.ok) {
          throw new Error(json.error || "Photo OCR failed.");
        }
        applyAiExtractedPayload(json);
      } catch (err) {
        setAiError(err instanceof Error ? err.message : "Photo scan failed.");
      } finally {
        setAiBusy(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleKeypadPress = (key: string) => {
    const targetKey = activeFieldKey || categoryFields[0]?.key;
    if (!targetKey) return;
    setActiveFieldKey(targetKey);

    if (key === "BACK") {
      setFields((prev) => ({
        ...prev,
        [targetKey]: (prev[targetKey] || "").slice(0, -1),
      }));
      return;
    }

    if (key === "NEXT") {
      const numericKeys = categoryFields.filter((f) => !f.isText).map((f) => f.key);
      const idx = numericKeys.indexOf(targetKey);
      if (idx >= 0 && idx + 1 < numericKeys.length) {
        setActiveFieldKey(numericKeys[idx + 1]);
      }
      return;
    }

    if (key === ".5" || key === ".25" || key === ".75") {
      const current = fields[targetKey] || "";
      const base = current.split(".")[0] || "0";
      setFields((prev) => ({ ...prev, [targetKey]: `${base}${key}` }));
      return;
    }

    setFields((prev) => ({
      ...prev,
      [targetKey]: `${prev[targetKey] || ""}${key}`,
    }));
  };

  const handleAddCustomField = () => {
    if (!newCustomLabel.trim()) return;
    setCustomFields((prev) => [
      ...prev,
      { id: `cf-${Date.now()}`, label: newCustomLabel.trim(), value: "" },
    ]);
    setNewCustomLabel("");
  };

  const handleSaveProfile = () => {
    if (!customerId) {
      setAiError(lang === "ta" ? "முதலில் வாடிக்கையாளரைத் தேர்ந்தெடுக்கவும்." : "Please select a customer first.");
      return;
    }
    const profile: MeasurementProfile = {
      category,
      unit,
      fields,
      customFields: customFields.filter((cf) => cf.label.trim() && cf.value.trim()),
      updatedAt: toDateInput(new Date()),
    };
    onSaveCustomerMeasurements(customerId, profile);
    setVerificationBanner(null);
    setSaveFeedback(
      lang === "ta"
        ? "அளவுகள் வெற்றிகரமாக சேமிக்கப்பட்டன!"
        : "Measurement profile saved to customer record!"
    );
    setTimeout(() => setSaveFeedback(""), 3000);
  };

  const handleSaveAsTemplate = () => {
    if (!newTemplateName.trim()) return;
    onSaveTemplate({
      name: newTemplateName.trim(),
      category,
      unit,
      fields,
      customFields,
    });
    setNewTemplateName("");
    setSaveFeedback(
      lang === "ta" ? "டெம்ப்ளேட் சேமிக்கப்பட்டது." : "Reusable measurement template saved!"
    );
    setTimeout(() => setSaveFeedback(""), 3000);
  };

  const handleApplyTemplate = (tpl: MeasurementTemplate) => {
    setUnit(tpl.unit);
    setFields({ ...tpl.fields });
    setCustomFields(tpl.customFields ? [...tpl.customFields] : []);
    setSaveFeedback(
      lang === "ta"
        ? `"${tpl.name}" டெம்ப்ளேட் பயன்படுத்தப்பட்டது.`
        : `Applied template "${tpl.name}".`
    );
    setTimeout(() => setSaveFeedback(""), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] rounded-2xl bg-white border border-[#E8DFF3] flex items-center justify-center text-[#221836] hover:bg-[#F4EEFF]"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display font-bold text-2xl text-[#221836]">
              {t(lang, "smartMeasurementEntry")}
            </h1>
            <p className="text-xs text-[#584B70]">
              {lang === "ta"
                ? "குரல், பழைய அளவு, புகைப்பட OCR அல்லது விரைவு பலகை மூலம் அளவுகளை சேமிக்கவும்"
                : "Record measurements by voice, previous profile reuse, photo scan, or quick keypad"}
            </p>
          </div>
        </div>

        {/* Unit Toggle */}
        <div className="inline-flex p-1 rounded-2xl bg-[#F4EEFF] border border-[#DDD0FA]">
          <button
            type="button"
            onClick={() => setUnit("in")}
            className={`min-h-[40px] px-4 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
              unit === "in" ? "bg-[#6D3FD6] text-white" : "text-[#221836]"
            }`}
          >
            {t(lang, "inches")}
          </button>
          <button
            type="button"
            onClick={() => setUnit("cm")}
            className={`min-h-[40px] px-4 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
              unit === "cm" ? "bg-[#6D3FD6] text-white" : "text-[#221836]"
            }`}
          >
            {t(lang, "centimetres")}
          </button>
        </div>
      </div>

      {/* Customer & Category Selector */}
      <section className="rounded-3xl bg-white border border-[#E8DFF3] p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#221836] mb-1.5">
              {t(lang, "selectCustomerFirst")}
            </label>
            <input
              type="text"
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
              placeholder={t(lang, "searchCustomerPlaceholder")}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm mb-2"
            />
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-base font-medium text-[#221836]"
            >
              {filteredCustomers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone}) · {c.id}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#221836] mb-1.5">
              {t(lang, "selectCategory")}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {CLOTHING_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`min-h-[48px] px-3 py-2 rounded-xl text-sm font-semibold border text-left transition-colors ${
                    category === cat.id
                      ? "bg-[#6D3FD6] text-white border-[#6D3FD6]"
                      : "bg-[#FCF9F5] text-[#221836] border-[#E8DFF3] hover:bg-[#F4EEFF]"
                  }`}
                >
                  {lang === "ta" ? cat.shortTa : cat.shortEn}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ONLY 4 Measurement Entry Methods Tabs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {(
          [
            { id: "voice", label: t(lang, "methodVoice"), icon: Mic },
            { id: "reuse", label: t(lang, "methodReuse"), icon: History },
            { id: "ocr", label: t(lang, "methodPhotoOcr"), icon: Camera },
            { id: "quick", label: t(lang, "methodQuickTemplate"), icon: Sparkles },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = method === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMethod(tab.id)}
              className={`min-h-[56px] px-4 py-3 rounded-2xl border font-semibold text-sm flex items-center gap-2.5 transition-colors ${
                active
                  ? "bg-[#F4EEFF] border-[#6D3FD6] text-[#221836]"
                  : "bg-white border-[#E8DFF3] text-[#584B70] hover:bg-[#FCF9F5]"
              }`}
            >
              <Icon className={`w-5 h-5 shrink-0 ${active ? "text-[#6D3FD6]" : ""}`} />
              <span className="text-left leading-tight">{tab.label}</span>
            </button>
          );
        })}
      </section>

      {/* Active Method Workspace */}
      {method === "voice" && (
        <section className="rounded-3xl bg-[#F4EEFF] border border-[#DDD0FA] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-lg text-[#221836]">
                {t(lang, "methodVoice")}
              </h2>
              <p className="text-xs text-[#584B70]">
                {lang === "ta"
                  ? 'உதாரணம்: "பிரியா, பிளவுஸ், தோள்பட்டை 14 இன்ச், மார்பு 34 இன்ச், இடுப்பு 30 இன்ச்"'
                  : 'Example: "Priya, blouse, shoulder 14 inches, chest 34 inches, waist 30 inches, sleeve length 10 inches"'}
              </p>
            </div>

            <div className="inline-flex p-1 rounded-xl bg-white border border-[#E8DFF3]">
              <button
                type="button"
                onClick={() => setSpeechLang("en-IN")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  speechLang === "en-IN" ? "bg-[#6D3FD6] text-white" : "text-[#221836]"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setSpeechLang("ta-IN")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  speechLang === "ta-IN" ? "bg-[#6D3FD6] text-white" : "text-[#221836]"
                }`}
              >
                தமிழ்
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={toggleVoiceRecognition}
              className={`min-h-[52px] px-5 py-3 rounded-2xl font-semibold text-sm inline-flex items-center gap-2 transition-colors ${
                isListening
                  ? "bg-[#8E1C4A] text-white"
                  : "bg-[#6D3FD6] text-white hover:bg-[#5B32B8]"
              }`}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              <span>{isListening ? t(lang, "stopSpeaking") : t(lang, "startSpeaking")}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setTranscript(
                  speechLang === "ta-IN"
                    ? "பிரியா, பிளவுஸ், தோள்பட்டை 14 இன்ச், மார்பு 34 இன்ச், இடுப்பு 30 இன்ச், கை நீளம் 10 இன்ச்"
                    : "Priya, blouse, shoulder 14 inches, chest 34 inches, waist 30 inches, sleeve length 10 inches, blouse length 14.5 inches"
                )
              }
              className="min-h-[52px] px-4 py-3 rounded-2xl bg-white border border-[#E8DFF3] text-sm font-medium text-[#221836]"
            >
              {lang === "ta" ? "மாதிரி வாக்கியம்" : "Fill Sample Phrase"}
            </button>
          </div>

          <textarea
            rows={3}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder={
              lang === "ta"
                ? "நீங்கள் பேசிய அளவுகள் இங்கே தோன்றும்..."
                : "Spoken measurements appear here (you can also edit before extracting)..."
            }
            className="w-full p-4 rounded-2xl bg-white border border-[#E8DFF3] text-base text-[#221836]"
          />

          <button
            type="button"
            disabled={aiBusy || !transcript.trim()}
            onClick={handleExtractFromVoice}
            className="min-h-[52px] px-6 py-3 rounded-2xl bg-[#221836] text-white font-semibold text-sm inline-flex items-center gap-2 disabled:opacity-50"
          >
            {aiBusy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
            <span>{t(lang, "extractMeasurements")}</span>
          </button>
        </section>
      )}

      {method === "reuse" && (
        <section className="rounded-3xl bg-[#FCF9F5] border border-[#E8DFF3] p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-lg text-[#221836]">
              {t(lang, "methodReuse")}
            </h2>
            <p className="text-sm text-[#584B70]">
              {lang === "ta"
                ? `${selectedCustomer?.name || ""} அவர்களின் சேமித்த அளவுகளை ஏற்றி தேவையான மாற்றங்களைச் செய்யலாம்.`
                : `Load saved ${category} measurements for ${selectedCustomer?.name || "selected customer"}, adjust any fields, and save.`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadSaved}
            className="min-h-[52px] px-5 py-3 rounded-2xl bg-[#6D3FD6] text-white font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#5B32B8]"
          >
            <Copy className="w-5 h-5" />
            <span>{t(lang, "loadPrevious")}</span>
          </button>
        </section>
      )}

      {method === "ocr" && (
        <section className="rounded-3xl bg-[#FCEBF1] border border-[#F5C6D8] p-5 space-y-4">
          <div>
            <h2 className="font-display font-bold text-lg text-[#221836]">
              {t(lang, "methodPhotoOcr")}
            </h2>
            <p className="text-sm text-[#584B70]">
              {lang === "ta"
                ? "கையால் எழுதிய நோட்டு அளவுகளின் புகைப்படத்தை எடுத்து தானாக டிஜிட்டல் அளவுகளாக மாற்றவும்."
                : "Photograph or upload handwritten tailoring notebook notes to extract digital measurements automatically."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="min-h-[52px] px-5 py-3 rounded-2xl bg-[#6D3FD6] text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer hover:bg-[#5B32B8]">
              {aiBusy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Camera className="w-5 h-5" />}
              <span>{aiBusy ? (lang === "ta" ? "படிக்கிறது..." : "Scanning Note...") : t(lang, "uploadNotePhoto")}</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>
          </div>

          {ocrPreview && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <img
                src={ocrPreview}
                alt="Handwritten measurement note"
                className="rounded-2xl border border-[#E8DFF3] max-h-56 object-contain bg-white p-2"
              />
              {ocrNotes && (
                <div className="p-4 rounded-2xl bg-white border border-[#E8DFF3]">
                  <p className="text-xs font-semibold text-[#584B70] mb-1">
                    {lang === "ta" ? "படிக்கப்பட்ட குறிப்பு:" : "Extracted Handwritten Text:"}
                  </p>
                  <p className="text-sm text-[#221836] whitespace-pre-wrap">{ocrNotes}</p>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {method === "quick" && (
        <section className="rounded-3xl bg-white border border-[#E8DFF3] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display font-bold text-lg text-[#221836]">
              {t(lang, "methodQuickTemplate")}
            </h2>
            <button
              type="button"
              onClick={handleLoadSaved}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F4EEFF] text-[#221836] text-sm font-semibold inline-flex items-center gap-2"
            >
              <Copy className="w-4 h-4 text-[#6D3FD6]" />
              <span>{t(lang, "loadPrevious")}</span>
            </button>
          </div>

          {/* Saved Reusable Templates */}
          {matchingTemplates.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-[#584B70] mb-2">
                {t(lang, "applyTemplate")}:
              </p>
              <div className="flex flex-wrap gap-2">
                {matchingTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleApplyTemplate(tpl)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] hover:bg-[#F4EEFF] text-sm font-medium text-[#221836] inline-flex items-center gap-2"
                  >
                    <FolderOpen className="w-4 h-4 text-[#6D3FD6]" />
                    <span>{tpl.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Alerts */}
      {aiError && (
        <div className="p-4 rounded-2xl bg-[#FCEBF1] border border-[#F5C6D8] text-sm font-medium text-[#8E1C4A]">
          {aiError}
        </div>
      )}

      {verificationBanner && (
        <div className="p-4 rounded-2xl bg-[#ECF8F1] border border-[#BDE5CC] text-sm font-semibold text-[#155734] flex items-center gap-2">
          <Check className="w-5 h-5 shrink-0" />
          <span>{verificationBanner}</span>
        </div>
      )}

      {saveFeedback && (
        <div className="p-4 rounded-2xl bg-[#F4EEFF] border border-[#DDD0FA] text-sm font-semibold text-[#5B32B8]">
          {saveFeedback}
        </div>
      )}

      {/* Category-Relevant Measurement Fields + Touch Keypad */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 rounded-3xl bg-white border border-[#E8DFF3] p-5 sm:p-6 space-y-5">
          <h3 className="font-display font-bold text-lg text-[#221836]">
            {CLOTHING_CATEGORIES.find((c) => c.id === category)?.[
              lang === "ta" ? "labelTa" : "labelEn"
            ]}{" "}
            ({unit})
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {categoryFields.map((fd) => {
              const isFocused = activeFieldKey === fd.key;
              return (
                <div key={fd.key}>
                  <label className="block text-sm font-medium text-[#221836] mb-1">
                    {lang === "ta" ? fd.labelTa : fd.labelEn}
                    {!fd.isText && (
                      <span className="text-xs text-[#584B70] ml-1">({unit})</span>
                    )}
                  </label>
                  <input
                    type="text"
                    inputMode={fd.isText ? "text" : "decimal"}
                    value={fields[fd.key] || ""}
                    onFocus={() => setActiveFieldKey(fd.key)}
                    onChange={(e) =>
                      setFields((prev) => ({ ...prev, [fd.key]: e.target.value }))
                    }
                    placeholder={fd.placeholder}
                    className={`w-full min-h-[52px] px-4 rounded-xl border text-base font-mono-num text-[#221836] transition-colors ${
                      isFocused
                        ? "bg-[#F4EEFF] border-[#6D3FD6] ring-2 ring-[#6D3FD6]/20"
                        : "bg-[#FCF9F5] border-[#E8DFF3]"
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {/* Custom Measurement Fields */}
          <div className="pt-4 border-t border-[#E8DFF3] space-y-3">
            <h4 className="font-display font-semibold text-sm text-[#221836]">
              {lang === "ta" ? "கூடுதல் அளவுகள்" : "Custom Measurement Fields"}
            </h4>

            {customFields.map((cf) => (
              <div key={cf.id} className="flex items-center gap-2">
                <input
                  type="text"
                  value={cf.label}
                  onChange={(e) =>
                    setCustomFields((prev) =>
                      prev.map((x) => (x.id === cf.id ? { ...x, label: e.target.value } : x))
                    )
                  }
                  className="flex-1 min-h-[48px] px-3.5 rounded-xl border border-[#E8DFF3] bg-[#FCF9F5] text-sm"
                  placeholder="Field name"
                />
                <input
                  type="text"
                  value={cf.value}
                  onChange={(e) =>
                    setCustomFields((prev) =>
                      prev.map((x) => (x.id === cf.id ? { ...x, value: e.target.value } : x))
                    )
                  }
                  className="w-28 min-h-[48px] px-3.5 rounded-xl border border-[#E8DFF3] bg-[#FCF9F5] text-base font-mono-num"
                  placeholder="Value"
                />
                <button
                  type="button"
                  onClick={() =>
                    setCustomFields((prev) => prev.filter((x) => x.id !== cf.id))
                  }
                  className="min-h-[48px] min-w-[48px] rounded-xl bg-[#FCEBF1] text-[#8E1C4A] flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}

            <div className="flex gap-2">
              <input
                type="text"
                value={newCustomLabel}
                onChange={(e) => setNewCustomLabel(e.target.value)}
                placeholder={
                  lang === "ta" ? "எ.கா. டார்ட் புள்ளி / காலர்" : "e.g. Dart Point / Collar"
                }
                className="flex-1 min-h-[48px] px-4 rounded-xl border border-[#E8DFF3] bg-[#FCF9F5] text-sm"
              />
              <button
                type="button"
                onClick={handleAddCustomField}
                className="min-h-[48px] px-4 rounded-xl bg-[#EAE0FF] text-[#221836] font-semibold text-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>{t(lang, "addCustomField")}</span>
              </button>
            </div>
          </div>

          {/* Save Profile & Save Template */}
          <div className="pt-4 border-t border-[#E8DFF3] flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={handleSaveProfile}
              className="flex-1 min-h-[54px] px-6 rounded-2xl bg-[#6D3FD6] text-white font-semibold text-base hover:bg-[#5B32B8] inline-flex items-center justify-center gap-2"
            >
              <Check className="w-5 h-5" />
              <span>{t(lang, "saveMeasurements")}</span>
            </button>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={newTemplateName}
              onChange={(e) => setNewTemplateName(e.target.value)}
              placeholder={
                lang === "ta"
                  ? "டெம்ப்ளேட் பெயர் (எ.கா. அளவு 36 பிளவுஸ்)"
                  : "Template name (e.g. Standard 36 Blouse)"
              }
              className="flex-1 min-h-[48px] px-4 rounded-xl border border-[#E8DFF3] bg-[#FCF9F5] text-sm"
            />
            <button
              type="button"
              onClick={handleSaveAsTemplate}
              className="min-h-[48px] px-4 rounded-xl bg-[#FCEBF1] text-[#221836] font-semibold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <BookmarkPlus className="w-4 h-4 text-[#9E3563]" />
              <span>{t(lang, "saveAsTemplate")}</span>
            </button>
          </div>
        </section>

        {/* Easy Numeric Keypad */}
        <aside className="lg:col-span-4 rounded-3xl bg-[#F4EEFF] border border-[#DDD0FA] p-5 space-y-3 lg:sticky lg:top-20">
          <div>
            <h3 className="font-display font-bold text-base text-[#221836]">
              {lang === "ta" ? "எளிய எண் பலகை" : "Quick Numeric Keypad"}
            </h3>
            <p className="text-xs text-[#584B70]">
              {lang === "ta" ? "தேர்ந்தெடுக்கப்பட்ட அளவு:" : "Active field:"}{" "}
              <span className="font-semibold text-[#6D3FD6]">
                {categoryFields.find((f) => f.key === (activeFieldKey || categoryFields[0]?.key))?.[
                  lang === "ta" ? "labelTa" : "labelEn"
                ] || "-"}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "BACK"].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => handleKeypadPress(k)}
                className="min-h-[52px] rounded-2xl bg-white border border-[#E8DFF3] font-mono-num font-bold text-lg text-[#221836] hover:bg-[#FCF9F5] active:scale-95 transition-transform flex items-center justify-center"
              >
                {k === "BACK" ? <Delete className="w-5 h-5 text-[#8E1C4A]" /> : k}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[".25", ".5", ".75"].map((frac) => (
              <button
                key={frac}
                type="button"
                onClick={() => handleKeypadPress(frac)}
                className="min-h-[44px] rounded-xl bg-[#EAE0FF] text-[#221836] font-mono-num font-semibold text-sm hover:bg-[#DDD0FA]"
              >
                {frac}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => handleKeypadPress("NEXT")}
            className="w-full min-h-[48px] rounded-2xl bg-[#6D3FD6] text-white font-semibold text-sm hover:bg-[#5B32B8]"
          >
            {lang === "ta" ? "அடுத்த அளவிற்கு செல் →" : "Next Field →"}
          </button>
        </aside>
      </div>
    </div>
  );
};
