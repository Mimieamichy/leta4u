"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useAuth } from "@/components/AuthProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  Attachment,
  DemoState,
  DemoUser,
  Journal,
  JournalDay,
  JournalEntry,
  JournalInvitation,
  JournalMember,
  JournalPrivacy,
  JournalRole,
} from "@/lib/types";

const STORAGE_KEY = "leta4u_local_state_v1";

const GUEST_USER: DemoUser = {
  id: "",
  displayName: "Guest",
  email: "",
  initials: "G",
  roleLabel: "Guest",
};

export interface AuthorizedMediaItem {
  attachment: Attachment;
  entry: JournalEntry;
  journal: Journal;
  dayTitle: string;
  dayNumber: number;
  dayDate: string;
  author: DemoUser;
}

export interface CreateJournalInput {
  title: string;
  description: string;
  coverGradient: string;
  privacy: JournalPrivacy;
}

export interface CreateDayInput {
  journalId: string;
  date: string;
  title: string;
  summary: string;
}

export interface CreateNoteInput {
  journalId: string;
  dayId: string;
  title: string;
  body: string;
  createdAt?: string;
}

export interface CreatePhotoEntryInput {
  entryId: string;
  journalId: string;
  dayId: string;
  title: string;
  body?: string;
  attachments: Array<{
    id: string;
    url: string;
    mime: string;
    caption?: string;
  }>;
}

export interface CreateVoiceEntryInput {
  entryId: string;
  journalId: string;
  dayId: string;
  title: string;
  body?: string;
  attachment: {
    id: string;
    url: string;
    mime: string;
    durationSec?: number;
  };
}

export interface CreateUnifiedEntryInput {
  entryId: string;
  journalId: string;
  dayId: string;
  title?: string;
  body?: string;
  photos: Array<{
    id: string;
    url: string;
    mime: string;
    caption?: string;
  }>;
  voice?: {
    id: string;
    url: string;
    mime: string;
    durationSec?: number;
  };
  voices?: Array<{
    id: string;
    url: string;
    mime: string;
    durationSec?: number;
  }>;
}

interface DemoContextValue {
  state: DemoState;
  currentUser: DemoUser;
  users: DemoUser[];
  isHydrated: boolean;
  isLoading: boolean;
  switchUser: (userId: string) => void;
  resetDemoData: () => void;
  getUserById: (userId: string) => DemoUser;
  getUserRole: (journalId: string) => JournalRole | null;
  canContribute: (journalId: string) => boolean;
  getAccessibleJournals: () => Journal[];
  getOwnedJournals: () => Journal[];
  getSharedWithMeJournals: () => Journal[];
  getJournalMemoryCount: (journalId: string) => number;
  getJournalDays: (journalId: string) => JournalDay[];
  getJournalMembers: (journalId: string) => JournalMember[];
  getJournalInvitations: (journalId: string) => JournalInvitation[];
  getAuthorizedPhotos: () => AuthorizedMediaItem[];
  getAuthorizedVoiceNotes: () => AuthorizedMediaItem[];
  createJournal: (input: CreateJournalInput) => Journal;
  updateJournal: (
    journalId: string,
    updates: { title: string; description: string }
  ) => Promise<boolean>;
  createDay: (input: CreateDayInput) => Promise<JournalDay | null>;
  inviteToJournal: (
    journalId: string,
    email: string,
    role: Exclude<JournalRole, "owner">,
    token?: string
  ) => { ok: boolean; error?: string; invitation?: JournalInvitation };
  acceptDemoInvitation: (invitationId: string) => void;
  acceptDemoInvitationByToken: (
    token: string
  ) => { ok: boolean; journalId?: string; error?: string };
  cancelInvitation: (invitationId: string) => void;
  updateMemberRole: (
    memberId: string,
    role: Exclude<JournalRole, "owner">
  ) => void;
  removeMember: (memberId: string) => void;
  canManageEntry: (entry: JournalEntry) => boolean;
  createNote: (input: CreateNoteInput) => JournalEntry | null;
  createPhotoEntry: (input: CreatePhotoEntryInput) => JournalEntry | null;
  createVoiceEntry: (input: CreateVoiceEntryInput) => JournalEntry | null;
  createUnifiedEntry: (
    input: CreateUnifiedEntryInput
  ) => Promise<JournalEntry | null>;
  updateUnifiedEntry: (
    entryId: string,
    input: Omit<CreateUnifiedEntryInput, "entryId" | "journalId" | "dayId">
  ) => Promise<boolean>;
  refreshData: () => Promise<void>;
  updateNote: (
    entryId: string,
    updates: { title: string; body: string }
  ) => boolean;
  deleteEntry: (entryId: string) => boolean;
  deleteJournal: (journalId: string) => boolean;
  updateDisplayName: (
    displayName: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

const DemoContext = createContext<DemoContextValue | null>(null);

const EMPTY_LOCAL_STATE: DemoState = {
  currentUserId: "",
  journals: [],
  members: [],
  invitations: [],
  days: [],
  entries: [],
};

const SERVER_SNAPSHOT: DemoState = EMPTY_LOCAL_STATE;
let cachedState: DemoState | null = null;
const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

function readClientSnapshot(): DemoState {
  if (cachedState) return cachedState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoState;
      if (parsed && Array.isArray(parsed.journals)) {
        cachedState = parsed;
        return cachedState;
      }
    }
  } catch {
    // Ignore malformed local storage
  }
  cachedState = EMPTY_LOCAL_STATE;
  return cachedState;
}

