import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createDummyCustomers,
  createEmptyWorkspaceData,
  createFullDummyWorkspaceData,
} from '../data/seedData';
import {
  auth,
  mapAuthErrorMessage,
  onAuthStateChanged,
  signInWithGoogleVerified,
  signOutGoogle,
  syncVerifiedSessionToFirestore,
  type User,
} from '../firebase';
import type {
  ActivityEntry,
  Customer,
  CustomerFollowUp,
  Deal,
  DealStage,
  FeedbackEntry,
  Lead,
  LeadStatus,
  NavSection,
  NewsArticle,
  RecentRecordRef,
  RecordEntityType,
  ReportTab,
  ServiceVisit,
  ShowroomUser,
  TestDrive,
  UpcomingCar,
  UserRole,
  Vehicle,
} from '../types/crm';
import { normalizePhone } from '../utils/formatters';

const STORAGE_KEY = 'driveiq_crm_state_v2';

interface PersistedCRMData {
  users: ShowroomUser[];
  vehicles: Vehicle[];
  leads: Lead[];
  customers: Customer[];
  customerFollowUps: CustomerFollowUp[];
  testDrives: TestDrive[];
  deals: Deal[];
  serviceVisits: ServiceVisit[];
  activities: ActivityEntry[];
  feedbacks: FeedbackEntry[];
  recentRecords: RecentRecordRef[];
  newsArticles: NewsArticle[];
  upcomingCars: UpcomingCar[];
  activeRole: UserRole;
  activeUserId: string;
  isEnteredWorkspace: boolean;
  seededDummyCustomers25?: boolean;
  seededFullDummyDataV1?: boolean;
}

export interface ToastNotice {
  id: string;
  message: string;
  tone?: 'info' | 'success' | 'warning';
  undoLabel?: string;
  onUndo?: () => void;
}

export interface DuplicateMatch {
  type: 'lead' | 'customer';
  id: string;
  name: string;
  phone: string;
  ownerName: string;
}

interface CRMContextValue {
  // Google Auth & Role Workspace Entry
  firebaseUser: User | null;
  authReady: boolean;
  authError: string | null;
  authBusy: boolean;
  isVerifiedGoogle: boolean;
  loginWithGoogle: () => Promise<void>;
  logoutGoogle: () => Promise<void>;
  isEnteredWorkspace: boolean;
  currentUser: ShowroomUser;
  activeRole: UserRole;
  enterWorkspaceAsRole: (role: UserRole, userId?: string) => void;
  switchUserPersona: (role: UserRole, userId?: string) => void;
  leaveToLogin: () => void;

  // Navigation
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  activeReportTab: ReportTab;
  setActiveReportTab: (tab: ReportTab) => void;
  openReport: (tab: ReportTab) => void;
  selectedRecord: { type: RecordEntityType; id: string } | null;
  openRecord: (type: RecordEntityType, id: string) => void;
  closeRecord: () => void;

  // Data collections
  users: ShowroomUser[];
  vehicles: Vehicle[];
  leads: Lead[];
  customers: Customer[];
  customerFollowUps: CustomerFollowUp[];
  testDrives: TestDrive[];
  deals: Deal[];
  serviceVisits: ServiceVisit[];
  activities: ActivityEntry[];
  feedbacks: FeedbackEntry[];
  recentRecords: RecentRecordRef[];
  newsArticles: NewsArticle[];
  upcomingCars: UpcomingCar[];

  // Role-filtered views
  visibleLeads: Lead[];
  visibleDeals: Deal[];
  visibleTestDrives: TestDrive[];
  visibleFollowUps: CustomerFollowUp[];

  // Capabilities by Role
  canViewAllRecords: boolean;
  canApproveDiscounts: boolean;
  canManageVehiclesAndUsers: boolean;
  canManageSales: boolean;
  canManageTeam: boolean;

  // Duplicate check
  findDuplicateByPhone: (
    rawPhone: string,
    excludeLeadId?: string,
    excludeCustomerId?: string
  ) => DuplicateMatch | null;

  // Mutations
  addLead: (input: Omit<Lead, 'id' | 'normalizedPhone' | 'createdAt' | 'updatedAt'>) => Lead;
  updateLead: (id: string, patch: Partial<Lead>) => void;
  updateLeadStatus: (id: string, status: LeadStatus, lostReason?: string) => void;
  deleteLead: (id: string) => void;
  bulkChangeLeadOwner: (ids: string[], newOwnerId: string) => void;
  importLeadsBatch: (items: Omit<Lead, 'id' | 'normalizedPhone' | 'createdAt' | 'updatedAt'>[]) => number;

  addCustomer: (input: Omit<Customer, 'id' | 'normalizedPhone'>) => Customer;
  updateCustomer: (id: string, patch: Partial<Customer>) => void;
  deleteCustomer: (id: string) => void;
  bulkChangeCustomerOwner: (ids: string[], newOwnerId: string) => void;

  addTestDrive: (input: Omit<TestDrive, 'id' | 'createdAt'>) => TestDrive;
  updateTestDrive: (id: string, patch: Partial<TestDrive>) => void;
  deleteTestDrive: (id: string) => void;
  bulkChangeTestDriveOwner: (ids: string[], newOwnerId: string) => void;

  addDeal: (input: Omit<Deal, 'id' | 'createdAt' | 'updatedAt'>) => Deal;
  updateDeal: (id: string, patch: Partial<Deal>) => void;
  updateDealStage: (id: string, stage: DealStage, lostReason?: string) => void;
  approveDealDiscount: (id: string, approved: boolean) => void;
  deleteDeal: (id: string) => void;
  bulkChangeDealOwner: (ids: string[], newOwnerId: string) => void;
  convertLeadToDeal: (leadId: string) => Deal | null;

  addServiceVisit: (input: Omit<ServiceVisit, 'id'>) => ServiceVisit;
  updateServiceVisit: (id: string, patch: Partial<ServiceVisit>) => void;
  deleteServiceVisit: (id: string) => void;

  addFollowUp: (
    input: Omit<CustomerFollowUp, 'id' | 'createdAt' | 'updatedAt' | 'status'> & {
      status?: CustomerFollowUp['status'];
    }
  ) => CustomerFollowUp;
  updateFollowUp: (id: string, patch: Partial<CustomerFollowUp>) => void;
  completeFollowUp: (id: string, outcomeNotes?: string) => void;
  snoozeFollowUp: (id: string, days: number) => void;
  deleteFollowUp: (id: string) => void;

  addVehicle: (input: Omit<Vehicle, 'id'>) => Vehicle;
  updateVehicle: (id: string, patch: Partial<Vehicle>) => void;
  adjustVehicleStock: (id: string, delta: number) => void;

  toggleUserActive: (userId: string) => void;
  updateUserTarget: (userId: string, monthlyTarget: number) => void;
  updateUserProfile: (
    userId: string,
    patch: { name: string; email?: string; phone?: string }
  ) => void;
  addSalesExecutive: (input: {
    name: string;
    email?: string;
    phone?: string;
    monthlyTarget?: number;
  }) => ShowroomUser;
  deleteSalesExecutive: (userId: string, reassignToUserId?: string) => void;

