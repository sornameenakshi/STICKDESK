import React, { useState } from "react";
import { ArrowLeft, Image as ImageIcon, Plus, Trash2, Upload, X } from "lucide-react";
import { Customer, DesignCategory, DesignItem, Language } from "../types";
import { t } from "../i18n";
import { DESIGN_CATEGORIES } from "../constants/measurements";

interface DesignGalleryViewProps {
  designs: DesignItem[];
  customers: Customer[];
  lang: Language;
  onAddDesign: (design: Omit<DesignItem, "id" | "createdAt">) => void;
  onDeleteDesign: (id: string) => void;
  onBack: () => void;
}

export const DesignGalleryView: React.FC<DesignGalleryViewProps> = ({
  designs,
  customers,
  lang,
  onAddDesign,
  onDeleteDesign,
  onBack,
}) => {
  const [filterCat, setFilterCat] = useState<string>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DesignCategory>("Blouse Neck");
  const [notes, setNotes] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result) setImageUrl(String(reader.result));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !imageUrl) return;
    onAddDesign({
      title: title.trim(),
      category,
      imageUrl,
      notes: notes.trim(),
      customerId: customerId || undefined,
    });
    setModalOpen(false);
    setTitle("");
    setNotes("");
    setImageUrl("");
    setCustomerId("");
  };

  const filtered =
    filterCat === "all" ? designs : designs.filter((d) => d.category === filterCat);

  return (
    <div className="space-y-5">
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
              {t(lang, "designGallery")}
            </h1>
            <p className="text-xs text-[#584B70]">
              {lang === "ta"
                ? "பிளவுஸ் கழுத்து, கை, எம்பிராய்டரி மற்றும் மாதிரி டிசைன்கள்"
                : "Blouse necks, sleeves, embroidery, and customer preferred reference designs"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="min-h-[48px] px-5 rounded-2xl bg-[#6D3FD6] text-white font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#5B32B8]"
        >
          <Plus className="w-5 h-5" />
          <span>{lang === "ta" ? "டிசைன் சேர்" : "Upload Design"}</span>
        </button>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setFilterCat("all")}
          className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
            filterCat === "all"
              ? "bg-[#6D3FD6] text-white"
              : "bg-white border border-[#E8DFF3] text-[#584B70]"
          }`}
        >
          {lang === "ta" ? "அனைத்தும்" : "All Designs"}
        </button>
        {DESIGN_CATEGORIES.map((dc) => (
          <button
            key={dc.id}
            type="button"
            onClick={() => setFilterCat(dc.id)}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
              filterCat === dc.id
                ? "bg-[#6D3FD6] text-white"
                : "bg-white border border-[#E8DFF3] text-[#584B70]"
            }`}
          >
            {lang === "ta" ? dc.labelTa : dc.labelEn}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {filtered.map((item) => {
          const cust = customers.find((c) => c.id === item.customerId);
          return (
            <article
              key={item.id}
              className="rounded-3xl bg-white border border-[#E8DFF3] overflow-hidden flex flex-col"
            >
              <div className="aspect-square bg-[#FCF9F5] relative">
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <p className="text-xs text-[#584B70]">
                    {DESIGN_CATEGORIES.find((d) => d.id === item.category)?.[
                      lang === "ta" ? "labelTa" : "labelEn"
                    ] || item.category}
                    {cust ? ` · ${cust.name}` : ""}
                  </p>
                  <h3 className="font-display font-bold text-base text-[#221836] mt-0.5">
                    {item.title}
                  </h3>
                  {item.notes && (
                    <p className="text-xs text-[#584B70] mt-1">{item.notes}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteDesign(item.id)}
                  className="self-end min-h-[36px] px-2.5 rounded-lg text-xs text-[#8E1C4A] hover:bg-[#FCEBF1] inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{lang === "ta" ? "நீக்கு" : "Remove"}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Upload Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-[#E8DFF3] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-xl text-[#221836]">
                {lang === "ta" ? "புதிய டிசைன் சேர்" : "Save Reference Design"}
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
              <label className="block rounded-2xl border-2 border-dashed border-[#DDD0FA] bg-[#FCF9F5] p-5 text-center cursor-pointer">
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt="Preview"
                    className="max-h-44 mx-auto rounded-xl object-contain"
                  />
                ) : (
                  <div className="space-y-2 text-[#584B70]">
                    <ImageIcon className="w-8 h-8 mx-auto text-[#6D3FD6]" />
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#221836]">
                      <Upload className="w-4 h-4" />
                      {lang === "ta" ? "டிசைன் புகைப்படம் தேர்வு செய்" : "Choose or Capture Design Photo"}
                    </span>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUpload}
                  className="hidden"
                />
              </label>

              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={lang === "ta" ? "டிசைன் பெயர்" : "Design title (e.g. Boat Neck Potli)"}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm"
              />

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DesignCategory)}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm"
              >
                {DESIGN_CATEGORIES.map((dc) => (
                  <option key={dc.id} value={dc.id}>
                    {lang === "ta" ? dc.labelTa : dc.labelEn}
                  </option>
                ))}
              </select>

              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm"
              >
                <option value="">
                  {lang === "ta" ? "வாடிக்கையாளர் (விருப்பம்)" : "Link Customer (Optional)"}
                </option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={lang === "ta" ? "குறிப்புகள்" : "Design notes..."}
                className="w-full p-3.5 rounded-xl bg-[#FCF9F5] border border-[#E8DFF3] text-sm"
              />

              <button
                type="submit"
                disabled={!title.trim() || !imageUrl}
                className="w-full min-h-[52px] rounded-2xl bg-[#6D3FD6] text-white font-semibold text-base disabled:opacity-50"
              >
                {lang === "ta" ? "கேலரியில் சேமி" : "Save to Gallery"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