function writeClientState(updater: (prev: DemoState) => DemoState) {
  const next = updater(readClientSnapshot());
  cachedState = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  emitChange();
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      cachedState = null;
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function subscribeHydration(): () => void {
  return () => {};
}

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const EMPTY_SUPABASE_STATE: DemoState = {
  currentUserId: "",
  journals: [],
  members: [],
  invitations: [],
  days: [],
  entries: [],
};

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const { user: authUser, loading: authLoading, isSupabaseAuth } = useAuth();
  const useRemote = isSupabaseAuth && Boolean(authUser);

  const localState = useSyncExternalStore(
    subscribe,
    readClientSnapshot,
    () => SERVER_SNAPSHOT
  );

  const [remoteState, setRemoteState] = useState<DemoState>(EMPTY_SUPABASE_STATE);
  const [remoteProfiles, setRemoteProfiles] = useState<Record<string, DemoUser>>({});
  const [loadedRemoteUserId, setLoadedRemoteUserId] = useState<string | null>(null);
  const lastRemoteFetchRef = React.useRef<number>(0);

  const refreshData = useCallback(async () => {
    if (!useRemote || !authUser) return;
    try {
      const supabase = createSupabaseBrowserClient();

      // Phase 1: Fetch lightweight journal structure & text entries first so
      // journals render immediately even on slower mobile connections.
      const [
        journalsRes,
        membersRes,
        invitationsRes,
        daysRes,
        entriesRes,
        profilesRes,
      ] = await Promise.all([
        supabase.from("journals").select("*").order("updated_at", { ascending: false }),
        supabase.from("journal_members").select("*"),
        supabase.from("journal_invitations").select("*").is("accepted_at", null),
        supabase.from("journal_days").select("*").order("day_number", { ascending: true }),
        supabase.from("entries").select("*").order("created_at", { ascending: true }),
        supabase.from("profiles").select("*"),
      ]);

      if (journalsRes.error) {
        console.error("Failed to fetch journals:", journalsRes.error.message);
      }

      const profileMap: Record<string, DemoUser> = {};
      for (const p of profilesRes.data ?? []) {
        const name = (p.display_name as string) || "Member";
        profileMap[p.id as string] = {
          id: p.id as string,
          displayName: name,
          email: p.id === authUser.id ? (authUser.email ?? "") : "",
          initials: name.charAt(0).toUpperCase() || "M",
          roleLabel: p.id === authUser.id ? "You" : "Member",
        };
      }
      if (!profileMap[authUser.id]) {
        const myName =
          (authUser.user_metadata?.full_name as string) ||
          authUser.email?.split("@")[0] ||
          "You";
        profileMap[authUser.id] = {
          id: authUser.id,
          displayName: myName,
          email: authUser.email ?? "",
          initials: myName.charAt(0).toUpperCase() || "Y",
          roleLabel: "You",
        };
      }
      setRemoteProfiles(profileMap);

      setRemoteState((prev) => {
        const prevAttsByEntry = new Map(
          prev.entries.map((e) => [e.id, e.attachments])
        );

        return {
          currentUserId: authUser.id,
          journals: journalsRes.error
            ? prev.journals
            : (journalsRes.data ?? []).map((j) => ({
                id: j.id as string,
                ownerId: j.owner_id as string,
                title: j.title as string,
                description: (j.description as string) ?? "",
                coverGradient:
                  (j.cover_image as string) ||
                  "linear-gradient(145deg, #474329 0%, #5c5738 55%, #FC75B4 100%)",
                privacy: j.privacy as JournalPrivacy,
                createdAt: j.created_at as string,
                updatedAt: j.updated_at as string,
              })),
          members: membersRes.error
            ? prev.members
            : (membersRes.data ?? []).map((m) => {
                const prof = profileMap[m.user_id as string];
                return {
                  id: m.id as string,
                  journalId: m.journal_id as string,
                  userId: m.user_id as string,
                  displayName: prof?.displayName ?? "Member",
                  email: prof?.email ?? "",
                  role: m.role as JournalRole,
                  joinedAt: m.joined_at as string,
                };
              }),
          invitations: invitationsRes.error
            ? prev.invitations
            : (invitationsRes.data ?? []).map((inv) => ({
                id: inv.id as string,
                journalId: inv.journal_id as string,
                email: inv.email as string,
                invitedBy: inv.invited_by as string,
                role: inv.role as Exclude<JournalRole, "owner">,
                status: inv.accepted_at ? "accepted" : "pending",
                createdAt: inv.created_at as string,
                expiresAt: inv.expires_at as string,
              })),
          days: daysRes.error
            ? prev.days
            : (daysRes.data ?? []).map((d) => ({
                id: d.id as string,
                journalId: d.journal_id as string,
                date: d.date as string,
                dayNumber: d.day_number as number,
                title: (d.title as string) ?? "",
                summary: (d.summary as string) ?? "",
                createdAt: d.created_at as string,
              })),
          entries: entriesRes.error
            ? prev.entries
            : (entriesRes.data ?? []).map((e) => ({
                id: e.id as string,
                journalId: e.journal_id as string,
                dayId: e.day_id as string,
                authorId: e.author_id as string,
                type: e.type as JournalEntry["type"],
                title: (e.title as string) ?? "",
                body: (e.body as string) ?? "",
                attachments: prevAttsByEntry.get(e.id as string) ?? [],
                createdAt: e.created_at as string,
                updatedAt: e.updated_at as string,
              })),
        };
      });

      setLoadedRemoteUserId(authUser.id);
      lastRemoteFetchRef.current = Date.now();

      // Phase 2: Fetch attachment metadata first (tiny payload), then fetch
      // media `path` payloads in small batches so large base64 images/VNs
      // never hit PostgREST timeouts or mobile response limits.
      const metaRes = await supabase
        .from("attachments")
        .select("id, entry_id, kind, mime, caption, duration_sec, created_at");

      if (metaRes.error) {
        console.error(
          "Failed to fetch attachment metadata:",
          metaRes.error.message
        );
        return;
      }

      const metaRows = metaRes.data ?? [];
      if (metaRows.length === 0) return;

      const metaById = new Map(
        metaRows.map((a) => [a.id as string, a])
      );
      const pathById = new Map<string, string>();

      const applyLoadedAttachments = () => {
        const attsByEntry = new Map<string, Attachment[]>();
        for (const a of metaRows) {
          const attId = a.id as string;
          const url = pathById.get(attId);
          if (!url) continue;
          const list = attsByEntry.get(a.entry_id as string) ?? [];
          list.push({
            id: attId,
            entryId: a.entry_id as string,
            kind: a.kind as "photo" | "voice",
            url,
            mime: a.mime as string,
            caption: (a.caption as string | null) ?? undefined,
            durationSec: (a.duration_sec as number | null) ?? undefined,
            createdAt: a.created_at as string,
          });
          attsByEntry.set(a.entry_id as string, list);
        }

        setRemoteState((prev) => ({
          ...prev,
          entries: prev.entries.map((e) => {
            const loaded = attsByEntry.get(e.id);
            if (!loaded || loaded.length === 0) return e;
            const loadedIds = new Set(loaded.map((l) => l.id));
            const keptExisting = e.attachments.filter(
              (att) => !loadedIds.has(att.id) && metaById.has(att.id)
            );
            return {
              ...e,
              attachments: [...loaded, ...keptExisting],
            };
          }),
        }));
      };

      const ids = metaRows.map((a) => a.id as string);
      const BATCH_SIZE = 2;
      for (let i = 0; i < ids.length; i += BATCH_SIZE) {
        const batchIds = ids.slice(i, i + BATCH_SIZE);
        const batchRes = await supabase
          .from("attachments")
          .select("id, path")
          .in("id", batchIds);

        if (!batchRes.error && batchRes.data) {
          for (const row of batchRes.data) {
            if (row.path) pathById.set(row.id as string, row.path as string);
          }
          applyLoadedAttachments();
        } else {
          // Fallback to 1-by-1 fetch if a batch of 2 is too large
          for (const singleId of batchIds) {
            const singleRes = await supabase
              .from("attachments")
              .select("id, path")
              .eq("id", singleId)
              .maybeSingle();
            if (!singleRes.error && singleRes.data?.path) {
              pathById.set(singleId, singleRes.data.path as string);
              applyLoadedAttachments();
            }
          }
        }
      }
    } catch (err) {
      console.error(
        "Failed to load journal data:",
        err instanceof Error ? err.message : "unknown"
      );
    } finally {
      setLoadedRemoteUserId(authUser.id);
    }
  }, [useRemote, authUser]);

  useEffect(() => {
    if (!useRemote || !authUser) {
      setRemoteState(EMPTY_SUPABASE_STATE);
      setLoadedRemoteUserId(null);
      return;
    }
    void refreshData();
  }, [useRemote, authUser?.id, refreshData]);

  useEffect(() => {
    if (!useRemote || !authUser) return;
    const onFocus = () => {
      if (Date.now() - lastRemoteFetchRef.current > 10_000) {
        void refreshData();
      }
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [useRemote, authUser, refreshData]);

  const state = useRemote ? remoteState : localState;

  const isHydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false
  );

  const isLoading =
    authLoading ||
    !isHydrated ||
    (useRemote && loadedRemoteUserId !== authUser?.id);

  const switchUser = useCallback((userId: string) => {
    writeClientState((prev) => ({ ...prev, currentUserId: userId }));
  }, []);

  const resetDemoData = useCallback(() => {
    cachedState = EMPTY_LOCAL_STATE;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    emitChange();
  }, []);

  const createJournal = useCallback(
    (input: CreateJournalInput): Journal => {
      const now = new Date().toISOString();
      const journalId = makeId("journal");
      const dayId = makeId("day");
      const memberId = makeId("mem");

      if (useRemote && authUser) {
        const myName =
          (authUser.user_metadata?.full_name as string) ||
          authUser.email?.split("@")[0] ||
          "You";

        const newJournal: Journal = {
          id: journalId,
          ownerId: authUser.id,
          title: input.title.trim(),
          description: input.description.trim(),
          coverGradient: input.coverGradient,
          privacy: input.privacy,
          createdAt: now,
          updatedAt: now,
        };

        const ownerMember: JournalMember = {
          id: memberId,
          journalId,
          userId: authUser.id,
          displayName: myName,
          email: authUser.email ?? "",
          role: "owner",
          joinedAt: now,
        };

        const firstDay: JournalDay = {
          id: dayId,
          journalId,
          date: now.slice(0, 10),
          dayNumber: 1,
          title: "Day 01",
          summary: "",
          createdAt: now,
        };

        setRemoteState((prev) => ({
          ...prev,
          journals: [newJournal, ...prev.journals],
          members: [...prev.members, ownerMember],
          days: [...prev.days, firstDay],
        }));

        const supabase = createSupabaseBrowserClient();
        void supabase
          .from("journals")
          .insert({
            id: journalId,
            owner_id: authUser.id,
            title: newJournal.title,
            description: newJournal.description,
            cover_image: newJournal.coverGradient,
            privacy: newJournal.privacy,
          })
          .then(async ({ error }) => {
            if (error) return;
            await supabase.from("journal_members").insert({
              id: memberId,
              journal_id: journalId,
              user_id: authUser.id,
              role: "owner",
            });
            await supabase.from("journal_days").insert({
              id: dayId,
              journal_id: journalId,
              date: firstDay.date,
              day_number: 1,
              title: "Day 01",
              summary: "",
            });
          });

        return newJournal;
      }

      const current = readClientSnapshot();
      const owner = current.currentUserId
        ? { ...GUEST_USER, id: current.currentUserId }
        : GUEST_USER;

      const newJournal: Journal = {
        id: journalId,
        ownerId: owner.id,
        title: input.title.trim(),
        description: input.description.trim(),
        coverGradient: input.coverGradient,
        privacy: input.privacy,
        createdAt: now,
        updatedAt: now,
      };

      const ownerMember: JournalMember = {
        id: memberId,
        journalId,
        userId: owner.id,
        displayName: owner.displayName,
        email: owner.email,
        role: "owner",
        joinedAt: now,
      };

      const firstDay: JournalDay = {
        id: dayId,
        journalId,
        date: now.slice(0, 10),
        dayNumber: 1,
        title: "Day 01",
        summary: "",
        createdAt: now,
      };

      writeClientState((prev) => ({
        ...prev,
        journals: [newJournal, ...prev.journals],
        members: [...prev.members, ownerMember],
        days: [...prev.days, firstDay],
      }));

      return newJournal;
    },
    [useRemote, authUser]
  );

  const updateJournal = useCallback(
    async (
      journalId: string,
      updates: { title: string; description: string }
    ): Promise<boolean> => {
      const title = updates.title.trim();
      const description = updates.description.trim();
      if (!title) return false;
      const now = new Date().toISOString();

      if (useRemote && authUser) {
        const target = remoteState.journals.find((j) => j.id === journalId);
        if (!target || target.ownerId !== authUser.id) return false;

        const supabase = createSupabaseBrowserClient();
        const { error } = await supabase
          .from("journals")
          .update({ title, description, updated_at: now })
          .eq("id", journalId);

        if (error) {
          console.error("Failed to update journal:", error.message);
          return false;
        }

        setRemoteState((prev) => ({
          ...prev,
          journals: prev.journals.map((j) =>
            j.id === journalId
              ? { ...j, title, description, updatedAt: now }
              : j
          ),
        }));
        return true;
      }

      const current = readClientSnapshot();
      const target = current.journals.find((j) => j.id === journalId);
      if (!target || target.ownerId !== current.currentUserId) return false;

      writeClientState((prev) => ({
        ...prev,
        journals: prev.journals.map((j) =>
          j.id === journalId
            ? { ...j, title, description, updatedAt: now }
            : j
        ),
      }));
      return true;
    },
    [useRemote, authUser, remoteState.journals]
  );

  const createDay = useCallback(
    async (input: CreateDayInput): Promise<JournalDay | null> => {
      if (useRemote && authUser) {
        const journal = remoteState.journals.find(
          (j) => j.id === input.journalId
        );
        if (!journal) return null;
        const existingDays = remoteState.days.filter(
          (d) => d.journalId === input.journalId
        );
        const maxDayNumber = existingDays.reduce(
          (max, d) => Math.max(max, d.dayNumber),
          0
        );
        const now = new Date().toISOString();
        const dayId = makeId("day");
        const newDay: JournalDay = {
          id: dayId,
          journalId: input.journalId,
          date: input.date || now.slice(0, 10),
          dayNumber: maxDayNumber + 1,
          title:
            input.title.trim() ||
            `Day ${String(maxDayNumber + 1).padStart(2, "0")}`,
          summary: input.summary.trim(),
          createdAt: now,
        };

        const supabase = createSupabaseBrowserClient();
        const { error } = await supabase.from("journal_days").insert({
          id: dayId,
          journal_id: input.journalId,
          date: newDay.date,
          day_number: newDay.dayNumber,
          title: newDay.title,
          summary: newDay.summary,
        });

        if (error) {
          console.error("Failed to create day:", error.message);
          return null;
        }

        setRemoteState((prev) => ({
          ...prev,
          days: [...prev.days, newDay],
          journals: prev.journals.map((j) =>
            j.id === input.journalId ? { ...j, updatedAt: now } : j
          ),
        }));

        return newDay;
      }

      const current = readClientSnapshot();
      const journal = current.journals.find((j) => j.id === input.journalId);
      if (!journal) return null;

      const existingDays = current.days.filter(
        (d) => d.journalId === input.journalId
      );
      const maxDayNumber = existingDays.reduce(
        (max, d) => Math.max(max, d.dayNumber),
        0
      );
      const now = new Date().toISOString();

      const newDay: JournalDay = {
        id: makeId("day"),
        journalId: input.journalId,
        date: input.date || now.slice(0, 10),
        dayNumber: maxDayNumber + 1,
        title:
          input.title.trim() ||
          `Day ${String(maxDayNumber + 1).padStart(2, "0")}`,
        summary: input.summary.trim(),
        createdAt: now,
      };

      writeClientState((prev) => ({
        ...prev,
        days: [...prev.days, newDay],
        journals: prev.journals.map((j) =>
          j.id === input.journalId ? { ...j, updatedAt: now } : j
        ),
      }));

      return newDay;
    },
    [useRemote, authUser, remoteState.journals, remoteState.days]
  );

  const inviteToJournal = useCallback(
    (
      journalId: string,
      rawEmail: string,
      role: Exclude<JournalRole, "owner">,
      token?: string
    ): { ok: boolean; error?: string; invitation?: JournalInvitation } => {
      const email = rawEmail.trim().toLowerCase();
      if (!email || !email.includes("@")) {
        return { ok: false, error: "Please enter a valid email address." };
      }

      const current = readClientSnapshot();
      const journal = current.journals.find((j) => j.id === journalId);
      if (!journal || journal.ownerId !== current.currentUserId) {
        return {
          ok: false,
          error: "Only the journal owner can send invitations.",
        };
      }

      const alreadyMember = current.members.some(
        (m) => m.journalId === journalId && m.email.toLowerCase() === email
      );
      if (alreadyMember) {
        return {
          ok: false,
          error: "This person is already a member of this journal.",
        };
      }

      const alreadyInvited = current.invitations.some(
        (inv) =>
          inv.journalId === journalId &&
          inv.email.toLowerCase() === email &&
          inv.status === "pending"
      );
      if (alreadyInvited) {
        return {
          ok: false,
          error: "A pending invitation already exists for this email.",
        };
      }

      const now = new Date();
      const expires = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      const invitation: JournalInvitation = {
        id: makeId("inv"),
        journalId,
        email,
        invitedBy: current.currentUserId,
        role,
        token: token || makeId("tok"),
        status: "pending",
        createdAt: now.toISOString(),
        expiresAt: expires.toISOString(),
      };

      writeClientState((prev) => ({
        ...prev,
        invitations: [invitation, ...prev.invitations],
      }));

      return { ok: true, invitation };
    },
    []
  );

  const acceptDemoInvitation = useCallback((invitationId: string) => {
    const current = readClientSnapshot();
    const inv = current.invitations.find((i) => i.id === invitationId);
    if (!inv || inv.status !== "pending") return;

    const now = new Date().toISOString();

    const newMember: JournalMember = {
      id: makeId("mem"),
      journalId: inv.journalId,
      userId: makeId("guest"),
      displayName: inv.email.split("@")[0] || "Invited Friend",
      email: inv.email,
      role: inv.role,
      joinedAt: now,
    };

    writeClientState((prev) => ({
      ...prev,
      invitations: prev.invitations.map((i) =>
        i.id === invitationId ? { ...i, status: "accepted" } : i
      ),
      members: [...prev.members, newMember],
      journals: prev.journals.map((j) =>
        j.id === inv.journalId ? { ...j, privacy: "shared", updatedAt: now } : j
      ),
    }));
  }, []);

  const acceptDemoInvitationByToken = useCallback(
    (token: string): { ok: boolean; journalId?: string; error?: string } => {
      const current = readClientSnapshot();
      const inv = current.invitations.find(
        (i) => i.token === token && i.status === "pending"
      );
      if (!inv) {
        return {
          ok: false,
          error: "This invitation link is invalid or has already been used.",
        };
      }
      if (new Date(inv.expiresAt).getTime() < Date.now()) {
        return { ok: false, error: "This invitation link has expired." };
      }
      acceptDemoInvitation(inv.id);
      return { ok: true, journalId: inv.journalId };
    },
    [acceptDemoInvitation]
  );

  const cancelInvitation = useCallback(
    (invitationId: string) => {
      if (useRemote && authUser) {
        setRemoteState((prev) => ({
          ...prev,
          invitations: prev.invitations.filter((i) => i.id !== invitationId),
        }));
        const supabase = createSupabaseBrowserClient();
        void supabase
          .from("journal_invitations")
          .delete()
          .eq("id", invitationId);
        return;
      }
      writeClientState((prev) => ({
        ...prev,
        invitations: prev.invitations.filter((i) => i.id !== invitationId),
      }));
    },
    [useRemote, authUser]
  );

  const updateMemberRole = useCallback(
    (memberId: string, role: Exclude<JournalRole, "owner">) => {
      writeClientState((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === memberId && m.role !== "owner" ? { ...m, role } : m
        ),
      }));
    },
    []
  );

  const removeMember = useCallback(
    (memberId: string) => {
      if (useRemote && authUser) {
        setRemoteState((prev) => ({
          ...prev,
          members: prev.members.filter((m) => m.id !== memberId),
        }));
        const supabase = createSupabaseBrowserClient();
        void supabase.from("journal_members").delete().eq("id", memberId);
        return;
      }
      writeClientState((prev) => {
        const target = prev.members.find((m) => m.id === memberId);
        if (!target || target.role === "owner") return prev;
        const remaining = prev.members.filter((m) => m.id !== memberId);
        const stillHasOtherMembers = remaining.some(
          (m) => m.journalId === target.journalId && m.role !== "owner"
        );
        return {
          ...prev,
          members: remaining,
          journals: prev.journals.map((j) =>
            j.id === target.journalId && !stillHasOtherMembers
              ? { ...j, privacy: "private" }
              : j
          ),
        };
      });
    },
    [useRemote, authUser]
  );

  const createNote = useCallback((input: CreateNoteInput): JournalEntry | null => {
    const current = readClientSnapshot();
    const journal = current.journals.find((j) => j.id === input.journalId);
    const day = current.days.find(
      (d) => d.id === input.dayId && d.journalId === input.journalId
    );
    if (!journal || !day) return null;

    const isOwner = journal.ownerId === current.currentUserId;
    const isCollaborator = current.members.some(
      (m) =>
        m.journalId === input.journalId &&
        m.userId === current.currentUserId &&
        m.role === "collaborator"
    );
    if (!isOwner && !isCollaborator) return null;

    const now = new Date().toISOString();
    const createdAt = input.createdAt || now;
    const newEntry: JournalEntry = {
      id: makeId("entry"),
      journalId: input.journalId,
      dayId: input.dayId,
      authorId: current.currentUserId,
      type: "note",
      title: input.title.trim() || "Untitled note",
      body: input.body.replace(/\r\n/g, "\n"),
      attachments: [],
      createdAt,
      updatedAt: now,
    };

    writeClientState((prev) => ({
      ...prev,
      entries: [newEntry, ...prev.entries],
      journals: prev.journals.map((j) =>
        j.id === input.journalId ? { ...j, updatedAt: now } : j
      ),
    }));

    return newEntry;
  }, []);

  const updateUnifiedEntry = useCallback(
    async (
      entryId: string,
      input: Omit<CreateUnifiedEntryInput, "entryId" | "journalId" | "dayId">
    ): Promise<boolean> => {
      const voiceList =
        input.voices && input.voices.length > 0
          ? input.voices
          : input.voice
            ? [input.voice]
            : [];
      const hasText = Boolean(input.title?.trim() || input.body?.trim());
      const hasPhotos = input.photos.length > 0;
      const hasVoice = voiceList.length > 0;
      if (!hasText && !hasPhotos && !hasVoice) return false;

      const now = new Date().toISOString();
      const primaryType: JournalEntry["type"] = hasText
        ? "note"
        : hasPhotos
          ? "photo"
          : "voice";

      const attachments: Attachment[] = [
        ...input.photos.map((p) => ({
          id: p.id,
          entryId,
          kind: "photo" as const,
          url: p.url,
          mime: p.mime,
          caption: p.caption?.trim() || undefined,
          createdAt: now,
        })),
        ...voiceList.map((v) => ({
          id: v.id,
          entryId,
          kind: "voice" as const,
          url: v.url,
          mime: v.mime,
          durationSec: v.durationSec,
          createdAt: now,
        })),
      ];

      if (useRemote && authUser) {
        const targetRemote = remoteState.entries.find((e) => e.id === entryId);
        if (!targetRemote) return false;
        const journal = remoteState.journals.find(
          (j) => j.id === targetRemote.journalId
        );
        const isOwner = journal?.ownerId === authUser.id;
        if (targetRemote.authorId !== authUser.id && !isOwner) return false;

        const supabase = createSupabaseBrowserClient();
        const existingById = new Map(
          targetRemote.attachments.map((att) => [att.id, att])
        );
        const nextIds = new Set(attachments.map((att) => att.id));

        const removedIds = targetRemote.attachments
          .filter((att) => !nextIds.has(att.id))
          .map((att) => att.id);
        const addedAttachments = attachments.filter(
          (att) => !existingById.has(att.id)
        );
        const captionUpdates = attachments.filter((att) => {
          const prev = existingById.get(att.id);
          return prev && (prev.caption ?? null) !== (att.caption ?? null);
        });

        const tasks: Array<PromiseLike<{ error: { message: string } | null }>> = [
          supabase
            .from("entries")
            .update({
              type: primaryType,
              title: (input.title ?? "").trim(),
              body: (input.body ?? "").replace(/\r\n/g, "\n"),
              updated_at: now,
            })
            .eq("id", entryId),
        ];

        if (removedIds.length > 0) {
          tasks.push(
            supabase.from("attachments").delete().in("id", removedIds)
          );
        }

        if (addedAttachments.length > 0) {
          tasks.push(
            supabase.from("attachments").insert(
              addedAttachments.map((att) => ({
                id: att.id,
                entry_id: entryId,
                kind: att.kind,
                path: att.url,
                mime: att.mime,
                caption: att.caption ?? null,
                duration_sec: att.durationSec ?? null,
              }))
            )
          );
        }

        for (const att of captionUpdates) {
          tasks.push(
            supabase
              .from("attachments")
              .update({ caption: att.caption ?? null })
              .eq("id", att.id)
          );
        }

        const results = await Promise.all(tasks);
        const failed = results.find((r) => r.error);
        if (failed?.error) {
          console.error("Failed to update entry:", failed.error.message);
          return false;
        }

        setRemoteState((prev) => ({
          ...prev,
          entries: prev.entries.map((e) =>
            e.id === entryId
              ? {
                  ...e,
                  type: primaryType,
                  title: (input.title ?? "").trim(),
                  body: (input.body ?? "").replace(/\r\n/g, "\n"),
                  attachments,
                  updatedAt: now,
                }
              : e
          ),
          journals: prev.journals.map((j) =>
            j.id === targetRemote.journalId ? { ...j, updatedAt: now } : j
          ),
        }));
        return true;
      }

      const current = readClientSnapshot();
      const target = current.entries.find((e) => e.id === entryId);
      if (!target || target.authorId !== current.currentUserId) return false;

      writeClientState((prev) => ({
        ...prev,
        entries: prev.entries.map((e) =>
          e.id === entryId
            ? {
                ...e,
                type: primaryType,
                title: (input.title ?? "").trim(),
                body: (input.body ?? "").replace(/\r\n/g, "\n"),
                attachments,
                updatedAt: now,
              }
            : e
        ),
        journals: prev.journals.map((j) =>
          j.id === target.journalId ? { ...j, updatedAt: now } : j
        ),
      }));
      return true;
    },
    [useRemote, authUser, remoteState.entries]
  );

  const updateNote = useCallback(
    (entryId: string, updates: { title: string; body: string }): boolean => {
      const current = readClientSnapshot();
      const target = current.entries.find((e) => e.id === entryId);
      if (!target || target.type !== "note") return false;
      if (target.authorId !== current.currentUserId) return false;

      const now = new Date().toISOString();
      writeClientState((prev) => ({
        ...prev,
        entries: prev.entries.map((e) =>
          e.id === entryId
            ? {
                ...e,
                title: updates.title.trim() || "Untitled note",
                body: updates.body.replace(/\r\n/g, "\n"),
                updatedAt: now,
              }
            : e
        ),
        journals: prev.journals.map((j) =>
          j.id === target.journalId ? { ...j, updatedAt: now } : j
        ),
      }));
      return true;
    },
    []
  );

  const deleteEntry = useCallback(
    (entryId: string): boolean => {
      if (useRemote && authUser) {
        const target = remoteState.entries.find((e) => e.id === entryId);
        if (!target) return false;
        const journal = remoteState.journals.find(
          (j) => j.id === target.journalId
        );
        const isOwner = journal?.ownerId === authUser.id;
        if (target.authorId !== authUser.id && !isOwner) return false;

        const now = new Date().toISOString();
        setRemoteState((prev) => ({
          ...prev,
          entries: prev.entries.filter((e) => e.id !== entryId),
          journals: prev.journals.map((j) =>
            j.id === target.journalId ? { ...j, updatedAt: now } : j
          ),
        }));
        const supabase = createSupabaseBrowserClient();
        void supabase.from("entries").delete().eq("id", entryId);
        return true;
      }

      const current = readClientSnapshot();
      const target = current.entries.find((e) => e.id === entryId);
      if (!target) return false;
      const journal = current.journals.find((j) => j.id === target.journalId);
      const isOwner = journal?.ownerId === current.currentUserId;
      if (target.authorId !== current.currentUserId && !isOwner) return false;

      const now = new Date().toISOString();
      writeClientState((prev) => ({
        ...prev,
        entries: prev.entries.filter((e) => e.id !== entryId),
        journals: prev.journals.map((j) =>
          j.id === target.journalId ? { ...j, updatedAt: now } : j
        ),
      }));
      return true;
    },
    [useRemote, authUser, remoteState.entries, remoteState.journals]
  );

  const deleteJournal = useCallback(
    (journalId: string): boolean => {
      if (useRemote && authUser) {
        const target = remoteState.journals.find((j) => j.id === journalId);
        if (!target || target.ownerId !== authUser.id) return false;

        setRemoteState((prev) => ({
          ...prev,
          journals: prev.journals.filter((j) => j.id !== journalId),
          days: prev.days.filter((d) => d.journalId !== journalId),
          entries: prev.entries.filter((e) => e.journalId !== journalId),
          members: prev.members.filter((m) => m.journalId !== journalId),
          invitations: prev.invitations.filter(
            (i) => i.journalId !== journalId
          ),
        }));
        const supabase = createSupabaseBrowserClient();
        void supabase.from("journals").delete().eq("id", journalId);
        return true;
      }

      const current = readClientSnapshot();
      const target = current.journals.find((j) => j.id === journalId);
      if (!target || target.ownerId !== current.currentUserId) return false;

      writeClientState((prev) => ({
        ...prev,
        journals: prev.journals.filter((j) => j.id !== journalId),
        days: prev.days.filter((d) => d.journalId !== journalId),
        entries: prev.entries.filter((e) => e.journalId !== journalId),
        members: prev.members.filter((m) => m.journalId !== journalId),
        invitations: prev.invitations.filter((i) => i.journalId !== journalId),
      }));
      return true;
    },
    [useRemote, authUser, remoteState.journals]
  );

  const createPhotoEntry = useCallback(
    (input: CreatePhotoEntryInput): JournalEntry | null => {
      const current = readClientSnapshot();
      const journal = current.journals.find((j) => j.id === input.journalId);
      const day = current.days.find(
        (d) => d.id === input.dayId && d.journalId === input.journalId
      );
      if (!journal || !day || input.attachments.length === 0) return null;

      const isOwner = journal.ownerId === current.currentUserId;
      const isCollaborator = current.members.some(
        (m) =>
          m.journalId === input.journalId &&
          m.userId === current.currentUserId &&
          m.role === "collaborator"
      );
      if (!isOwner && !isCollaborator) return null;

      // Idempotent by entryId so retries never duplicate entries
      const existing = current.entries.find((e) => e.id === input.entryId);
      if (existing) return existing;

      const now = new Date().toISOString();
      const newEntry: JournalEntry = {
        id: input.entryId,
        journalId: input.journalId,
        dayId: input.dayId,
        authorId: current.currentUserId,
        type: "photo",
        title: input.title.trim(),
        body: (input.body ?? "").trim(),
        attachments: input.attachments.map((att) => ({
          id: att.id,
          entryId: input.entryId,
          kind: "photo",
          url: att.url,
          mime: att.mime,
          caption: att.caption?.trim() || undefined,
          createdAt: now,
        })),
        createdAt: now,
        updatedAt: now,
      };

      writeClientState((prev) => ({
        ...prev,
        entries: [newEntry, ...prev.entries],
        journals: prev.journals.map((j) =>
          j.id === input.journalId ? { ...j, updatedAt: now } : j
        ),
      }));

      return newEntry;
    },
    []
  );

  const createVoiceEntry = useCallback(
    (input: CreateVoiceEntryInput): JournalEntry | null => {
      const current = readClientSnapshot();
      const journal = current.journals.find((j) => j.id === input.journalId);
      const day = current.days.find(
        (d) => d.id === input.dayId && d.journalId === input.journalId
      );
      if (!journal || !day || !input.attachment.url) return null;

      const isOwner = journal.ownerId === current.currentUserId;
      const isCollaborator = current.members.some(
        (m) =>
          m.journalId === input.journalId &&
          m.userId === current.currentUserId &&
          m.role === "collaborator"
      );
      if (!isOwner && !isCollaborator) return null;

      const existing = current.entries.find((e) => e.id === input.entryId);
      if (existing) return existing;

      const now = new Date().toISOString();
      const newEntry: JournalEntry = {
        id: input.entryId,
        journalId: input.journalId,
        dayId: input.dayId,
        authorId: current.currentUserId,
        type: "voice",
        title: input.title.trim() || "Voice Note",
        body: (input.body ?? "").trim(),
        attachments: [
          {
            id: input.attachment.id,
            entryId: input.entryId,
            kind: "voice",
            url: input.attachment.url,
            mime: input.attachment.mime,
            durationSec: input.attachment.durationSec,
            createdAt: now,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };

      writeClientState((prev) => ({
        ...prev,
        entries: [newEntry, ...prev.entries],
        journals: prev.journals.map((j) =>
          j.id === input.journalId ? { ...j, updatedAt: now } : j
        ),
      }));

      return newEntry;
    },
    []
  );

  const createUnifiedEntry = useCallback(
    async (input: CreateUnifiedEntryInput): Promise<JournalEntry | null> => {
      const source = useRemote && authUser ? remoteState : readClientSnapshot();
      const activeUserId =
        useRemote && authUser ? authUser.id : source.currentUserId;

      const journal = source.journals.find((j) => j.id === input.journalId);
      const day = source.days.find(
        (d) => d.id === input.dayId && d.journalId === input.journalId
      );
      if (!journal || !day) return null;

      const voiceList =
        input.voices && input.voices.length > 0
          ? input.voices
          : input.voice
            ? [input.voice]
            : [];
      const hasText = Boolean(input.title?.trim() || input.body?.trim());
      const hasPhotos = input.photos.length > 0;
      const hasVoice = voiceList.length > 0;
      if (!hasText && !hasPhotos && !hasVoice) return null;

      const isOwner = journal.ownerId === activeUserId;
      const isCollaborator = source.members.some(
        (m) =>
          m.journalId === input.journalId &&
          m.userId === activeUserId &&
          m.role === "collaborator"
      );
      if (!isOwner && !isCollaborator) return null;

      const existing = source.entries.find((e) => e.id === input.entryId);
      if (existing) return existing;

      const now = new Date().toISOString();
      const primaryType: JournalEntry["type"] = hasText
        ? "note"
        : hasPhotos
          ? "photo"
          : "voice";

      const attachments: Attachment[] = [
        ...input.photos.map((p) => ({
          id: p.id,
          entryId: input.entryId,
          kind: "photo" as const,
          url: p.url,
          mime: p.mime,
          caption: p.caption?.trim() || undefined,
          createdAt: now,
        })),
        ...voiceList.map((v) => ({
          id: v.id,
          entryId: input.entryId,
          kind: "voice" as const,
          url: v.url,
          mime: v.mime,
          durationSec: v.durationSec,
          createdAt: now,
        })),
      ];

      const newEntry: JournalEntry = {
        id: input.entryId,
        journalId: input.journalId,
        dayId: input.dayId,
        authorId: activeUserId,
        type: primaryType,
        title: (input.title ?? "").trim(),
        body: (input.body ?? "").replace(/\r\n/g, "\n"),
        attachments,
        createdAt: now,
        updatedAt: now,
      };

      if (useRemote && authUser) {
        const supabase = createSupabaseBrowserClient();
        const { error: entryError } = await supabase.from("entries").insert({
          id: newEntry.id,
          journal_id: newEntry.journalId,
          day_id: newEntry.dayId,
          author_id: authUser.id,
          type: newEntry.type,
          title: newEntry.title,
          body: newEntry.body,
        });

        if (entryError) {
          console.error("Failed to create entry:", entryError.message);
          return null;
        }

        if (attachments.length > 0) {
          const { error: attError } = await supabase
            .from("attachments")
            .insert(
              attachments.map((att) => ({
                id: att.id,
                entry_id: newEntry.id,
                kind: att.kind,
                path: att.url,
                mime: att.mime,
                caption: att.caption ?? null,
                duration_sec: att.durationSec ?? null,
              }))
            );
          if (attError) {
            console.error("Failed to save attachments:", attError.message);
            return null;
          }
        }

        setRemoteState((prev) => ({
          ...prev,
          entries: [...prev.entries, newEntry],
          journals: prev.journals.map((j) =>
            j.id === input.journalId ? { ...j, updatedAt: now } : j
          ),
        }));

        return newEntry;
      }

      writeClientState((prev) => ({
        ...prev,
        entries: [newEntry, ...prev.entries],
        journals: prev.journals.map((j) =>
          j.id === input.journalId ? { ...j, updatedAt: now } : j
        ),
      }));

      return newEntry;
    },
    [useRemote, authUser, remoteState]
  );

  const updateDisplayName = useCallback(
    async (
      displayName: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const trimmed = displayName.trim();
      if (!trimmed) {
        return { ok: false, error: "Please enter your name." };
      }

      if (!useRemote || !authUser) {
        return {
          ok: false,
          error: "Sign in with an account to update your profile name.",
        };
      }

      const supabase = createSupabaseBrowserClient();
      const { error: authError } = await supabase.auth.updateUser({
        data: { full_name: trimmed },
      });
      if (authError) {
        return { ok: false, error: authError.message };
      }

      const { error: profileError } = await supabase
        .from("profiles")
        .update({ display_name: trimmed })
        .eq("id", authUser.id);
      if (profileError) {
        return { ok: false, error: profileError.message };
      }

      setRemoteProfiles((prev) => ({
        ...prev,
        [authUser.id]: {
          ...(prev[authUser.id] ?? {
            id: authUser.id,
            email: authUser.email ?? "",
            roleLabel: "You",
          }),
          displayName: trimmed,
          initials: trimmed.charAt(0).toUpperCase() || "Y",
        },
      }));

      return { ok: true };
    },
    [useRemote, authUser]
  );

  const value = useMemo<DemoContextValue>(() => {
    const currentUser: DemoUser =
      useRemote && authUser
        ? remoteProfiles[authUser.id] ?? {
            id: authUser.id,
            displayName:
              (authUser.user_metadata?.full_name as string) ||
              authUser.email?.split("@")[0] ||
              "You",
            email: authUser.email ?? "",
            initials: (authUser.email?.[0] ?? "Y").toUpperCase(),
            roleLabel: "You",
          }
        : GUEST_USER;

    const getUserById = (userId: string): DemoUser =>
      (useRemote ? remoteProfiles[userId] : undefined) ?? {
        id: userId,
        displayName: "Member",
        email: "",
        initials: "M",
        roleLabel: "Member",
      };

    const getUserRole = (journalId: string): JournalRole | null => {
      const journal = state.journals.find((j) => j.id === journalId);
      if (!journal) return null;
      if (journal.ownerId === currentUser.id) return "owner";
      const membership = state.members.find(
        (m) => m.journalId === journalId && m.userId === currentUser.id
      );
      return membership ? membership.role : null;
    };

    const canContribute = (journalId: string): boolean => {
      const role = getUserRole(journalId);
      return role === "owner" || role === "collaborator";
    };

    const getAccessibleJournals = (): Journal[] =>
      state.journals.filter((j) => getUserRole(j.id) !== null);

    const getOwnedJournals = (): Journal[] =>
      state.journals.filter((j) => j.ownerId === currentUser.id);

    const getSharedWithMeJournals = (): Journal[] =>
      state.journals.filter((j) => {
        if (j.ownerId === currentUser.id) return false;
        return getUserRole(j.id) !== null;
      });

    const getJournalMemoryCount = (journalId: string): number =>
      state.entries.filter((e) => e.journalId === journalId).length;

    const getJournalDays = (journalId: string) =>
      state.days
        .filter((d) => d.journalId === journalId)
        .sort((a, b) => a.dayNumber - b.dayNumber);

    const getJournalMembers = (journalId: string) =>
      state.members.filter((m) => m.journalId === journalId);

    const getJournalInvitations = (journalId: string) =>
      state.invitations.filter(
        (i) => i.journalId === journalId && i.status === "pending"
      );

    const collectAuthorizedMedia = (
      kind: "photo" | "voice"
    ): AuthorizedMediaItem[] => {
      const accessibleIds = new Set(getAccessibleJournals().map((j) => j.id));
      const items: AuthorizedMediaItem[] = [];

      for (const entry of state.entries) {
        if (!accessibleIds.has(entry.journalId)) continue;
        const journal = state.journals.find((j) => j.id === entry.journalId);
        const day = state.days.find((d) => d.id === entry.dayId);
        if (!journal || !day) continue;

        for (const attachment of entry.attachments) {
          if (attachment.kind !== kind) continue;
          items.push({
            attachment,
            entry,
            journal,
            dayTitle: day.title,
            dayNumber: day.dayNumber,
            dayDate: day.date,
            author: getUserById(entry.authorId),
          });
        }
      }

      return items.sort(
        (a, b) =>
          new Date(b.attachment.createdAt).getTime() -
          new Date(a.attachment.createdAt).getTime()
      );
    };

    return {
      state,
      currentUser,
      users: [],
      isHydrated,
      isLoading,
      switchUser,
      resetDemoData,
      getUserById,
      getUserRole,
      canContribute,
      getAccessibleJournals,
      getOwnedJournals,
      getSharedWithMeJournals,
      getJournalMemoryCount,
      getJournalDays,
      getJournalMembers,
      getJournalInvitations,
      getAuthorizedPhotos: () => collectAuthorizedMedia("photo"),
      getAuthorizedVoiceNotes: () => collectAuthorizedMedia("voice"),
      createJournal,
      updateJournal,
      createDay,
      inviteToJournal,
      acceptDemoInvitation,
      acceptDemoInvitationByToken,
      cancelInvitation,
      updateMemberRole,
      removeMember,
      canManageEntry: (entry: JournalEntry) => {
        const journal = state.journals.find((j) => j.id === entry.journalId);
        if (!journal) return false;
        const role = getUserRole(entry.journalId);
        if (role === "viewer" || role === null) return false;
        return entry.authorId === currentUser.id || journal.ownerId === currentUser.id;
      },
      createNote,
      createPhotoEntry,
      createVoiceEntry,
      createUnifiedEntry,
      updateUnifiedEntry,
      updateNote,
      deleteEntry,
      deleteJournal,
      updateDisplayName,
      refreshData,
    };
  }, [
    state,
    isHydrated,
    isLoading,
    switchUser,
    resetDemoData,
    createJournal,
    updateJournal,
    createDay,
    inviteToJournal,
    acceptDemoInvitation,
    acceptDemoInvitationByToken,
    cancelInvitation,
    updateMemberRole,
    removeMember,
    createNote,
    createPhotoEntry,
    createVoiceEntry,
    createUnifiedEntry,
    updateUnifiedEntry,
    updateNote,
    deleteEntry,
    deleteJournal,
    updateDisplayName,
    refreshData,
  ]);

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo(): DemoContextValue {
  const ctx = useContext(DemoContext);
  if (!ctx) {
    throw new Error("useDemo must be used within a DemoProvider");
  }
  return ctx;
}
