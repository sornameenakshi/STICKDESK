import { StitchMateData } from "../types";

const DB_NAME = "stitchmate_db";
const DB_VERSION = 1;
const STORE_NAME = "app_state";
const STATE_KEY = "main";
const LOCAL_MIRROR_KEY = "stitchmate_local_mirror_v1";

export function toDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseDateStr: string, days: number): string {
  const [y, m, d] = baseDateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return toDateInput(dt);
}

export function createStarterData(): StitchMateData {
  const today = toDateInput(new Date());
  const yesterday = addDaysISO(today, -1);
  const twoDaysAgo = addDaysISO(today, -2);
  const tomorrow = addDaysISO(today, 1);
  const inThreeDays = addDaysISO(today, 3);
  const fourDaysAgo = addDaysISO(today, -4);

  return {
    shopProfile: {
      shopName: "Lakshmi Ladies Tailors",
      ownerName: "Meenakshi Sundaram",
      phone: "9840123456",
      address: "24 Temple Street, Mylapore, Chennai",
      email: "",
      setupCompleted: false,
      setupSkipped: false,
    },
    settings: {
      language: "en",
      defaultUnit: "in",
      remindDueToday: true,
      remindDueTomorrow: true,
      remindOverdue: true,
      remindPendingPayment: true,
    },
    customers: [
      {
        id: "CUST-1001",
        qrToken: "SM-QR-8841A",
        name: "Priya Sundaram",
        phone: "9840551122",
        email: "",
        address: "12 Luz Church Road, Chennai",
        registrationDate: fourDaysAgo,
        measurements: {
          blouse: {
            category: "blouse",
            unit: "in",
            fields: {
              shoulder: "14",
              chest: "34",
              waist: "29",
              sleeveLength: "10",
              sleeveRound: "11",
              blouseLength: "14",
              frontNeck: "6.5",
              backNeck: "9",
              armhole: "15",
            },
            customFields: [{ id: "cf-1", label: "Dart Point", value: "9.5" }],
            updatedAt: fourDaysAgo,
          },
        },
      },
      {
        id: "CUST-1002",
        qrToken: "SM-QR-3920B",
        name: "Kavitha Ramesh",
        phone: "9884223344",
        email: "kavitha@example.com",
        address: "8 South Mada Street, Chennai",
        registrationDate: fourDaysAgo,
        measurements: {
          chudidhar: {
            category: "chudidhar",
            unit: "in",
            fields: {
              topLength: "41",
              chest: "38",
              waist: "33",
              hip: "41",
              shoulder: "15",
              sleeveLength: "16",
              sleeveRound: "11",
              neckDesign: "Boat Neck with Piping",
              pantLength: "39",
              ankleRound: "13",
            },
            customFields: [],
            updatedAt: twoDaysAgo,
          },
        },
      },
      {
        id: "CUST-1003",
        qrToken: "SM-QR-7715C",
        name: "Anitha Krishnan",
        phone: "9790112233",
        email: "",
        address: "45 West Masi Street",
        registrationDate: twoDaysAgo,
        measurements: {
          blouse: {
            category: "blouse",
            unit: "in",
            fields: {
              shoulder: "14.5",
              chest: "36",
              waist: "31",
              sleeveLength: "6",
              sleeveRound: "12",
              blouseLength: "14.5",
              frontNeck: "7",
              backNeck: "9.5",
              armhole: "16",
            },
            customFields: [],
            updatedAt: twoDaysAgo,
          },
          saree: {
            category: "saree",
            unit: "in",
            fields: {
              sareeFall: "Yes - Silk Matching",
              pico: "Both ends",
              edging: "Tassels",
              otherAlterations: "",
            },
            customFields: [],
            updatedAt: twoDaysAgo,
          },
        },
      },
      {
        id: "CUST-1004",
        qrToken: "SM-QR-5192D",
        name: "Deepa Venkat",
        phone: "9940667788",
        email: "",
        address: "Adyar, Chennai",
        registrationDate: yesterday,
        measurements: {},
      },
    ],
    orders: [
      {
        id: "ORD-2001",
        customerId: "CUST-1001",
        customerName: "Priya Sundaram",
        customerPhone: "9840551122",
        orderDate: fourDaysAgo,
        expectedDeliveryDate: today,
        categories: ["blouse"],
        itemCounts: { blouses: 2, chudidhars: 0, sarees: 0, pants: 0, other: 0 },
        totalItems: 2,
        designPreferences: "Lavender silk lining blouse with silver zari back neck",
        specialInstructions: "Keep 1 inch extra seam allowance inside",
        referenceImages: [],
        designGalleryIds: ["DES-01"],
        totalAmount: 1800,
        advancePayment: 1000,
        remainingBalance: 800,
        paymentDate: fourDaysAgo,
        paymentMethod: "UPI",
        paymentStatus: "Partially Paid",
        status: "Ready for Delivery",
        assignedEmployeeId: "EMP-01",
        createdAt: fourDaysAgo,
        updatedAt: today,
      },
      {
        id: "ORD-2002",
        customerId: "CUST-1002",
        customerName: "Kavitha Ramesh",
        customerPhone: "9884223344",
        orderDate: twoDaysAgo,
        expectedDeliveryDate: tomorrow,
        categories: ["chudidhar"],
        itemCounts: { blouses: 0, chudidhars: 1, sarees: 0, pants: 0, other: 0 },
        totalItems: 1,
        designPreferences: "Scalloped pintuck kurta yoke, straight pant",
        specialInstructions: "Side zip on left, cotton lining",
        referenceImages: [],
        designGalleryIds: ["DES-04"],
        totalAmount: 1450,
        advancePayment: 500,
        remainingBalance: 950,
        paymentDate: twoDaysAgo,
        paymentMethod: "Cash",
        paymentStatus: "Partially Paid",
        status: "Stitching in Progress",
        assignedEmployeeId: "EMP-02",
        createdAt: twoDaysAgo,
        updatedAt: yesterday,
      },
      {
        id: "ORD-2003",
        customerId: "CUST-1003",
        customerName: "Anitha Krishnan",
        customerPhone: "9790112233",
        orderDate: fourDaysAgo,
        expectedDeliveryDate: yesterday,
        categories: ["blouse", "saree"],
        itemCounts: { blouses: 1, chudidhars: 0, sarees: 2, pants: 0, other: 0 },
        totalItems: 3,
        designPreferences: "Puff sleeve with pearl piping + 2 silk saree falls",
        specialInstructions: "Urgent wedding function",
        referenceImages: [],
        designGalleryIds: ["DES-02"],
        totalAmount: 2400,
        advancePayment: 0,
        remainingBalance: 2400,
        paymentDate: "",
        paymentMethod: "Cash",
        paymentStatus: "Pending Payment",
        status: "Quality Checking",
        assignedEmployeeId: "EMP-01",
        createdAt: fourDaysAgo,
        updatedAt: yesterday,
      },
      {
        id: "ORD-2004",
        customerId: "CUST-1004",
        customerName: "Deepa Venkat",
        customerPhone: "9940667788",
        orderDate: today,
        expectedDeliveryDate: inThreeDays,
        categories: ["blouse"],
        itemCounts: { blouses: 1, chudidhars: 0, sarees: 0, pants: 0, other: 0 },
        totalItems: 1,
        designPreferences: "Aari embroidery vine work on sleeves",
        specialInstructions: "Call before cutting neck depth",
        referenceImages: [],
        designGalleryIds: ["DES-03"],
        totalAmount: 2200,
        advancePayment: 2200,
        remainingBalance: 0,
        paymentDate: today,
        paymentMethod: "UPI",
        paymentStatus: "Fully Paid",
        status: "New Order",
        createdAt: today,
        updatedAt: today,
      },
    ],
    templates: [
      {
        id: "TPL-01",
        name: "Standard 34\" Lining Blouse",
        category: "blouse",
        unit: "in",
        fields: {
          shoulder: "14",
          chest: "34",
          waist: "29",
          sleeveLength: "9.5",
          sleeveRound: "11",
          blouseLength: "14",
          frontNeck: "6.5",
          backNeck: "9",
          armhole: "15",
        },
        customFields: [],
        createdAt: fourDaysAgo,
      },
      {
        id: "TPL-02",
        name: "Standard 38\" Chudidhar Set",
        category: "chudidhar",
        unit: "in",
        fields: {
          topLength: "41",
          chest: "38",
          waist: "33",
          hip: "41",
          shoulder: "15",
          sleeveLength: "16",
          sleeveRound: "11",
          neckDesign: "Round Neck",
          pantLength: "38",
          ankleRound: "13",
        },
        customFields: [],
        createdAt: fourDaysAgo,
      },
    ],
    extensions: [],
    designs: [
      {
        id: "DES-01",
        title: "Lavender Silver Zari Back Neck",
        category: "Blouse Neck",
        imageUrl: "/src/assets/images/design_blouse_neck_1796224006703.jpg",
        notes: "U-neck back opening with potli buttons and silver leaf zari border.",
        createdAt: fourDaysAgo,
      },
      {
        id: "DES-02",
        title: "Blush Pearl Puff Sleeve",
        category: "Sleeve",
        imageUrl: "/src/assets/images/design_sleeve_work_1796224007346.jpg",
        notes: "Pleated blush pink silk puff sleeve with pearl piping and zardosi cuff.",
        createdAt: fourDaysAgo,
      },
      {
        id: "DES-03",
        title: "Purple & Gold Aari Vine",
        category: "Embroidery",
        imageUrl: "/src/assets/images/design_embroidery_motif_1796224009111.jpg",
        notes: "Hand-stitched floral vine embroidery in violet silk thread and zari.",
        createdAt: fourDaysAgo,
      },
      {
        id: "DES-04",
        title: "Lavender Scalloped Pintuck Yoke",
        category: "Stitching Reference",
        imageUrl: "/src/assets/images/design_chudidhar_kurta_1796224008571.jpg",
        notes: "Cream linen kurta with pastel lavender pintuck yoke and scalloped lace.",
        createdAt: fourDaysAgo,
      },
    ],
    employees: [
      {
        id: "EMP-01",
        name: "Selvi Murugan",
        role: "Master Blouse Cutter",
        phone: "9840998877",
        active: true,
        createdAt: fourDaysAgo,
      },
      {
        id: "EMP-02",
        name: "Rani Balasubramanian",
        role: "Chudidhar & Finishing Tailor",
        phone: "9840776655",
        active: true,
        createdAt: fourDaysAgo,
      },
    ],
    notifications: [],
  };
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadStitchMateData(): Promise<StitchMateData> {
  try {
    const db = await openDB();
    const record = await new Promise<StitchMateData | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => resolve(req.result as StitchMateData | undefined);
      req.onerror = () => reject(req.error);
    });
    if (record && Array.isArray(record.customers) && Array.isArray(record.orders)) {
      return record;
    }
  } catch {
    // Fall back to localStorage mirror
  }

  try {
    const raw = localStorage.getItem(LOCAL_MIRROR_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StitchMateData;
      if (parsed && Array.isArray(parsed.customers)) {
        return parsed;
      }
    }
  } catch {
    // Ignore parse error
  }

  const starter = createStarterData();
  await saveStitchMateData(starter);
  return starter;
}

export async function saveStitchMateData(data: StitchMateData): Promise<void> {
  try {
    localStorage.setItem(LOCAL_MIRROR_KEY, JSON.stringify(data));
  } catch {
    // Quota warning ignored; IndexedDB handles larger payloads
  }

  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(data, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // localStorage mirror already saved
  }
}

export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "").slice(-10);
}

export function nextSequenceId(prefix: string, existingIds: string[], startAt: number): string {
  let maxNum = startAt - 1;
  for (const id of existingIds) {
    const match = id.match(/\d+$/);
    if (match) {
      const n = Number(match[0]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `${prefix}-${maxNum + 1}`;
}