  addActivity: (input: Omit<ActivityEntry, 'id' | 'createdAt'>) => void;
  addFeedback: (input: Omit<FeedbackEntry, 'id' | 'createdAt'>) => void;

  // News Portal & Upcoming Cars
  mergeLiveNewsFeed: (articles: NewsArticle[], upcoming: UpcomingCar[]) => void;
  addNewsArticle: (input: Omit<NewsArticle, 'id' | 'publishedAt'>) => void;
  toggleBookmarkNews: (id: string) => void;
  deleteNewsArticle: (id: string) => void;
  addUpcomingCar: (input: Omit<UpcomingCar, 'id' | 'watchlistCount'>) => void;
  incrementUpcomingWatchlist: (id: string) => void;
  deleteUpcomingCar: (id: string) => void;

  // Reset & Toasts
  loadDummyCustomers: () => void;
  resetDemoData: () => void;
  clearWorkspaceData: () => void;
  toast: ToastNotice | null;
  dismissToast: () => void;
  showToast: (notice: Omit<ToastNotice, 'id'>) => void;
  getUserName: (userId: string) => string;
  getVehicleName: (vehicleId: string) => string;
}

const CRMContext = createContext<CRMContextValue | null>(null);

function loadInitialState(): PersistedCRMData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedCRMData>;
      if (
        Array.isArray(parsed.leads) &&
        Array.isArray(parsed.vehicles) &&
        Array.isArray(parsed.users)
      ) {
        const fullSeed = createFullDummyWorkspaceData();
        const existingCustomers = Array.isArray(parsed.customers) ? parsed.customers : [];
        const existingLeads = Array.isArray(parsed.leads) ? parsed.leads : [];
        const existingDeals = Array.isArray(parsed.deals) ? parsed.deals : [];
        const existingTestDrives = Array.isArray(parsed.testDrives) ? parsed.testDrives : [];
        const existingServiceVisits = Array.isArray(parsed.serviceVisits) ? parsed.serviceVisits : [];
        const existingFollowUps = Array.isArray(parsed.customerFollowUps)
          ? parsed.customerFollowUps
          : [];
        const existingNews = Array.isArray(parsed.newsArticles) ? parsed.newsArticles : [];
        const existingUpcoming = Array.isArray(parsed.upcomingCars) ? parsed.upcomingCars : [];

        const shouldAutoSeedFull =
          !parsed.seededFullDummyDataV1 &&
          existingLeads.length === 0 &&
          existingDeals.length === 0 &&
          existingTestDrives.length === 0 &&
          existingServiceVisits.length === 0;

        if (shouldAutoSeedFull) {
          return {
            users: parsed.users.length > 0 ? parsed.users : fullSeed.users,
            vehicles: parsed.vehicles.length > 0 ? parsed.vehicles : fullSeed.vehicles,
            leads: fullSeed.leads,
            customers: existingCustomers.length >= 25 ? existingCustomers : fullSeed.customers,
            customerFollowUps:
              existingFollowUps.length > 0 ? existingFollowUps : fullSeed.customerFollowUps,
            testDrives: fullSeed.testDrives,
            deals: fullSeed.deals,
            serviceVisits: fullSeed.serviceVisits,
            activities:
              Array.isArray(parsed.activities) && parsed.activities.length > 0
                ? parsed.activities
                : fullSeed.activities,
            feedbacks:
              Array.isArray(parsed.feedbacks) && parsed.feedbacks.length > 0
                ? parsed.feedbacks
                : fullSeed.feedbacks,
            recentRecords: Array.isArray(parsed.recentRecords) ? parsed.recentRecords : [],
            newsArticles: existingNews.length > 0 ? existingNews : fullSeed.newsArticles,
            upcomingCars: existingUpcoming.length > 0 ? existingUpcoming : fullSeed.upcomingCars,
            activeRole: parsed.activeRole ?? 'Showroom Manager',
            activeUserId: parsed.activeUserId ?? 'mgr_1',
            isEnteredWorkspace: Boolean(parsed.isEnteredWorkspace),
            seededDummyCustomers25: true,
            seededFullDummyDataV1: true,
          };
        }

        const shouldAutoSeedCustomers =
          !parsed.seededDummyCustomers25 && existingCustomers.length === 0;
        return {
          users: parsed.users.length > 0 ? parsed.users : fullSeed.users,
          vehicles: parsed.vehicles ?? fullSeed.vehicles,
          leads: existingLeads,
          customers: shouldAutoSeedCustomers ? createDummyCustomers() : existingCustomers,
          customerFollowUps: existingFollowUps,
          testDrives: existingTestDrives,
          deals: existingDeals,
          serviceVisits: existingServiceVisits,
          activities: Array.isArray(parsed.activities) ? parsed.activities : [],
          feedbacks: Array.isArray(parsed.feedbacks) ? parsed.feedbacks : [],
          recentRecords: Array.isArray(parsed.recentRecords) ? parsed.recentRecords : [],
          newsArticles: existingNews,
          upcomingCars: existingUpcoming,
          activeRole: parsed.activeRole ?? 'Showroom Manager',
          activeUserId: parsed.activeUserId ?? 'mgr_1',
          isEnteredWorkspace: Boolean(parsed.isEnteredWorkspace),
          seededDummyCustomers25: true,
          seededFullDummyDataV1: true,
        };
      }
    }
  } catch {
    // Ignore localStorage read/parse errors safely
  }

  const fullSeed = createFullDummyWorkspaceData();
  return {
    ...fullSeed,
    recentRecords: [],
    activeRole: 'Showroom Manager',
    activeUserId: 'mgr_1',
    isEnteredWorkspace: false,
    seededDummyCustomers25: true,
    seededFullDummyDataV1: true,
  };
}

