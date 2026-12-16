export type Language = "en" | "ta";

export type MeasurementUnit = "in" | "cm";

export type ClothingCategory = "blouse" | "chudidhar" | "saree" | "other";

export type OrderStatus =
  | "New Order"
  | "Measurements Completed"
  | "Stitching Started"
  | "Stitching in Progress"
  | "Quality Checking"
  | "Ready for Delivery"
  | "Delivered";

export type PaymentStatus = "Fully Paid" | "Partially Paid" | "Pending Payment";

export type PaymentMethod = "Cash" | "UPI" | "Card" | "Bank Transfer";

export type ExtensionStatus = "Pending" | "Accepted" | "Contact Tailor";

export type DesignCategory =
  | "Blouse Neck"
  | "Sleeve"
  | "Embroidery"
  | "Stitching Reference"
  | "Customer Preferred";

export interface ShopProfile {
  shopName: string;
  ownerName: string;
  phone: string;
  address: string;
  email?: string;
  setupCompleted: boolean;
  setupSkipped: boolean;
}

export interface CustomMeasurementField {
  id: string;
  label: string;
  value: string;
}

export interface MeasurementProfile {
  category: ClothingCategory;
  unit: MeasurementUnit;
  fields: Record<string, string>;
  customFields: CustomMeasurementField[];
  updatedAt: string;
}

export interface MeasurementTemplate {
  id: string;
  name: string;
  category: ClothingCategory;
  unit: MeasurementUnit;
  fields: Record<string, string>;
  customFields: CustomMeasurementField[];
  createdAt: string;
}

export interface Customer {
  id: string;
  qrToken: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  registrationDate: string;
  measurements: Partial<Record<ClothingCategory, MeasurementProfile>>;
}

export interface OrderItemBreakdown {
  blouses: number;
  chudidhars: number;
  sarees: number;
  pants: number;
  other: number;
}

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  orderDate: string;
  expectedDeliveryDate: string;
  categories: ClothingCategory[];
  itemCounts: OrderItemBreakdown;
  totalItems: number;
  measurementsSnapshot?: Partial<Record<ClothingCategory, MeasurementProfile>>;
  designPreferences: string;
  specialInstructions: string;
  referenceImages: string[];
  designGalleryIds: string[];
  totalAmount: number;
  advancePayment: number;
  remainingBalance: number;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  assignedEmployeeId?: string;
  reminderSentAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DeliveryExtensionRequest {
  id: string;
  orderId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  currentDeliveryDate: string;
  additionalDays: number;
  revisedDeliveryDate: string;
  reason: string;
  status: ExtensionStatus;
  customerMessage: string;
  createdAt: string;
  respondedAt?: string;
}

export interface DesignItem {
  id: string;
  title: string;
  category: DesignCategory;
  imageUrl: string;
  notes: string;
  customerId?: string;
  createdAt: string;
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  phone: string;
  active: boolean;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  type: "extension_accepted" | "extension_declined" | "reminder" | "system";
  title: string;
  message: string;
  orderId?: string;
  customerId?: string;
  read: boolean;
  createdAt: string;
}

export interface AppSettings {
  language: Language;
  defaultUnit: MeasurementUnit;
  remindDueToday: boolean;
  remindDueTomorrow: boolean;
  remindOverdue: boolean;
  remindPendingPayment: boolean;
  lastSyncedAt?: string;
}

export interface StitchMateData {
  shopProfile: ShopProfile;
  settings: AppSettings;
  customers: Customer[];
  orders: Order[];
  templates: MeasurementTemplate[];
  extensions: DeliveryExtensionRequest[];
  designs: DesignItem[];
  employees: Employee[];
  notifications: AppNotification[];
}

export type MainTab = "home" | "customers" | "orders" | "calendar" | "settings";

export type SubView =
  | "dashboard"
  | "measurements"
  | "reports"
  | "gallery"
  | "employees"
  | "extensions"
  | "reminders";
