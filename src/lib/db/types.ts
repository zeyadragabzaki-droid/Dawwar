import type {
  ClaimStatus,
  FraudReportStatus,
  HandoverMode,
  ItemStatus,
  ItemType,
  UserRole,
  UserStatus,
} from "../constants";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: UserRole;
  status: UserStatus;
  location: string;
  collectionPointId?: string | null;
  createdAt: string;
}

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  location: string;
  collectionPointId?: string | null;
  createdAt: string;
}

export interface ItemRecord {
  id: string;
  referenceCode: string;
  type: ItemType;
  ownerId: string; // creator user id
  title: string;
  category: string;
  description: string;
  color: string;
  marks: string; // sensitive detail - hidden until verified
  serialHint?: string; // optional sensitive identifier - hidden until verified
  locationText: string;
  lat: number;
  lng: number;
  dateEvent: string; // YYYY-MM-DD
  timeEvent?: string;
  status: ItemStatus;
  handoverMode: HandoverMode;
  collectionPointId: string | null;
  storageSlot?: string | null;
  createdAt: string;
}

export interface ItemPhotoRecord {
  id: string;
  itemId: string;
  url: string;
  isPrimary: boolean;
  order: number;
}

export interface SecurityQuestionRecord {
  id: string;
  itemId: string;
  question: string;
  answerHash: string;
  order: number;
}

export interface ClaimRecord {
  id: string;
  itemId: string;
  claimantId: string;
  attempts: number;
  lockedUntil: string | null;
  status: ClaimStatus;
  verifiedAt: string | null;
  createdAt: string;
}

export interface CollectionPointRecord {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  openingHours: string;
  partnerId: string;
}

export interface HandoverRecord {
  id: string;
  claimId: string;
  itemId: string;
  qrToken: string;
  pickupCode: string; // 6-digit string
  releasedBy: string | null;
  releasedAt: string | null;
  createdAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface FraudReportRecord {
  id: string;
  itemId: string;
  reporterId: string;
  reason: string;
  status: FraudReportStatus;
  reviewedBy?: string | null;
  createdAt: string;
}

export interface PartnerRecord {
  id: string;
  name: string;
  type: string;
  plan: string;
  processedCount: number;
  status: "active" | "renewal_pending" | "suspended";
  createdAt: string;
}

export interface MessageRecord {
  id: string;
  itemId: string;
  claimId: string;
  senderId: string;
  senderName: string;
  body: string;
  createdAt: string;
}

export interface DatabaseState {
  users: UserRecord[];
  items: ItemRecord[];
  itemPhotos: ItemPhotoRecord[];
  securityQuestions: SecurityQuestionRecord[];
  claims: ClaimRecord[];
  collectionPoints: CollectionPointRecord[];
  handovers: HandoverRecord[];
  notifications: NotificationRecord[];
  fraudReports: FraudReportRecord[];
  partners: PartnerRecord[];
  messages: MessageRecord[];
}