export const CRMProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<PersistedCRMData>(() => loadInitialState());

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const lastSyncedSessionRef = useRef<string>('');

  const [activeNav, setActiveNav] = useState<NavSection>('home');
  const [activeReportTab, setActiveReportTab] = useState<ReportTab>('sources');
  const [selectedRecord, setSelectedRecord] = useState<{
    type: RecordEntityType;
    id: string;
  } | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const showToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToast({ ...notice, id });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Subscribe to Firebase Authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user && !user.emailVerified) {
        setFirebaseUser(null);
        setAuthError('Your Google account email must be verified to access DriveIQ CRM.');
      } else {
        setFirebaseUser(user);
        setAuthError(null);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const isVerifiedGoogle = Boolean(
    firebaseUser && firebaseUser.emailVerified && firebaseUser.email
  );

  // Persist verified Google session + role selection to Firestore (no-op writes skipped)
  useEffect(() => {
    if (!authReady || !isVerifiedGoogle || !firebaseUser) return;
    const syncKey = `${firebaseUser.uid}|${data.activeRole}|${data.activeUserId}`;
    if (lastSyncedSessionRef.current === syncKey) return;
    lastSyncedSessionRef.current = syncKey;
    void syncVerifiedSessionToFirestore(firebaseUser, data.activeRole, data.activeUserId).catch(
      (err) => {
        lastSyncedSessionRef.current = '';
        console.warn('Session profile sync deferred:', err);
      }
    );
  }, [authReady, isVerifiedGoogle, firebaseUser, data.activeRole, data.activeUserId]);

  const loginWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const user = await signInWithGoogleVerified();
      setFirebaseUser(user);
      showToast({
        message: `Signed in with Google (${user.email})`,
        tone: 'success',
      });
    } catch (err) {
      setAuthError(mapAuthErrorMessage(err));
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const logoutGoogle = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOutGoogle();
      lastSyncedSessionRef.current = '';
      setFirebaseUser(null);
      setData((prev) => ({ ...prev, isEnteredWorkspace: false }));
      showToast({ message: 'Signed out from Google', tone: 'info' });
    } catch (err) {
      setAuthError(mapAuthErrorMessage(err));
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  // Persist to localStorage wrapped in try/catch
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota/private mode storage errors
    }
  }, [data]);

  const resolveUserIdForRole = useCallback(
    (role: UserRole, preferredId?: string): string => {
      if (preferredId) {
        const match = data.users.find((u) => u.id === preferredId && u.role === role);
        if (match) return match.id;
      }
      const firstMatch = data.users.find((u) => u.role === role);
      return firstMatch?.id ?? 'mgr_1';
    },
    [data.users]
  );

  const enterWorkspaceAsRole = useCallback(
    (role: UserRole, userId?: string) => {
      const resolvedId = resolveUserIdForRole(role, userId);
      setData((prev) => ({
        ...prev,
        activeRole: role,
        activeUserId: resolvedId,
        isEnteredWorkspace: true,
      }));
      setSelectedRecord(null);
      setActiveNav('home');
    },
    [resolveUserIdForRole]
  );

  const switchUserPersona = useCallback(
    (role: UserRole, userId?: string) => {
      const resolvedId = resolveUserIdForRole(role, userId);
      const targetUser = data.users.find((u) => u.id === resolvedId);
      setData((prev) => ({
        ...prev,
        activeRole: role,
        activeUserId: resolvedId,
      }));
      setSelectedRecord(null);
      if (role === 'Customer Relations' && activeNav === 'deals') {
        setActiveNav('customers');
      }
      if (role !== 'Showroom Manager' && role !== 'Admin' && activeNav === 'team') {
        setActiveNav('home');
      }
      showToast({
        message: `Switched active user to ${targetUser?.name ?? role} (${role})`,
        tone: 'info',
      });
    },
    [activeNav, data.users, resolveUserIdForRole, showToast]
  );

  const leaveToLogin = useCallback(() => {
    setData((prev) => ({ ...prev, isEnteredWorkspace: false }));
  }, []);

  const currentUser = useMemo(() => {
    return (
      data.users.find((u) => u.id === data.activeUserId) ??
      data.users.find((u) => u.role === data.activeRole) ??
      data.users[0]
    );
  }, [data.users, data.activeUserId, data.activeRole]);

  const canViewAllRecords = data.activeRole !== 'Sales Executive';
  const canApproveDiscounts =
    data.activeRole === 'Showroom Manager' || data.activeRole === 'Admin';
  const canManageVehiclesAndUsers = data.activeRole === 'Admin';
  const canManageSales =
    data.activeRole === 'Sales Executive' ||
    data.activeRole === 'Showroom Manager' ||
    data.activeRole === 'Admin';
  const canManageTeam =
    data.activeRole === 'Showroom Manager' || data.activeRole === 'Admin';

  const visibleLeads = useMemo(() => {
    if (canViewAllRecords) return data.leads;
    return data.leads.filter((l) => l.ownerId === currentUser.id);
  }, [canViewAllRecords, currentUser.id, data.leads]);

  const visibleDeals = useMemo(() => {
    if (canViewAllRecords) return data.deals;
    return data.deals.filter((d) => d.ownerId === currentUser.id);
  }, [canViewAllRecords, currentUser.id, data.deals]);

  const visibleTestDrives = useMemo(() => {
    if (canViewAllRecords) return data.testDrives;
    return data.testDrives.filter((td) => td.ownerId === currentUser.id);
  }, [canViewAllRecords, currentUser.id, data.testDrives]);

  const visibleFollowUps = useMemo(() => {
    if (canViewAllRecords) return data.customerFollowUps;
    return data.customerFollowUps.filter((f) => f.ownerId === currentUser.id);
  }, [canViewAllRecords, currentUser.id, data.customerFollowUps]);

  const getUserName = useCallback(
    (userId: string) => data.users.find((u) => u.id === userId)?.name ?? 'Unassigned',
    [data.users]
  );

  const getVehicleName = useCallback(
    (vehicleId: string) => data.vehicles.find((v) => v.id === vehicleId)?.name ?? 'Unknown Model',
    [data.vehicles]
  );

  const findDuplicateByPhone = useCallback(
    (
      rawPhone: string,
      excludeLeadId?: string,
      excludeCustomerId?: string
    ): DuplicateMatch | null => {
      const normalized = normalizePhone(rawPhone);
      if (normalized.length !== 10) return null;

      const leadMatch = data.leads.find(
        (l) => l.id !== excludeLeadId && normalizePhone(l.phone) === normalized
      );
      if (leadMatch) {
        return {
          type: 'lead',
          id: leadMatch.id,
          name: `${leadMatch.firstName} ${leadMatch.lastName}`,
          phone: leadMatch.phone,
          ownerName: getUserName(leadMatch.ownerId),
        };
      }

      const custMatch = data.customers.find(
        (c) => c.id !== excludeCustomerId && normalizePhone(c.phone) === normalized
      );
      if (custMatch) {
        return {
          type: 'customer',
          id: custMatch.id,
          name: `${custMatch.firstName} ${custMatch.lastName}`,
          phone: custMatch.phone,
          ownerName: getUserName(custMatch.ownerId),
        };
      }

      return null;
    },
    [data.customers, data.leads, getUserName]
  );

  const openRecord = useCallback(
    (type: RecordEntityType, id: string) => {
      setSelectedRecord({ type, id });
      let title = id;
      let subtitle: string = type;

      if (type === 'lead') {
        const l = data.leads.find((x) => x.id === id);
        if (l) {
          title = `${l.firstName} ${l.lastName}`;
          subtitle = `Lead · ${l.status}`;
        }
      } else if (type === 'deal') {
        const d = data.deals.find((x) => x.id === id);
        if (d) {
          title = d.dealName;
          subtitle = `Deal · ${d.stage}`;
        }
      } else if (type === 'customer') {
        const c = data.customers.find((x) => x.id === id);
        if (c) {
          title = `${c.firstName} ${c.lastName}`;
          subtitle = `Customer · ${c.city}`;
        }
      } else if (type === 'testDrive') {
        const td = data.testDrives.find((x) => x.id === id);
        if (td) {
          title = td.prospectName;
          subtitle = `Test Drive · ${td.status}`;
        }
      } else if (type === 'vehicle') {
        const v = data.vehicles.find((x) => x.id === id);
        if (v) {
          title = v.name;
          subtitle = `Vehicle · Stock ${v.stock}`;
        }
      }

      setData((prev) => {
        const filtered = prev.recentRecords.filter(
          (r) => !(r.recordType === type && r.recordId === id)
        );
        return {
          ...prev,
          recentRecords: [
            { recordType: type, recordId: id, title, subtitle, viewedAt: new Date().toISOString() },
            ...filtered,
          ].slice(0, 8),
        };
      });
    },
    [data.customers, data.deals, data.leads, data.testDrives, data.vehicles]
  );

  const closeRecord = useCallback(() => setSelectedRecord(null), []);

  const openReport = useCallback((tab: ReportTab) => {
    setSelectedRecord(null);
    setActiveReportTab(tab);
    setActiveNav('reports');
  }, []);

  // Lead CRUD
  const addLead: CRMContextValue['addLead'] = useCallback(
    (input) => {
      const now = new Date().toISOString();
      const normalized = normalizePhone(input.phone);
      const newLead: Lead = {
        ...input,
        id: `lead_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        phone: normalized,
        normalizedPhone: normalized,
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        leads: [newLead, ...prev.leads],
        activities: [
          {
            id: `act_${Date.now()}`,
            recordType: 'lead',
            recordId: newLead.id,
            type: 'Status Change',
            subject: 'Lead created',
            description: `Created from ${newLead.source} with status ${newLead.status}.`,
            createdBy: currentUser.name,
            createdAt: now,
          },
          ...prev.activities,
        ],
      }));
      showToast({ message: `Lead ${newLead.firstName} ${newLead.lastName} created`, tone: 'success' });
      return newLead;
    },
    [currentUser.name, showToast]
  );

  const updateLead = useCallback((id: string, patch: Partial<Lead>) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => {
        if (l.id !== id) return l;
        const phone = patch.phone ? normalizePhone(patch.phone) : l.phone;
        return {
          ...l,
          ...patch,
          phone,
          normalizedPhone: phone,
          updatedAt: now,
        };
      }),
    }));
  }, []);

  const updateLeadStatus = useCallback(
    (id: string, status: LeadStatus, lostReason?: string) => {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        leads: prev.leads.map((l) =>
          l.id === id
            ? {
                ...l,
                status,
                lostReason: status === 'Lost' ? lostReason || l.lostReason : undefined,
                updatedAt: now,
              }
            : l
        ),
        activities: [
          {
            id: `act_${Date.now()}`,
            recordType: 'lead',
            recordId: id,
            type: 'Status Change',
            subject: `Lead status updated to ${status}`,
            description:
              status === 'Lost' && lostReason
                ? `Marked Lost. Reason: ${lostReason}`
                : `Stage progressed via status path.`,
            createdBy: currentUser.name,
            createdAt: now,
          },
          ...prev.activities,
        ],
      }));
      showToast({ message: `Lead status updated to ${status}`, tone: 'success' });
    },
    [currentUser.name, showToast]
  );

  const deleteLead = useCallback(
    (id: string) => {
      const target = data.leads.find((l) => l.id === id);
      if (!target) return;
      setData((prev) => ({
        ...prev,
        leads: prev.leads.filter((l) => l.id !== id),
      }));
      if (selectedRecord?.type === 'lead' && selectedRecord.id === id) {
        setSelectedRecord(null);
      }
      showToast({
        message: `Deleted lead ${target.firstName} ${target.lastName}`,
        tone: 'warning',
        undoLabel: 'Undo',
        onUndo: () => {
          setData((prev) => ({
            ...prev,
            leads: [target, ...prev.leads],
          }));
        },
      });
    },
    [data.leads, selectedRecord, showToast]
  );

  const bulkChangeLeadOwner = useCallback(
    (ids: string[], newOwnerId: string) => {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        leads: prev.leads.map((l) =>
          ids.includes(l.id) ? { ...l, ownerId: newOwnerId, updatedAt: now } : l
        ),
      }));
      showToast({
        message: `Reassigned ${ids.length} lead(s) to ${getUserName(newOwnerId)}`,
        tone: 'success',
      });
    },
    [getUserName, showToast]
  );

  const importLeadsBatch: CRMContextValue['importLeadsBatch'] = useCallback(
    (items) => {
      const now = new Date().toISOString();
      const created: Lead[] = items.map((item, idx) => {
        const normalized = normalizePhone(item.phone);
        return {
          ...item,
          id: `lead_imp_${Date.now()}_${idx}`,
          phone: normalized,
          normalizedPhone: normalized,
          createdAt: now,
          updatedAt: now,
        };
      });
      setData((prev) => ({
        ...prev,
        leads: [...created, ...prev.leads],
      }));
      showToast({ message: `Imported ${created.length} lead(s) from CSV`, tone: 'success' });
      return created.length;
    },
    [showToast]
  );

  // Customer CRUD
  const addCustomer: CRMContextValue['addCustomer'] = useCallback(
    (input) => {
      const normalized = normalizePhone(input.phone);
      const newCust: Customer = {
        ...input,
        id: `cust_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        phone: normalized,
        normalizedPhone: normalized,
      };
      setData((prev) => ({
        ...prev,
        customers: [newCust, ...prev.customers],
      }));
      showToast({ message: `Customer ${newCust.firstName} ${newCust.lastName} added`, tone: 'success' });
      return newCust;
    },
    [showToast]
  );

  const updateCustomer = useCallback((id: string, patch: Partial<Customer>) => {
    setData((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => {
        if (c.id !== id) return c;
        const phone = patch.phone ? normalizePhone(patch.phone) : c.phone;
        return { ...c, ...patch, phone, normalizedPhone: phone };
      }),
    }));
  }, []);

  const deleteCustomer = useCallback(
    (id: string) => {
      const target = data.customers.find((c) => c.id === id);
      if (!target) return;
      setData((prev) => ({
        ...prev,
        customers: prev.customers.filter((c) => c.id !== id),
      }));
      if (selectedRecord?.type === 'customer' && selectedRecord.id === id) {
        setSelectedRecord(null);
      }
      showToast({
        message: `Deleted customer ${target.firstName} ${target.lastName}`,
        tone: 'warning',
        undoLabel: 'Undo',
        onUndo: () => {
          setData((prev) => ({ ...prev, customers: [target, ...prev.customers] }));
        },
      });
    },
    [data.customers, selectedRecord, showToast]
  );

  const bulkChangeCustomerOwner = useCallback(
    (ids: string[], newOwnerId: string) => {
      setData((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          ids.includes(c.id) ? { ...c, ownerId: newOwnerId } : c
        ),
      }));
      showToast({
        message: `Reassigned ${ids.length} customer(s) to ${getUserName(newOwnerId)}`,
        tone: 'success',
      });
    },
    [getUserName, showToast]
  );

  // Test Drive CRUD
  const addTestDrive: CRMContextValue['addTestDrive'] = useCallback(
    (input) => {
      const now = new Date().toISOString();
      const td: TestDrive = {
        ...input,
        id: `td_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        createdAt: now,
      };
      setData((prev) => ({
        ...prev,
        testDrives: [td, ...prev.testDrives],
        leads: td.leadId
          ? prev.leads.map((l) =>
              l.id === td.leadId && (l.status === 'New' || l.status === 'Contacted')
                ? { ...l, status: 'Test Drive Booked', updatedAt: now }
                : l
            )
          : prev.leads,
      }));
      showToast({ message: `Test drive scheduled for ${td.prospectName}`, tone: 'success' });
      return td;
    },
    [showToast]
  );

  const updateTestDrive = useCallback((id: string, patch: Partial<TestDrive>) => {
    setData((prev) => ({
      ...prev,
      testDrives: prev.testDrives.map((td) => (td.id === id ? { ...td, ...patch } : td)),
    }));
  }, []);

  const deleteTestDrive = useCallback(
    (id: string) => {
      const target = data.testDrives.find((td) => td.id === id);
      if (!target) return;
      setData((prev) => ({
        ...prev,
        testDrives: prev.testDrives.filter((td) => td.id !== id),
      }));
      if (selectedRecord?.type === 'testDrive' && selectedRecord.id === id) {
        setSelectedRecord(null);
      }
      showToast({
        message: `Removed test drive for ${target.prospectName}`,
        tone: 'warning',
        undoLabel: 'Undo',
        onUndo: () => {
          setData((prev) => ({ ...prev, testDrives: [target, ...prev.testDrives] }));
        },
      });
    },
    [data.testDrives, selectedRecord, showToast]
  );

  const bulkChangeTestDriveOwner = useCallback(
    (ids: string[], newOwnerId: string) => {
      setData((prev) => ({
        ...prev,
        testDrives: prev.testDrives.map((td) =>
          ids.includes(td.id) ? { ...td, ownerId: newOwnerId } : td
        ),
      }));
      showToast({
        message: `Reassigned ${ids.length} test drive(s) to ${getUserName(newOwnerId)}`,
        tone: 'success',
      });
    },
    [getUserName, showToast]
  );

  // Deal CRUD
  const addDeal: CRMContextValue['addDeal'] = useCallback(
    (input) => {
      const now = new Date().toISOString();
      const newDeal: Deal = {
        ...input,
        id: `deal_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        deals: [newDeal, ...prev.deals],
      }));
      showToast({ message: `Deal "${newDeal.dealName}" created`, tone: 'success' });
      return newDeal;
    },
    [showToast]
  );

  const updateDeal = useCallback((id: string, patch: Partial<Deal>) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      deals: prev.deals.map((d) => (d.id === id ? { ...d, ...patch, updatedAt: now } : d)),
    }));
  }, []);

  const updateDealStage = useCallback(
    (id: string, stage: DealStage, lostReason?: string) => {
      const now = new Date().toISOString();
      const targetDeal = data.deals.find((d) => d.id === id);
      const becomingWon = targetDeal && targetDeal.stage !== 'Closed Won' && stage === 'Closed Won';

      setData((prev) => ({
        ...prev,
        deals: prev.deals.map((d) =>
          d.id === id
            ? {
                ...d,
                stage,
                lostReason: stage === 'Closed Lost' ? lostReason || d.lostReason : undefined,
                updatedAt: now,
              }
            : d
        ),
        vehicles: becomingWon
          ? prev.vehicles.map((v) =>
              v.id === targetDeal.vehicleId && v.stock > 0 ? { ...v, stock: v.stock - 1 } : v
            )
          : prev.vehicles,
        activities: [
          {
            id: `act_${Date.now()}`,
            recordType: 'deal',
            recordId: id,
            type: 'Status Change',
            subject: `Deal moved to ${stage}`,
            description:
              stage === 'Closed Lost' && lostReason
                ? `Closed Lost. Reason: ${lostReason}`
                : becomingWon
                  ? 'Deal won and showroom vehicle stock decremented by 1.'
                  : `Pipeline stage updated to ${stage}.`,
            createdBy: currentUser.name,
            createdAt: now,
          },
          ...prev.activities,
        ],
      }));
      showToast({ message: `Deal moved to ${stage}`, tone: 'success' });
    },
    [currentUser.name, data.deals, showToast]
  );

  const approveDealDiscount = useCallback(
    (id: string, approved: boolean) => {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        deals: prev.deals.map((d) => {
          if (d.id !== id) return d;
          const nextDiscountStatus = approved ? 'Approved' : 'Rejected';
          const nextFinalValue = approved
            ? Math.max(0, d.exShowroomPrice - d.discountRequested - d.exchangeBonus)
            : Math.max(0, d.exShowroomPrice - d.exchangeBonus);
          return {
            ...d,
            discountStatus: nextDiscountStatus,
            discountApprovedBy: currentUser.name,
            finalValue: nextFinalValue,
            updatedAt: now,
          };
        }),
        activities: [
          {
            id: `act_${Date.now()}`,
            recordType: 'deal',
            recordId: id,
            type: 'Approval',
            subject: approved ? 'Discount Approved' : 'Discount Rejected',
            description: `${currentUser.name} (${currentUser.role}) ${
              approved ? 'approved' : 'rejected'
            } the requested showroom discount.`,
            createdBy: currentUser.name,
            createdAt: now,
          },
          ...prev.activities,
        ],
      }));
      showToast({
        message: approved ? 'Deal discount approved' : 'Deal discount rejected',
        tone: approved ? 'success' : 'warning',
      });
    },
    [currentUser.name, currentUser.role, showToast]
  );

  const deleteDeal = useCallback(
    (id: string) => {
      const target = data.deals.find((d) => d.id === id);
      if (!target) return;
      setData((prev) => ({
        ...prev,
        deals: prev.deals.filter((d) => d.id !== id),
      }));
      if (selectedRecord?.type === 'deal' && selectedRecord.id === id) {
        setSelectedRecord(null);
      }
      showToast({
        message: `Deleted deal ${target.dealName}`,
        tone: 'warning',
        undoLabel: 'Undo',
        onUndo: () => {
          setData((prev) => ({ ...prev, deals: [target, ...prev.deals] }));
        },
      });
    },
    [data.deals, selectedRecord, showToast]
  );

  const bulkChangeDealOwner = useCallback(
    (ids: string[], newOwnerId: string) => {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        deals: prev.deals.map((d) =>
          ids.includes(d.id) ? { ...d, ownerId: newOwnerId, updatedAt: now } : d
        ),
      }));
      showToast({
        message: `Reassigned ${ids.length} deal(s) to ${getUserName(newOwnerId)}`,
        tone: 'success',
      });
    },
    [getUserName, showToast]
  );

  const convertLeadToDeal = useCallback(
    (leadId: string): Deal | null => {
      const lead = data.leads.find((l) => l.id === leadId);
      if (!lead) return null;
      const veh = data.vehicles.find((v) => v.id === lead.interestedModelId) ?? data.vehicles[0];
      const now = new Date().toISOString();

      // Ensure customer exists or reuse
      let customer = data.customers.find(
        (c) => normalizePhone(c.phone) === normalizePhone(lead.phone)
      );
      let newCustomerToAdd: Customer | null = null;
      if (!customer) {
        customer = {
          id: `cust_${Date.now()}`,
          firstName: lead.firstName,
          lastName: lead.lastName,
          phone: lead.phone,
          normalizedPhone: normalizePhone(lead.phone),
          email: lead.email,
          city: lead.city || 'Mumbai',
          address: `${lead.city || 'Mumbai'}, India`,
          ownedVehicleIds: [],
          ownerId: lead.ownerId,
          customerSince: now,
          preferredFuel: lead.fuelPreference,
          kycVerified: false,
          notes: `Converted from Lead ${lead.id}`,
        };
        newCustomerToAdd = customer;
      }

      const closeDate = new Date();
      closeDate.setDate(closeDate.getDate() + 14);

      const newDeal: Deal = {
        id: `deal_${Date.now()}`,
        dealName: `${lead.firstName} ${lead.lastName} — ${veh.name}`,
        leadId: lead.id,
        customerId: customer.id,
        customerName: `${lead.firstName} ${lead.lastName}`,
        vehicleId: veh.id,
        exShowroomPrice: veh.exShowroomPrice,
        discountRequested: 0,
        discountStatus: 'None',
        exchangeBonus: lead.exchangeVehicle ? 25000 : 0,
        finalValue: Math.max(0, veh.exShowroomPrice - (lead.exchangeVehicle ? 25000 : 0)),
        financeRequired: lead.financeNeeded,
        financierName: lead.financeNeeded ? 'HDFC Auto Loan' : undefined,
        ownerId: lead.ownerId,
        stage: 'Quotation',
        expectedCloseDate: closeDate.toISOString().slice(0, 10),
        createdAt: now,
        updatedAt: now,
      };

      setData((prev) => ({
        ...prev,
        customers: newCustomerToAdd ? [newCustomerToAdd, ...prev.customers] : prev.customers,
        deals: [newDeal, ...prev.deals],
        leads: prev.leads.map((l) =>
          l.id === lead.id ? { ...l, status: 'Qualified', updatedAt: now } : l
        ),
        activities: [
          {
            id: `act_${Date.now()}`,
            recordType: 'lead',
            recordId: lead.id,
            type: 'Status Change',
            subject: 'Lead converted to Deal & Customer',
            description: `Created Deal "${newDeal.dealName}" at Quotation stage.`,
            createdBy: currentUser.name,
            createdAt: now,
          },
          ...prev.activities,
        ],
      }));
      showToast({
        message: `Converted ${lead.firstName} ${lead.lastName} to Deal`,
        tone: 'success',
      });
      return newDeal;
    },
    [currentUser.name, data.customers, data.leads, data.vehicles, showToast]
  );

  // Service Visits CRUD
  const addServiceVisit: CRMContextValue['addServiceVisit'] = useCallback(
    (input) => {
      const visit: ServiceVisit = {
        ...input,
        id: `srv_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      };
      setData((prev) => ({
        ...prev,
        serviceVisits: [visit, ...prev.serviceVisits],
      }));
      showToast({ message: `Service visit logged for ${visit.customerName}`, tone: 'success' });
      return visit;
    },
    [showToast]
  );

  const updateServiceVisit = useCallback((id: string, patch: Partial<ServiceVisit>) => {
    setData((prev) => ({
      ...prev,
      serviceVisits: prev.serviceVisits.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  }, []);

  const deleteServiceVisit = useCallback(
    (id: string) => {
      const target = data.serviceVisits.find((s) => s.id === id);
      if (!target) return;
      setData((prev) => ({
        ...prev,
        serviceVisits: prev.serviceVisits.filter((s) => s.id !== id),
      }));
      showToast({
        message: `Deleted service visit for ${target.customerName}`,
        tone: 'warning',
        undoLabel: 'Undo',
        onUndo: () => {
          setData((prev) => ({ ...prev, serviceVisits: [target, ...prev.serviceVisits] }));
        },
      });
    },
    [data.serviceVisits, showToast]
  );

  // Customer Follow-Ups CRUD
  const addFollowUp: CRMContextValue['addFollowUp'] = useCallback(
    (input) => {
      const now = new Date().toISOString();
      const followUp: CustomerFollowUp = {
        ...input,
        id: `fu_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        status: input.status ?? 'Pending',
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        customerFollowUps: [followUp, ...prev.customerFollowUps],
        activities: [
          {
            id: `act_${Date.now()}_fu`,
            recordType: 'customer',
            recordId: followUp.customerId,
            type: followUp.channel === 'Email' ? 'Email' : followUp.channel === 'In-Person' ? 'Meeting' : 'Call',
            subject: `Follow-up scheduled: ${followUp.subject}`,
            description: `${followUp.type} via ${followUp.channel} due ${followUp.dueDate.slice(0, 10)}.`,
            createdBy: currentUser.name,
            createdAt: now,
          },
          ...prev.activities,
        ],
      }));
      showToast({
        message: `Follow-up scheduled for ${followUp.customerName}`,
        tone: 'success',
      });
      return followUp;
    },
    [currentUser.name, showToast]
  );

  const updateFollowUp = useCallback((id: string, patch: Partial<CustomerFollowUp>) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      customerFollowUps: prev.customerFollowUps.map((f) =>
        f.id === id ? { ...f, ...patch, updatedAt: now } : f
      ),
    }));
  }, []);

  const completeFollowUp = useCallback(
    (id: string, outcomeNotes?: string) => {
      const target = data.customerFollowUps.find((f) => f.id === id);
      if (!target) return;
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        customerFollowUps: prev.customerFollowUps.map((f) =>
          f.id === id
            ? {
                ...f,
                status: 'Completed',
                outcomeNotes: outcomeNotes?.trim() || f.outcomeNotes || 'Completed',
                completedAt: now,
                updatedAt: now,
              }
            : f
        ),
        activities: [
          {
            id: `act_${Date.now()}_fuc`,
            recordType: 'customer',
            recordId: target.customerId,
            type: target.channel === 'Email' ? 'Email' : target.channel === 'In-Person' ? 'Meeting' : 'Call',
            subject: `Completed follow-up: ${target.subject}`,
            description: outcomeNotes?.trim() || `${target.type} via ${target.channel} completed.`,
            createdBy: currentUser.name,
            createdAt: now,
          },
          ...prev.activities,
        ],
      }));
      showToast({
        message: `Completed follow-up for ${target.customerName}`,
        tone: 'success',
      });
    },
    [currentUser.name, data.customerFollowUps, showToast]
  );

  const snoozeFollowUp = useCallback(
    (id: string, days: number) => {
      const target = data.customerFollowUps.find((f) => f.id === id);
      if (!target) return;
      const base = new Date();
      base.setDate(base.getDate() + days);
      const nextDate = base.toISOString().slice(0, 10);
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        customerFollowUps: prev.customerFollowUps.map((f) =>
          f.id === id ? { ...f, dueDate: nextDate, status: 'Pending', updatedAt: now } : f
        ),
      }));
      showToast({
        message: `Rescheduled follow-up for ${target.customerName} to ${nextDate}`,
        tone: 'info',
      });
    },
    [data.customerFollowUps, showToast]
  );

  const deleteFollowUp = useCallback(
    (id: string) => {
      const target = data.customerFollowUps.find((f) => f.id === id);
      if (!target) return;
      setData((prev) => ({
        ...prev,
        customerFollowUps: prev.customerFollowUps.filter((f) => f.id !== id),
      }));
      showToast({
        message: `Deleted follow-up for ${target.customerName}`,
        tone: 'warning',
        undoLabel: 'Undo',
        onUndo: () => {
          setData((prev) => ({
            ...prev,
            customerFollowUps: [target, ...prev.customerFollowUps],
          }));
        },
      });
    },
    [data.customerFollowUps, showToast]
  );

  // Vehicles & Users (Admin)
  const addVehicle: CRMContextValue['addVehicle'] = useCallback(
    (input) => {
      const v: Vehicle = {
        ...input,
        id: `veh_${Date.now()}`,
      };
      setData((prev) => ({
        ...prev,
        vehicles: [...prev.vehicles, v],
      }));
      showToast({ message: `Added vehicle ${v.name}`, tone: 'success' });
      return v;
    },
    [showToast]
  );

  const updateVehicle = useCallback((id: string, patch: Partial<Vehicle>) => {
    setData((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    }));
  }, []);

  const adjustVehicleStock = useCallback(
    (id: string, delta: number) => {
      setData((prev) => ({
        ...prev,
        vehicles: prev.vehicles.map((v) =>
          v.id === id ? { ...v, stock: Math.max(0, v.stock + delta) } : v
        ),
      }));
      showToast({ message: 'Vehicle inventory stock updated', tone: 'info' });
    },
    [showToast]
  );

  const toggleUserActive = useCallback((userId: string) => {
    setData((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, active: !u.active } : u)),
    }));
  }, []);

  const updateUserTarget = useCallback((userId: string, monthlyTarget: number) => {
    setData((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, monthlyTarget } : u)),
    }));
  }, []);

  const updateUserProfile: CRMContextValue['updateUserProfile'] = useCallback(
    (userId, patch) => {
      const cleanName = patch.name.trim().replace(/\s+/g, ' ');
      if (cleanName.length < 2) return;
      const parts = cleanName.split(' ').filter(Boolean);
      const avatarInitials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
          : cleanName.slice(0, 2).toUpperCase() || 'U';
      const existing = data.users.find((u) => u.id === userId);
      if (!existing) return;

      const nextEmail = patch.email !== undefined && patch.email.trim() ? patch.email.trim() : existing.email;
      const rawPhone = patch.phone !== undefined ? patch.phone.trim() : existing.phone;
      const normPhone = rawPhone && rawPhone !== '—' ? normalizePhone(rawPhone) : '';
      const nextPhone =
        patch.phone !== undefined
          ? normPhone || (rawPhone === '—' || !rawPhone ? '—' : rawPhone)
          : existing.phone;

      setData((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId
            ? {
                ...u,
                name: cleanName,
                avatarInitials,
                email: nextEmail,
                phone: nextPhone,
              }
            : u
        ),
      }));

      showToast({
        message: `Updated ${existing.role} name to "${cleanName}"`,
        tone: 'success',
      });
    },
    [data.users, showToast]
  );

  const addSalesExecutive: CRMContextValue['addSalesExecutive'] = useCallback(
    (input) => {
      const cleanName = input.name.trim().replace(/\s+/g, ' ');
      const parts = cleanName.split(' ').filter(Boolean);
      const avatarInitials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
          : cleanName.slice(0, 2).toUpperCase() || 'SE';
      const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '') || 'executive';
      const cleanPhone = input.phone ? normalizePhone(input.phone) : '';
      const newUser: ShowroomUser = {
        id: `exec_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        name: cleanName,
        role: 'Sales Executive',
        email: input.email?.trim() || `${slug}@driveiq.local`,
        phone: cleanPhone || '—',
        monthlyTarget: Math.max(0, Math.round(input.monthlyTarget ?? 8)),
        active: true,
        avatarInitials,
      };
      setData((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
      }));
      showToast({
        message: `Added Sales Executive "${newUser.name}"`,
        tone: 'success',
      });
      return newUser;
    },
    [showToast]
  );

  const deleteSalesExecutive = useCallback(
    (userId: string, reassignToUserId?: string) => {
      const target = data.users.find((u) => u.id === userId && u.role === 'Sales Executive');
      if (!target) return;

      const remainingUsers = data.users.filter((u) => u.id !== userId);
      const fallbackOwner =
        (reassignToUserId && remainingUsers.find((u) => u.id === reassignToUserId)?.id) ||
        remainingUsers.find((u) => u.role === 'Showroom Manager')?.id ||
        remainingUsers.find((u) => u.role === 'Sales Executive')?.id ||
        remainingUsers[0]?.id ||
        'mgr_1';

      const prevSnapshot = {
        users: data.users,
        leads: data.leads,
        customers: data.customers,
        testDrives: data.testDrives,
        deals: data.deals,
        activeRole: data.activeRole,
        activeUserId: data.activeUserId,
      };

      const nextActiveIsDeleted = data.activeUserId === userId;
      const nextExec = remainingUsers.find((u) => u.role === 'Sales Executive');
      const nextRole =
        nextActiveIsDeleted && !nextExec ? 'Showroom Manager' : data.activeRole;
      const nextActiveUserId = nextActiveIsDeleted
        ? nextExec?.id ?? fallbackOwner
        : data.activeUserId;

      setData((prev) => ({
        ...prev,
        users: prev.users.filter((u) => u.id !== userId),
        leads: prev.leads.map((l) => (l.ownerId === userId ? { ...l, ownerId: fallbackOwner } : l)),
        customers: prev.customers.map((c) =>
          c.ownerId === userId ? { ...c, ownerId: fallbackOwner } : c
        ),
        testDrives: prev.testDrives.map((td) =>
          td.ownerId === userId ? { ...td, ownerId: fallbackOwner } : td
        ),
        deals: prev.deals.map((d) => (d.ownerId === userId ? { ...d, ownerId: fallbackOwner } : d)),
        activeRole: nextRole,
        activeUserId: nextActiveUserId,
      }));

      showToast({
        message: `Removed executive profile "${target.name}"`,
        tone: 'warning',
        undoLabel: 'Undo',
        onUndo: () => {
          setData((prev) => ({
            ...prev,
            users: prevSnapshot.users,
            leads: prevSnapshot.leads,
            customers: prevSnapshot.customers,
            testDrives: prevSnapshot.testDrives,
            deals: prevSnapshot.deals,
            activeRole: prevSnapshot.activeRole,
            activeUserId: prevSnapshot.activeUserId,
          }));
        },
      });
    },
    [
      data.activeRole,
      data.activeUserId,
      data.customers,
      data.deals,
      data.leads,
      data.testDrives,
      data.users,
      showToast,
    ]
  );

  const addActivity: CRMContextValue['addActivity'] = useCallback(
    (input) => {
      const entry: ActivityEntry = {
        ...input,
        id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        activities: [entry, ...prev.activities],
      }));
      showToast({ message: 'Activity logged', tone: 'success' });
    },
    [showToast]
  );

  const addFeedback: CRMContextValue['addFeedback'] = useCallback(
    (input) => {
      const entry: FeedbackEntry = {
        ...input,
        id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        feedbacks: [entry, ...prev.feedbacks],
      }));
    showToast({ message: 'Customer feedback recorded', tone: 'success' });
  },
  [showToast]
  );

  // News Portal & Upcoming Cars
  const mergeLiveNewsFeed = useCallback(
    (incomingArticles: NewsArticle[], incomingCars: UpcomingCar[]) => {
      setData((prev) => {
        const preserved = prev.newsArticles.filter((a) => a.bookmarked || a.isUserPublished);
        const preservedTitles = new Set(preserved.map((a) => a.title.toLowerCase()));
        const freshArticles = incomingArticles.filter(
          (a) => !preservedTitles.has(a.title.toLowerCase())
        );

        const existingCarsMap = new Map(
          prev.upcomingCars.map((c) => [c.modelName.toLowerCase(), c])
        );
        const mergedCars = [...prev.upcomingCars];
        incomingCars.forEach((car) => {
          if (!existingCarsMap.has(car.modelName.toLowerCase())) {
            mergedCars.unshift(car);
          }
        });

        return {
          ...prev,
          newsArticles: [...preserved, ...freshArticles].slice(0, 24),
          upcomingCars: mergedCars.slice(0, 16),
        };
      });
    },
    []
  );

  const addNewsArticle = useCallback(
    (input: Omit<NewsArticle, 'id' | 'publishedAt'>) => {
      const article: NewsArticle = {
        ...input,
        id: `news_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        publishedAt: new Date().toISOString().slice(0, 10),
        isUserPublished: true,
      };
      setData((prev) => ({
        ...prev,
        newsArticles: [article, ...prev.newsArticles],
      }));
      showToast({ message: `Published update "${article.title}"`, tone: 'success' });
    },
    [showToast]
  );

  const toggleBookmarkNews = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      newsArticles: prev.newsArticles.map((a) =>
        a.id === id ? { ...a, bookmarked: !a.bookmarked } : a
      ),
    }));
  }, []);

  const deleteNewsArticle = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        newsArticles: prev.newsArticles.filter((a) => a.id !== id),
      }));
      showToast({ message: 'Removed news article', tone: 'info' });
    },
    [showToast]
  );

  const addUpcomingCar = useCallback(
    (input: Omit<UpcomingCar, 'id' | 'watchlistCount'>) => {
      const car: UpcomingCar = {
        ...input,
        id: `upc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        watchlistCount: 0,
      };
      setData((prev) => ({
        ...prev,
        upcomingCars: [car, ...prev.upcomingCars],
      }));
      showToast({ message: `Added upcoming car "${car.modelName}"`, tone: 'success' });
    },
    [showToast]
  );

  const incrementUpcomingWatchlist = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        upcomingCars: prev.upcomingCars.map((c) =>
          c.id === id ? { ...c, watchlistCount: c.watchlistCount + 1 } : c
        ),
      }));
      showToast({ message: 'Customer pre-launch interest logged', tone: 'success' });
    },
    [showToast]
  );

  const deleteUpcomingCar = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        upcomingCars: prev.upcomingCars.filter((c) => c.id !== id),
      }));
      showToast({ message: 'Removed upcoming car from radar', tone: 'info' });
    },
    [showToast]
  );

  const loadDummyCustomers = useCallback(() => {
    const dummy = createDummyCustomers();
    setData((prev) => {
      const existingPhones = new Set(prev.customers.map((c) => c.normalizedPhone));
      const additions = dummy.filter((c) => !existingPhones.has(c.normalizedPhone));
      const nextCustomers = prev.customers.length === 0 ? dummy : [...prev.customers, ...additions];
      return {
        ...prev,
        customers: nextCustomers,
        seededDummyCustomers25: true,
      };
    });
    showToast({
      message: 'Loaded 25 dummy customer profiles',
      tone: 'success',
    });
  }, [showToast]);

  const resetDemoData = useCallback(() => {
    const fullSeed = createFullDummyWorkspaceData();
    setData((prev) => ({
      ...fullSeed,
      users: prev.users.length > 0 ? prev.users : fullSeed.users,
      vehicles: prev.vehicles.length > 0 ? prev.vehicles : fullSeed.vehicles,
      recentRecords: [],
      activeRole: prev.activeRole,
      activeUserId: prev.activeUserId,
      isEnteredWorkspace: prev.isEnteredWorkspace,
      seededDummyCustomers25: true,
      seededFullDummyDataV1: true,
    }));
    setSelectedRecord(null);
    showToast({
      message: 'Loaded full synthetic showroom demo dataset',
      tone: 'success',
    });
  }, [showToast]);

  const clearWorkspaceData = useCallback(() => {
    const clean = createEmptyWorkspaceData();
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem('driveiq_crm_state_v1');
    } catch {
      // Ignore storage error
    }
    setData((prev) => ({
      ...clean,
      users: prev.users,
      vehicles: prev.vehicles,
      recentRecords: [],
      newsArticles: [],
      upcomingCars: [],
      activeRole: prev.activeRole,
      activeUserId: prev.activeUserId,
      isEnteredWorkspace: prev.isEnteredWorkspace,
      seededDummyCustomers25: true,
      seededFullDummyDataV1: true,
    }));
    setSelectedRecord(null);
    showToast({
      message: 'All CRM records cleared',
      tone: 'success',
    });
  }, [showToast]);

  const value: CRMContextValue = {
    firebaseUser,
    authReady,
    authError,
    authBusy,
    isVerifiedGoogle,
    loginWithGoogle,
    logoutGoogle,
    isEnteredWorkspace: data.isEnteredWorkspace,
    currentUser,
    activeRole: data.activeRole,
    enterWorkspaceAsRole,
    switchUserPersona,
    leaveToLogin,
    activeNav,
    setActiveNav,
    activeReportTab,
    setActiveReportTab,
    openReport,
    selectedRecord,
    openRecord,
    closeRecord,
    users: data.users,
    vehicles: data.vehicles,
    leads: data.leads,
    customers: data.customers,
    customerFollowUps: data.customerFollowUps,
    testDrives: data.testDrives,
    deals: data.deals,
    serviceVisits: data.serviceVisits,
    activities: data.activities,
    feedbacks: data.feedbacks,
    recentRecords: data.recentRecords,
    newsArticles: data.newsArticles,
    upcomingCars: data.upcomingCars,
    visibleLeads,
    visibleDeals,
    visibleTestDrives,
    visibleFollowUps,
    canViewAllRecords,
    canApproveDiscounts,
    canManageVehiclesAndUsers,
    canManageSales,
    canManageTeam,
    findDuplicateByPhone,
    addLead,
    updateLead,
    updateLeadStatus,
    deleteLead,
    bulkChangeLeadOwner,
    importLeadsBatch,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    bulkChangeCustomerOwner,
    addTestDrive,
    updateTestDrive,
    deleteTestDrive,
    bulkChangeTestDriveOwner,
    addDeal,
    updateDeal,
    updateDealStage,
    approveDealDiscount,
    deleteDeal,
    bulkChangeDealOwner,
    convertLeadToDeal,
    addServiceVisit,
    updateServiceVisit,
    deleteServiceVisit,
    addFollowUp,
    updateFollowUp,
    completeFollowUp,
    snoozeFollowUp,
    deleteFollowUp,
    addVehicle,
    updateVehicle,
    adjustVehicleStock,
    toggleUserActive,
    updateUserTarget,
    updateUserProfile,
    addSalesExecutive,
    deleteSalesExecutive,
    addActivity,
    addFeedback,
    mergeLiveNewsFeed,
    addNewsArticle,
    toggleBookmarkNews,
    deleteNewsArticle,
    addUpcomingCar,
    incrementUpcomingWatchlist,
    deleteUpcomingCar,
    loadDummyCustomers,
    resetDemoData,
    clearWorkspaceData,
    toast,
    dismissToast,
    showToast,
    getUserName,
    getVehicleName,
  };

  return <CRMContext.Provider value={value}>{children}</CRMContext.Provider>;
};

export function useCRM(): CRMContextValue {
  const ctx = useContext(CRMContext);
  if (!ctx) throw new Error('useCRM must be used within CRMProvider');
  return ctx;
}
