import { ClothingCategory, OrderStatus, PaymentStatus, DesignCategory } from "../types";

export interface MeasurementFieldDef {
  key: string;
  labelEn: string;
  labelTa: string;
  placeholder: string;
  isText?: boolean;
}

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  "New Order",
  "Measurements Completed",
  "Stitching Started",
  "Stitching in Progress",
  "Quality Checking",
  "Ready for Delivery",
  "Delivered",
];

export const CLOTHING_CATEGORIES: Array<{
  id: ClothingCategory;
  labelEn: string;
  labelTa: string;
  shortEn: string;
  shortTa: string;
}> = [
  { id: "blouse", labelEn: "Blouse Measurements", labelTa: "பிளவுஸ் அளவுகள்", shortEn: "Blouse", shortTa: "பிளவுஸ்" },
  { id: "chudidhar", labelEn: "Chudidhar Measurements", labelTa: "சுடிதார் அளவுகள்", shortEn: "Chudidhar", shortTa: "சுடிதார்" },
  { id: "saree", labelEn: "Saree Services", labelTa: "சேலை சேவைகள்", shortEn: "Saree", shortTa: "சேலை" },
  { id: "other", labelEn: "Other Stitching", labelTa: "பிற தையல்", shortEn: "Other", shortTa: "பிற" },
];

export const MEASUREMENT_FIELDS: Record<ClothingCategory, MeasurementFieldDef[]> = {
  blouse: [
    { key: "shoulder", labelEn: "Shoulder", labelTa: "தோள்பட்டை", placeholder: "14.5" },
    { key: "chest", labelEn: "Chest", labelTa: "மார்பு", placeholder: "36" },
    { key: "waist", labelEn: "Waist", labelTa: "இடுப்பு", placeholder: "30" },
    { key: "sleeveLength", labelEn: "Sleeve Length", labelTa: "கை நீளம்", placeholder: "10" },
    { key: "sleeveRound", labelEn: "Sleeve Round", labelTa: "கை சுற்றளவு", placeholder: "11.5" },
    { key: "blouseLength", labelEn: "Blouse Length", labelTa: "பிளவுஸ் நீளம்", placeholder: "14.5" },
    { key: "frontNeck", labelEn: "Front Neck", labelTa: "முன் கழுத்து", placeholder: "6.5" },
    { key: "backNeck", labelEn: "Back Neck", labelTa: "பின் கழுத்து", placeholder: "9" },
    { key: "armhole", labelEn: "Armhole", labelTa: "ஆர்ம்ஹோல்", placeholder: "15.5" },
  ],
  chudidhar: [
    { key: "topLength", labelEn: "Top Length", labelTa: "டாப் நீளம்", placeholder: "40" },
    { key: "chest", labelEn: "Chest", labelTa: "மார்பு", placeholder: "36" },
    { key: "waist", labelEn: "Waist", labelTa: "இடுப்பு", placeholder: "31" },
    { key: "hip", labelEn: "Hip", labelTa: "இடுப்பு கீழ்", placeholder: "39" },
    { key: "shoulder", labelEn: "Shoulder", labelTa: "தோள்பட்டை", placeholder: "14.5" },
    { key: "sleeveLength", labelEn: "Sleeve Length", labelTa: "கை நீளம்", placeholder: "16" },
    { key: "sleeveRound", labelEn: "Sleeve Round", labelTa: "கை சுற்றளவு", placeholder: "10.5" },
    { key: "neckDesign", labelEn: "Neck Design", labelTa: "கழுத்து வடிவம்", placeholder: "Boat Neck", isText: true },
    { key: "pantLength", labelEn: "Pant Length", labelTa: "பேண்ட் நீளம்", placeholder: "38" },
    { key: "ankleRound", labelEn: "Ankle Round", labelTa: "கணுக்கால் சுற்றளவு", placeholder: "13" },
  ],
  saree: [
    { key: "sareeFall", labelEn: "Saree Fall", labelTa: "சேலை ஃபால்", placeholder: "Yes - Matching", isText: true },
    { key: "pico", labelEn: "Pico", labelTa: "பீக்கோ", placeholder: "Both ends", isText: true },
    { key: "edging", labelEn: "Edging / Tassels", labelTa: "ஓர தையல் / குஞ்சம்", placeholder: "Kuchulu / Zigzag", isText: true },
    { key: "otherAlterations", labelEn: "Other Alterations", labelTa: "பிற திருத்தங்கள்", placeholder: "Pre-pleat / Petticoat", isText: true },
  ],
  other: [
    { key: "subType", labelEn: "Garment Type", labelTa: "ஆடை வகை", placeholder: "Pants / Skirts / Gowns / Kidswear", isText: true },
    { key: "pants", labelEn: "Pants (Length / Waist)", labelTa: "பேண்ட் அளவு", placeholder: "38 / 30", isText: true },
    { key: "skirts", labelEn: "Skirts (Length / Waist)", labelTa: "பாவாடை அளவு", placeholder: "36 / 28", isText: true },
    { key: "gowns", labelEn: "Gowns (Full Length / Chest)", labelTa: "கவுன் அளவு", placeholder: "52 / 34", isText: true },
    { key: "kidswear", labelEn: "Kidswear Age / Size", labelTa: "குழந்தைகள் ஆடை", placeholder: "6 yrs / 24 in", isText: true },
    { key: "customStitching", labelEn: "Custom Stitching", labelTa: "சிறப்பு தையல்", placeholder: "Lehenga / Kurta", isText: true },
    { key: "alterations", labelEn: "Alterations", labelTa: "திருத்தங்கள்", placeholder: "Tighten sides 1 in", isText: true },
  ],
};

export const DESIGN_CATEGORIES: Array<{
  id: DesignCategory;
  labelEn: string;
  labelTa: string;
}> = [
  { id: "Blouse Neck", labelEn: "Blouse Neck Designs", labelTa: "பிளவுஸ் கழுத்து வடிவங்கள்" },
  { id: "Sleeve", labelEn: "Sleeve Designs", labelTa: "கை வடிவங்கள்" },
  { id: "Embroidery", labelEn: "Embroidery Designs", labelTa: "எம்பிராய்டரி வடிவங்கள்" },
  { id: "Stitching Reference", labelEn: "Stitching Reference", labelTa: "தையல் மாதிரி படங்கள்" },
  { id: "Customer Preferred", labelEn: "Customer Preferred", labelTa: "வாடிக்கையாளர் விருப்பம்" },
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, { en: string; ta: string }> = {
  "New Order": { en: "New Order", ta: "புதிய ஆர்டர்" },
  "Measurements Completed": { en: "Measurements Completed", ta: "அளவுகள் முடிந்தது" },
  "Stitching Started": { en: "Stitching Started", ta: "தையல் தொடங்கியது" },
  "Stitching in Progress": { en: "Stitching in Progress", ta: "தையல் நடைபெறுகிறது" },
  "Quality Checking": { en: "Quality Checking", ta: "தர பரிசோதனை" },
  "Ready for Delivery": { en: "Ready for Delivery", ta: "வழங்கத் தயார்" },
  Delivered: { en: "Delivered", ta: "வழங்கப்பட்டது" },
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, { en: string; ta: string }> = {
  "Fully Paid": { en: "Fully Paid", ta: "முழுவதும் செலுத்தப்பட்டது" },
  "Partially Paid": { en: "Partially Paid", ta: "பகுதி செலுத்தப்பட்டது" },
  "Pending Payment": { en: "Pending Payment", ta: "நிலுவை தொகை" },
};
