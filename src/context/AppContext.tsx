import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  DEFAULT_FILTERS,
  PLAN_AMOUNTS,
  SMART_REPLIES,
} from '../data/constants';
import {
  DEFAULT_USER_PROFILE,
  SEED_INTERESTS,
  SEED_MESSAGES,
  SEED_PROFILES,
} from '../data/seedProfiles';
import { localStore } from '../storage/localStore';
import {
  ChatMessage,
  FilterState,
  Gender,
  Interest,
  PaymentRecord,
  PlanId,
  Profile,
  ReportRecord,
  UserAccount,
} from '../types';

interface AppContextValue {
  ready: boolean;
  user: UserAccount | null;
  profiles: Profile[];
  filteredProfiles: Profile[];
  interests: Interest[];
  shortlistedIds: string[];
  blockedIds: string[];
  reports: ReportRecord[];
  messages: ChatMessage[];
  filters: FilterState;
  receivedInterests: Interest[];
  sentInterests: Interest[];
  matchedProfileIds: string[];
  unreadCount: number;
  pendingReceivedCount: number;

  // Auth & Account Deletion (Play Store Policy)
  login: (params: {
    method: 'phone' | 'email';
    contact: string;
    name?: string;
    gender?: Gender;
  }) => Promise<void>;
  loginDemo: () => Promise<void>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;

  // Profile
  updateProfile: (patch: Partial<Profile>) => void;
  submitVerification: (docType: string) => void;
  linkUpiId: (upiId: string) => void;
  upgradePlan: (planId: PlanId, upiId?: string, method?: 'GPay' | 'UPI') => PaymentRecord;
  recordUpiAttempt: (planId: PlanId, upiId: string) => PaymentRecord;

  // Discovery & Filters
  setFilters: (patch: Partial<FilterState>) => void;
  resetFilters: () => void;
  getProfileById: (id: string) => Profile | undefined;

  // Interests & Shortlist
  getInterestState: (profileId: string) => {
    relation:
      | 'none'
      | 'sent_pending'
      | 'received_pending'
      | 'matched'
      | 'declined';
    interest?: Interest;
  };
  sendInterest: (profileId: string, note?: string) => void;
  acceptInterest: (profileId: string) => void;
  declineInterest: (profileId: string) => void;
  withdrawInterest: (profileId: string) => void;
  toggleShortlist: (profileId: string) => void;

  // Safety: Report & Block (Play Store UGC & Child Safety Compliance)
  blockUser: (profileId: string) => void;
  unblockUser: (profileId: string) => void;
  reportUser: (profileId: string, reason: string, details?: string) => void;

