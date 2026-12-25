export type Gender = 'female' | 'male';

export type PlanId = 'free' | 'gold' | 'platinum';

export type VerificationStatus = 'unverified' | 'pending' | 'verified';

export interface FamilyDetails {
  fatherOccupation: string;
  motherOccupation: string;
  siblings: string;
  familyType: 'Nuclear' | 'Joint' | 'Extended';
  familyValues: 'Traditional' | 'Moderate' | 'Liberal';
  nativePlace: string;
}

export interface LifestyleDetails {
  diet: 'Vegetarian' | 'Eggetarian' | 'Non-Vegetarian' | 'Jain' | 'Vegan';
  smoking: 'No' | 'Occasionally' | 'Yes';
  drinking: 'No' | 'Socially' | 'Yes';
  languages: string[];
  hobbies: string[];
}

export interface PartnerPreferences {
  ageMin: number;
  ageMax: number;
  heightMinCm: number;
  cities: string[];
  religions: string[];
  educations: string[];
  maritalStatus: string[];
}

export interface Profile {
  id: string;
  name: string;
  age: number;
  gender: Gender;
  heightCm: number;
  heightLabel: string;
  city: string;
  state: string;
  religion: string;
  community: string;
  motherTongue: string;
  maritalStatus: 'Never Married' | 'Divorced' | 'Widowed';
  education: string;
  college: string;
  profession: string;
  company: string;
  income: string;
  about: string;
  photoUri?: string;
  photoKey?: string;
  verified: boolean;
  premiumTier?: PlanId;
  onlineStatus: string;
  matchScore: number;
  managedBy: 'Self' | 'Parents' | 'Sibling';
  family: FamilyDetails;
  lifestyle: LifestyleDetails;
  preferences?: PartnerPreferences;
}

export interface PaymentRecord {
  id: string;
  planId: PlanId;
  amount: number;
  upiId: string;
  method: 'GPay' | 'UPI';
  status: 'initiated' | 'completed';
  createdAt: string;
}

export interface UserAccount {
  id: string;
  authMethod: 'phone' | 'email';
  contact: string;
  name: string;
  plan: PlanId;
  linkedUpiId?: string;
  paymentHistory?: PaymentRecord[];
  verificationStatus: VerificationStatus;
  verifiedDocType?: string;
  verificationSubmittedAt?: string;
  profile: Profile;
  createdAt: string;
}

export type InterestStatus = 'pending' | 'accepted' | 'declined';

export interface Interest {
  id: string;
  fromId: string;
  toId: string;
  status: InterestStatus;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  conversationProfileId: string;
  senderId: string; // 'me' or profile id
  text: string;
  createdAt: string;
  read: boolean;
}

export interface FilterState {
  searchQuery: string;
  ageMin: number;
  ageMax: number;
  city: string;
  religion: string;
  education: string;
  maritalStatus: string;
  verifiedOnly: boolean;
  diet: string;
  genderFilter: 'all' | Gender;
}

export interface PlanInfo {
  id: PlanId;
  name: string;
  tagline: string;
  priceMonthly: string;
  priceDuration: string;
  badgeColor: string;
  features: string[];
  highlighted?: boolean;
}

export interface ReportRecord {
  id: string;
  targetProfileId: string;
  targetName: string;
  reason: string;
  details?: string;
  createdAt: string;
}

export interface PersistedState {
  user: UserAccount | null;
  interests: Interest[];
  shortlistedIds: string[];
  blockedIds: string[];
  reports: ReportRecord[];
  messages: ChatMessage[];
  filters: FilterState;
  lastActiveTab?: string;
}
