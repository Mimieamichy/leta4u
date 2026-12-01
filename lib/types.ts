export type JournalPrivacy = "private" | "shared";
export type JournalRole = "owner" | "collaborator" | "viewer";
export type EntryType = "note" | "photo" | "voice";

export interface DemoUser {
  id: string;
  displayName: string;
  email: string;
  initials: string;
  roleLabel: string;
}

export interface JournalMember {
  id: string;
  journalId: string;
  userId: string;
  displayName: string;
  email: string;
  role: JournalRole;
  joinedAt: string;
}

export interface JournalInvitation {
  id: string;
  journalId: string;
  email: string;
  invitedBy: string;
  role: Exclude<JournalRole, "owner">;
  token?: string;
  status: "pending" | "accepted";
  createdAt: string;
  expiresAt: string;
}

export interface Journal {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  coverGradient: string;
  privacy: JournalPrivacy;
  createdAt: string;
  updatedAt: string;
}

export interface JournalDay {
  id: string;
  journalId: string;
  date: string;
  dayNumber: number;
  title: string;
  summary: string;
  createdAt: string;
}

export interface Attachment {
  id: string;
  entryId: string;
  kind: "photo" | "voice";
  url: string;
  mime: string;
  caption?: string;
  durationSec?: number;
  createdAt: string;
}

export interface JournalEntry {
  id: string;
  journalId: string;
  dayId: string;
  authorId: string;
  type: EntryType;
  title: string;
  body: string;
  attachments: Attachment[];
  createdAt: string;
  updatedAt: string;
}

export interface DemoState {
  currentUserId: string;
  journals: Journal[];
  members: JournalMember[];
  invitations: JournalInvitation[];
  days: JournalDay[];
  entries: JournalEntry[];
}
