export type UserRole =
  | 'Sales Executive'
  | 'Showroom Manager'
  | 'Customer Relations'
  | 'Admin';

export interface ShowroomUser {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  phone: string;
  monthlyTarget: number;
  active: boolean;
  avatarInitials: string;
}

export type LeadSource =
  | 'Walk-in'
  | 'Website'
  | 'Phone'
  | 'Referral'
  | 'Social Media'
  | 'Auto Expo';

export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Test Drive Booked'
  | 'Qualified'
  | 'Lost';

export type FuelPreference = 'Petrol' | 'CNG' | 'Diesel' | 'EV';
export type PurchaseTimeline = 'within 30 days' | '1-3 months' | 'later';

export interface Lead {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  normalizedPhone: string;
  email: string;
  source: LeadSource;
  interestedModelId: string;
  budgetRange: string;
  fuelPreference: FuelPreference;
  purchaseTimeline: PurchaseTimeline;
  exchangeVehicle: boolean;
  financeNeeded: boolean;
  ownerId: string;
  status: LeadStatus;
  lostReason?: string;
  createdAt: string;
  updatedAt: string;
  city: string;
  notes?: string;
}

export interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  normalizedPhone: string;
  email: string;
  city: string;
  address: string;
  ownedVehicleIds: string[];
  ownerId: string;
  customerSince: string;
  preferredFuel: FuelPreference;
  kycVerified: boolean;
  notes?: string;
}

export type TestDriveStatus = 'Scheduled' | 'Completed' | 'No Show' | 'Cancelled';

export interface TestDrive {
  id: string;
  leadId?: string;
  customerId?: string;
  prospectName: string;
  phone: string;
  vehicleId: string;
  ownerId: string;
  scheduledAt: string;
  durationMins: number;
  status: TestDriveStatus;
  dlVerified: boolean;
  route: string;
  rating?: number;
  feedbackNotes?: string;
  createdAt: string;
}

export type DealStage =
  | 'Quotation'
  | 'Negotiation'
  | 'Finance'
  | 'Booking'
  | 'Closed Won'
  | 'Closed Lost';

export type DiscountStatus = 'None' | 'Pending Approval' | 'Approved' | 'Rejected';

export interface Deal {
  id: string;
  dealName: string;
  leadId?: string;
  customerId?: string;
  customerName: string;
  vehicleId: string;
  exShowroomPrice: number;
  discountRequested: number;
  discountStatus: DiscountStatus;
  discountApprovedBy?: string;
  exchangeBonus: number;
  finalValue: number;
  financeRequired: boolean;
  financierName?: string;
  ownerId: string;
  stage: DealStage;
  lostReason?: string;
  expectedCloseDate: string;
  createdAt: string;
  updatedAt: string;
}

export type ServiceType =
  | 'Periodic Maintenance'
  | 'Warranty Repair'
  | 'EV Diagnostics'
  | 'Body Shop'
  | 'Accessories Fitment';

export type ServiceStatus = 'Scheduled' | 'In Service' | 'Completed';

export interface ServiceVisit {
  id: string;
  customerId: string;
  customerName: string;
  vehicleId: string;
  registrationNumber: string;
  serviceType: ServiceType;
  visitDate: string;
  advisorName: string;
  cost: number;
  status: ServiceStatus;
  csatRating?: number;
  notes: string;
}

export interface Vehicle {
  id: string;
  name: string;
  variant: string;
  bodyType: 'Hatchback' | 'Sedan' | 'SUV' | 'EV Crossover';
  fuelType: FuelPreference;
  transmission: 'Manual' | 'Automatic' | 'Single-Speed EV';
  exShowroomPrice: number;
  stock: number;
  imageUrl: string;
  mileageOrRange: string;
  engineOrBattery: string;
  waitingWeeks: number;
}

export type RecordEntityType = 'lead' | 'deal' | 'customer' | 'testDrive' | 'vehicle';

export interface ActivityEntry {
  id: string;
  recordType: RecordEntityType;
  recordId: string;
  type: 'Call' | 'Email' | 'Meeting' | 'Status Change' | 'Note' | 'Approval';
  subject: string;
  description: string;
  createdBy: string;
  createdAt: string;
}

export interface FeedbackEntry {
  id: string;
  recordType: RecordEntityType;
  recordId: string;
  rating: number;
  category: 'Test Drive Experience' | 'Sales Consultation' | 'Delivery Experience' | 'Service Quality';
  comment: string;
  submittedBy: string;
  createdAt: string;
}

export type NavSection =
  | 'home'
  | 'leads'
  | 'testDrives'
  | 'deals'
  | 'customers'
  | 'followUps'
  | 'vehicles'
  | 'team'
  | 'predictive'
  | 'reports'
  | 'news'
  | 'demoGuide';

export type ReportTab =
  | 'sources'
  | 'funnel'
  | 'models'
  | 'executives'
  | 'service';

export interface RecentRecordRef {
  recordType: RecordEntityType;
  recordId: string;
  title: string;
  subtitle: string;
  viewedAt: string;
}

export type NewsCategory =
  | 'Market & EV'
  | 'New Launch'
  | 'Policy & Finance'
  | 'Showroom Bulletin';

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  category: NewsCategory;
  sourceName: string;
  sourceUrl?: string;
  publishedAt: string;
  impactTag: string;
  bookmarked?: boolean;
  isUserPublished?: boolean;
}

export interface UpcomingCar {
  id: string;
  modelName: string;
  brand: string;
  bodyType: string;
  powertrain: FuelPreference | 'Hybrid';
  expectedLaunch: string;
  estimatedPriceRange: string;
  highlights: string;
  watchlistCount: number;
  sourceUrl?: string;
}

export type FollowUpChannel = 'Call' | 'WhatsApp' | 'Email' | 'SMS' | 'In-Person';

export type FollowUpType =
  | 'Post-Delivery Check-in'
  | 'Service Reminder'
  | 'Insurance / Warranty Renewal'
  | 'Exchange / Upgrade Pitch'
  | 'Feedback & CSAT'
  | 'Payment / Document Follow-Up'
  | 'General';

export type FollowUpPriority = 'High' | 'Medium' | 'Low';
export type FollowUpStatus = 'Pending' | 'Completed' | 'Skipped';

export interface CustomerFollowUp {
  id: string;
  customerId: string;
  customerName: string;
  phone: string;
  vehicleId?: string;
  ownerId: string;
  type: FollowUpType;
  channel: FollowUpChannel;
  priority: FollowUpPriority;
  status: FollowUpStatus;
  dueDate: string;
  subject: string;
  notes?: string;
  outcomeNotes?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}


