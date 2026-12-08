
export type AdminRole = "SUPER_ADMIN" | "VERIFIER" | "SUPPORT" | "FINANCE" | "ANALYST";
export type UserType = "CUSTOMER" | "MERCHANT" | "RIDER" | "ADMIN";
export type UserStatus = "ACTIVE" | "SUSPENDED" | "BANNED" | "DELETED";

export interface User {
  id: string;
  type: UserType;
  status: UserStatus;
  adminRole?: AdminRole | null;
  email?: string | null;
  phone?: string | null;
  fullName: string;
  locale: "en" | "fr";
  lockedUntil?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserDetail extends User {
  failedAttempts?: number;
  wallet?: { id: string; balanceFcfa: number } | null;
  _count?: { customerOrders: number; riderOrders: number; restaurants: number };
}

// Every list endpoint answers with these four numbers plus its rows.
export interface PageInfo {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface UserPage extends PageInfo {
  users: User[];
}

export interface AdminListItem {
  id: string;
  email?: string | null;
  fullName: string;
  adminRole?: AdminRole | null;
  status: UserStatus;
  createdAt: string;
  adminMfa?: { enabledAt?: string | null } | null;
}

export interface AdminPage extends PageInfo {
  admins: AdminListItem[];
}

// ---- login ----
export interface SessionResponse {
  user: User;
  accessToken: string;
}

export interface MfaChallenge {
  mfaRequired: boolean;
  mfaSetupRequired: boolean;
  mfaToken: string;
}

export type LoginResponse = SessionResponse | MfaChallenge;

export interface MfaSetupResponse {
  secret: string;
  otpauthUri: string;
  message?: string;
}

export interface MfaEnableResponse extends SessionResponse {
  recoveryCodes: string[];
}

// ---- applications ----
export type ApplicationType = "merchant" | "rider";
export type ReviewStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface Application {
  id: string;
  userId: string;
  status: ReviewStatus;
  decisionNote?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  // merchant applications
  restaurantName?: string;
  category?: string;
  phone?: string;
  address?: string;
  businessPermitUrl?: string | null;
  taxIdUrl?: string | null;
  // rider applications
  vehicleType?: "MOTORCYCLE" | "BICYCLE" | "CAR";
  nationalIdUrl?: string | null;
  licenceUrl?: string | null;
  bikeRegistrationUrl?: string | null;
  user?: { id: string; fullName: string; email?: string | null; phone?: string | null; status?: UserStatus };
}

export interface ApplicationPage extends PageInfo {
  type: ApplicationType;
  applications: Application[];
}

// ---- restaurants and moderation ----
export type RestaurantStatus = "PENDING" | "APPROVED" | "SUSPENDED";
export type ModerationStatus = "VISIBLE" | "FLAGGED" | "HIDDEN";

export interface Restaurant {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  phone: string;
  address: string;
  status: RestaurantStatus;
  isOpen: boolean;
  commissionPercent: number;
  createdAt: string;
}

export interface RestaurantSummary extends Restaurant {
  owner?: { id: string; fullName: string; email?: string | null; phone?: string | null };
  _count?: { menuItems: number; orders: number };
}

export interface RestaurantPage extends PageInfo {
  restaurants: RestaurantSummary[];
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  name: string;
  priceFcfa: number;
  isAvailable: boolean;
  moderationStatus: ModerationStatus;
  moderationNote?: string | null;
}

export interface RestaurantDetail extends Restaurant {
  owner?: { id: string; fullName: string; email?: string | null; phone?: string | null; status?: UserStatus };
  menuItems: MenuItem[];
}

export interface ModerationReport {
  id: string;
  targetType: "MENU_ITEM" | "RESTAURANT";
  targetId: string;
  reason: string;
  status: "OPEN" | "RESOLVED";
  resolutionNote?: string | null;
  createdAt: string;
  target?: {
    id: string;
    name: string;
    priceFcfa?: number;
    moderationStatus?: ModerationStatus;
    status?: RestaurantStatus;
    isOpen?: boolean;
    restaurant?: { id: string; name: string };
  } | null;
}

export interface ModerationPage extends PageInfo {
  reports: ModerationReport[];
}

// ---- orders, payments, wallets ----
export type OrderStatus =
  | "PLACED" | "ACCEPTED" | "PREPARING" | "READY_FOR_PICKUP" | "OUT_FOR_DELIVERY"
  | "COMPLETED" | "DELIVERY_FAILED" | "CANCELLED" | "REJECTED";

export interface Refund {
  id: string;
  paymentId: string;
  orderId: string;
  amountFcfa: number;
  reason: string;
  createdAt: string;
  admin?: { id: string; fullName: string };
}

export interface Payment {
  id: string;
  orderId: string;
  state: "PENDING" | "SUCCEEDED" | "FAILED" | "UNKNOWN" | "REFUNDED";
  amountFcfa: number;
  provider: string;
  providerRef: string;
  createdAt: string;
  updatedAt: string;
  refunds?: Refund[];
}

export interface OrderEvent {
  id: string;
  version: number;
  status: OrderStatus;
  note?: string | null;
  createdAt: string;
  createdBy?: { id: string; fullName: string; type: UserType } | null;
}

export interface OrderTimeline {
  id: string;
  reference: string;
  status: OrderStatus;
  totalFcfa: number;
  paymentMethod: "ONLINE" | "COD";
  placedAt: string;
  completedAt?: string | null;
  cancelledAt?: string | null;
  customer?: { id: string; fullName: string; email?: string | null; phone?: string | null };
  restaurant?: { id: string; name: string; phone: string; address: string };
  rider?: {
    id: string;
    fullName: string;
    phone?: string | null;
    riderProfile?: {
      vehicleType: string;
      verificationStatus: ReviewStatus;
      lastLat?: number | null;
      lastLng?: number | null;
      lastSeenAt?: string | null;
    } | null;
  } | null;
  events: OrderEvent[];
  payment?: Payment | null;
}

export interface LedgerEntry {
  id: string;
  amountFcfa: number;
  reason: string;
  reference: string;
  createdAt: string;
  createdBy?: { id: string; fullName: string };
}

export interface WalletDetail {
  id: string;
  userId: string;
  balanceFcfa: number;
  user: { id: string; fullName: string; email?: string | null; phone?: string | null; type: UserType };
  entries: LedgerEntry[];
}

// ---- reports and admin ----
export interface Analytics {
  range: { from: string; to: string };
  activeOrders: number;
  dailyActiveUsers: number;
  gmvFcfa: number;
  commissionEarnedFcfa: number;
  averageDeliveryMinutes: number;
  ordersByStatus: Record<string, number>;
  daily: { date: string; orders: number; gmvFcfa: number; activeUsers: number }[];
}

export interface UnknownPayment extends Payment {
  order: { reference: string; totalFcfa: number; status: OrderStatus };
}

export interface Reconciliation {
  paymentsByState: Record<string, { count: number; amountFcfa: number }>;
  refunds: { count: number; amountFcfa: number };
  completedOrdersFcfa: number;
  platformCommissionFcfa: number;
  merchantPayableFcfa: number;
  deliveryPayoutsFcfa: number;
  unknownPayments: UnknownPayment[];
}

export interface PlatformSetting {
  key: string;
  value: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  details?: string | null;
  ip?: string | null;
  createdAt: string;
  user?: { id: string; fullName: string; email?: string | null; type: UserType; adminRole?: AdminRole | null } | null;
}

export interface AuditPage extends PageInfo {
  logs: AuditLog[];
}