  // Chat
  getConversation: (profileId: string) => ChatMessage[];
  sendMessage: (profileId: string, text: string) => void;
  markConversationRead: (profileId: string) => void;
  getUnreadForProfile: (profileId: string) => number;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<UserAccount | null>(null);
  const [interests, setInterests] = useState<Interest[]>([]);
  const [shortlistedIds, setShortlistedIds] = useState<string[]>([]);
  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [filters, setFiltersState] = useState<FilterState>(DEFAULT_FILTERS);
  const replyTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    let active = true;
    localStore.load().then((saved) => {
      if (!active) return;
      setUser(saved.user);
      setInterests(saved.user ? saved.interests : []);
      setShortlistedIds(saved.user ? saved.shortlistedIds : []);
      setBlockedIds(saved.user ? saved.blockedIds : []);
      setReports(saved.user ? saved.reports : []);
      setMessages(saved.user ? saved.messages : []);
      setFiltersState(saved.filters ?? DEFAULT_FILTERS);
      setReady(true);
    });
    return () => {
      active = false;
      replyTimers.current.forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStore.save({
      user,
      interests,
      shortlistedIds,
      blockedIds,
      reports,
      messages,
      filters,
    });
  }, [ready, user, interests, shortlistedIds, blockedIds, reports, messages, filters]);

  const login = useCallback(
    async ({
      method,
      contact,
      name,
      gender,
    }: {
      method: 'phone' | 'email';
      contact: string;
      name?: string;
      gender?: Gender;
    }) => {
      const displayName =
        name?.trim() ||
        (method === 'email' ? contact.split('@')[0] : 'Bandhan Member');
      const profile: Profile = {
        ...DEFAULT_USER_PROFILE,
        name: displayName,
        gender: gender ?? 'male',
      };
      const account: UserAccount = {
        id: 'me',
        authMethod: method,
        contact: contact.trim(),
        name: displayName,
        plan: 'free',
        verificationStatus: 'unverified',
        profile,
        createdAt: new Date().toISOString(),
        paymentHistory: [],
      };
      setUser(account);
      setInterests(SEED_INTERESTS);
      setMessages(SEED_MESSAGES);
      setShortlistedIds(['p_meera']);
      setBlockedIds([]);
      setReports([]);
      setFiltersState(DEFAULT_FILTERS);
    },
    [],
  );

  const loginDemo = useCallback(async () => {
    await login({
      method: 'phone',
      contact: '+91 98765 43210',
      name: 'Aarav Verma',
      gender: 'male',
    });
  }, [login]);

  const logout = useCallback(async () => {
    replyTimers.current.forEach(clearTimeout);
    replyTimers.current = [];
    setUser(null);
    setInterests([]);
    setShortlistedIds([]);
    setBlockedIds([]);
    setReports([]);
    setMessages([]);
    setFiltersState(DEFAULT_FILTERS);
    await localStore.clear();
  }, []);

  // Permanent account & local data deletion (Google Play requirement)
  const deleteAccount = useCallback(async () => {
    await logout();
  }, [logout]);

  const updateProfile = useCallback((patch: Partial<Profile>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const merged: Profile = {
        ...prev.profile,
        ...patch,
        family: patch.family
          ? { ...prev.profile.family, ...patch.family }
          : prev.profile.family,
        lifestyle: patch.lifestyle
          ? { ...prev.profile.lifestyle, ...patch.lifestyle }
          : prev.profile.lifestyle,
      };
      return {
        ...prev,
        name: merged.name,
        profile: merged,
      };
    });
  }, []);

  const submitVerification = useCallback((docType: string) => {
    setUser((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        verificationStatus: 'verified',
        verifiedDocType: docType,
        verificationSubmittedAt: new Date().toISOString(),
        profile: {
          ...prev.profile,
          verified: true,
        },
      };
    });
  }, []);

  const linkUpiId = useCallback((upiId: string) => {
    const cleaned = upiId.trim();
    setUser((prev) => (prev ? { ...prev, linkedUpiId: cleaned } : prev));
  }, []);

  const recordUpiAttempt = useCallback((planId: PlanId, upiId: string) => {
    const record: PaymentRecord = {
      id: `txn_${Date.now()}`,
      planId,
      amount: PLAN_AMOUNTS[planId],
      upiId: upiId.trim(),
      method: 'GPay',
      status: 'initiated',
      createdAt: new Date().toISOString(),
    };
    setUser((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        linkedUpiId: upiId.trim() || prev.linkedUpiId,
        paymentHistory: [record, ...(prev.paymentHistory ?? [])].slice(0, 20),
      };
    });
    return record;
  }, []);

  const upgradePlan = useCallback(
    (planId: PlanId, upiId?: string, method: 'GPay' | 'UPI' = 'GPay') => {
      const record: PaymentRecord = {
        id: `pay_${Date.now()}`,
        planId,
        amount: PLAN_AMOUNTS[planId],
        upiId: upiId?.trim() || user?.linkedUpiId || 'demo@okaxis',
        method,
        status: 'completed',
        createdAt: new Date().toISOString(),
      };
      setUser((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          plan: planId,
          linkedUpiId: upiId?.trim() || prev.linkedUpiId,
          paymentHistory: [record, ...(prev.paymentHistory ?? [])].slice(0, 20),
          profile: {
            ...prev.profile,
            premiumTier: planId,
          },
        };
      });
      return record;
    },
    [user?.linkedUpiId],
  );

  const setFilters = useCallback((patch: Partial<FilterState>) => {
    setFiltersState((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetFilters = useCallback(() => {
    setFiltersState(DEFAULT_FILTERS);
  }, []);

  const getProfileById = useCallback(
    (id: string) => SEED_PROFILES.find((p) => p.id === id),
    [],
  );

  const visibleProfiles = useMemo(
    () => SEED_PROFILES.filter((p) => !blockedIds.includes(p.id)),
    [blockedIds],
  );

  const filteredProfiles = useMemo(() => {
    const q = filters.searchQuery.trim().toLowerCase();
    return visibleProfiles
      .filter((p) => {
        if (filters.genderFilter !== 'all' && p.gender !== filters.genderFilter) {
          return false;
        }
        if (p.age < filters.ageMin || p.age > filters.ageMax) return false;
        if (filters.city !== 'All' && p.city !== filters.city) return false;
        if (filters.religion !== 'All' && p.religion !== filters.religion) {
          return false;
        }
        if (filters.education !== 'All' && p.education !== filters.education) {
          return false;
        }
        if (
          filters.maritalStatus !== 'All' &&
          p.maritalStatus !== filters.maritalStatus
        ) {
          return false;
        }
        if (filters.diet !== 'All' && p.lifestyle.diet !== filters.diet) {
          return false;
        }
        if (filters.verifiedOnly && !p.verified) return false;
        if (q) {
          const hay = [
            p.name,
            p.city,
            p.state,
            p.religion,
            p.community,
            p.profession,
            p.education,
            p.motherTongue,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.matchScore - a.matchScore);
  }, [filters, visibleProfiles]);

  const getInterestState = useCallback(
    (profileId: string) => {
      const found = interests.find(
        (i) =>
          (i.fromId === 'me' && i.toId === profileId) ||
          (i.fromId === profileId && i.toId === 'me'),
      );
      if (!found) return { relation: 'none' as const };
      if (found.status === 'accepted') {
        return { relation: 'matched' as const, interest: found };
      }
      if (found.status === 'declined') {
        return { relation: 'declined' as const, interest: found };
      }
      if (found.fromId === 'me') {
        return { relation: 'sent_pending' as const, interest: found };
      }
      return { relation: 'received_pending' as const, interest: found };
    },
    [interests],
  );

  const sendInterest = useCallback((profileId: string, note?: string) => {
    setInterests((prev) => {
      const exists = prev.find(
        (i) =>
          (i.fromId === 'me' && i.toId === profileId) ||
          (i.fromId === profileId && i.toId === 'me'),
      );
      if (exists) {
        if (exists.fromId === profileId && exists.status === 'pending') {
          return prev.map((i) =>
            i.id === exists.id
              ? { ...i, status: 'accepted', updatedAt: new Date().toISOString() }
              : i,
          );
        }
        return prev;
      }
      const now = new Date().toISOString();
      return [
        {
          id: `int_${Date.now()}_${profileId}`,
          fromId: 'me',
          toId: profileId,
          status: 'pending',
          note:
            note?.trim() ||
            'Namaste! Aapka profile pasand aaya, connect karke baat karna chahenge.',
          createdAt: now,
          updatedAt: now,
        },
        ...prev,
      ];
    });
  }, []);

  const acceptInterest = useCallback((profileId: string) => {
    setInterests((prev) =>
      prev.map((i) =>
        i.fromId === profileId && i.toId === 'me'
          ? { ...i, status: 'accepted', updatedAt: new Date().toISOString() }
          : i,
      ),
    );
  }, []);

  const declineInterest = useCallback((profileId: string) => {
    setInterests((prev) =>
      prev.map((i) =>
        i.fromId === profileId && i.toId === 'me'
          ? { ...i, status: 'declined', updatedAt: new Date().toISOString() }
          : i,
      ),
    );
  }, []);

  const withdrawInterest = useCallback((profileId: string) => {
    setInterests((prev) =>
      prev.filter(
        (i) => !(i.fromId === 'me' && i.toId === profileId && i.status === 'pending'),
      ),
    );
  }, []);

  const toggleShortlist = useCallback((profileId: string) => {
    setShortlistedIds((prev) =>
      prev.includes(profileId)
        ? prev.filter((id) => id !== profileId)
        : [profileId, ...prev],
    );
  }, []);

  const blockUser = useCallback((profileId: string) => {
    setBlockedIds((prev) =>
      prev.includes(profileId) ? prev : [profileId, ...prev],
    );
    setShortlistedIds((prev) => prev.filter((id) => id !== profileId));
    setInterests((prev) =>
      prev.filter((i) => i.fromId !== profileId && i.toId !== profileId),
    );
  }, []);

  const unblockUser = useCallback((profileId: string) => {
    setBlockedIds((prev) => prev.filter((id) => id !== profileId));
  }, []);

  const reportUser = useCallback(
    (profileId: string, reason: string, details?: string) => {
      const target = SEED_PROFILES.find((p) => p.id === profileId);
      const record: ReportRecord = {
        id: `rep_${Date.now()}`,
        targetProfileId: profileId,
        targetName: target?.name ?? profileId,
        reason,
        details: details?.trim(),
        createdAt: new Date().toISOString(),
      };
      setReports((prev) => [record, ...prev]);
    },
    [],
  );

  const receivedInterests = useMemo(
    () =>
      interests.filter(
        (i) =>
          i.toId === 'me' &&
          i.status === 'pending' &&
          !blockedIds.includes(i.fromId),
      ),
    [interests, blockedIds],
  );

  const sentInterests = useMemo(
    () =>
      interests.filter(
        (i) =>
          i.fromId === 'me' &&
          i.status === 'pending' &&
          !blockedIds.includes(i.toId),
      ),
    [interests, blockedIds],
  );

  const matchedProfileIds = useMemo(
    () =>
      interests
        .filter((i) => i.status === 'accepted')
        .map((i) => (i.fromId === 'me' ? i.toId : i.fromId))
        .filter((id) => !blockedIds.includes(id)),
    [interests, blockedIds],
  );

  const getConversation = useCallback(
    (profileId: string) =>
      messages
        .filter((m) => m.conversationProfileId === profileId)
        .sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
        ),
    [messages],
  );

  const sendMessage = useCallback((profileId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const msg: ChatMessage = {
      id: `msg_${Date.now()}`,
      conversationProfileId: profileId,
      senderId: 'me',
      text: trimmed,
      createdAt: new Date().toISOString(),
      read: true,
    };
    setMessages((prev) => [...prev, msg]);

    setInterests((prev) => {
      const exists = prev.find(
        (i) =>
          (i.fromId === 'me' && i.toId === profileId) ||
          (i.fromId === profileId && i.toId === 'me'),
      );
      if (exists && exists.status === 'accepted') return prev;
      if (exists) {
        return prev.map((i) =>
          i.id === exists.id
            ? { ...i, status: 'accepted', updatedAt: new Date().toISOString() }
            : i,
        );
      }
      const now = new Date().toISOString();
      return [
        {
          id: `int_chat_${Date.now()}`,
          fromId: 'me',
          toId: profileId,
          status: 'accepted',
          createdAt: now,
          updatedAt: now,
        },
        ...prev,
      ];
    });

    const timer = setTimeout(() => {
      const replyText =
        SMART_REPLIES[Math.floor(Math.random() * SMART_REPLIES.length)];
      const reply: ChatMessage = {
        id: `msg_reply_${Date.now()}`,
        conversationProfileId: profileId,
        senderId: profileId,
        text: replyText,
        createdAt: new Date().toISOString(),
        read: false,
      };
      setMessages((prev) => [...prev, reply]);
    }, 1100);
    replyTimers.current.push(timer);
  }, []);

  const markConversationRead = useCallback((profileId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.conversationProfileId === profileId && m.senderId !== 'me' && !m.read
          ? { ...m, read: true }
          : m,
      ),
    );
  }, []);

  const getUnreadForProfile = useCallback(
    (profileId: string) =>
      messages.filter(
        (m) =>
          m.conversationProfileId === profileId &&
          m.senderId !== 'me' &&
          !m.read,
      ).length,
    [messages],
  );

  const unreadCount = useMemo(
    () =>
      messages.filter(
        (m) =>
          m.senderId !== 'me' &&
          !m.read &&
          !blockedIds.includes(m.conversationProfileId),
      ).length,
    [messages, blockedIds],
  );

  const value: AppContextValue = {
    ready,
    user,
    profiles: visibleProfiles,
    filteredProfiles,
    interests,
    shortlistedIds: shortlistedIds.filter((id) => !blockedIds.includes(id)),
    blockedIds,
    reports,
    messages,
    filters,
    receivedInterests,
    sentInterests,
    matchedProfileIds,
    unreadCount,
    pendingReceivedCount: receivedInterests.length,
    login,
    loginDemo,
    logout,
    deleteAccount,
    updateProfile,
    submitVerification,
    linkUpiId,
    upgradePlan,
    recordUpiAttempt,
    setFilters,
    resetFilters,
    getProfileById,
    getInterestState,
    sendInterest,
    acceptInterest,
    declineInterest,
    withdrawInterest,
    toggleShortlist,
    blockUser,
    unblockUser,
    reportUser,
    getConversation,
    sendMessage,
    markConversationRead,
    getUnreadForProfile,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
