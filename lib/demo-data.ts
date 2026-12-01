import { DemoState, DemoUser } from "./types";
import { createDemoToneDataUri } from "./demo-audio";

export const DEMO_USERS: DemoUser[] = [
  {
    id: "user-maya",
    displayName: "Maya",
    email: "maya@stillmind.demo",
    initials: "M",
    roleLabel: "You",
  },
  {
    id: "user-clara",
    displayName: "Clara",
    email: "clara@stillmind.demo",
    initials: "C",
    roleLabel: "Best Friend",
  },
];

export function createInitialDemoState(): DemoState {
  const voiceMorning =
    typeof window !== "undefined"
      ? createDemoToneDataUri([261.63, 329.63, 392.0], 8)
      : "";
  const voiceTrain =
    typeof window !== "undefined"
      ? createDemoToneDataUri([220.0, 277.18, 329.63], 10)
      : "";
  const voicePersonal =
    typeof window !== "undefined"
      ? createDemoToneDataUri([196.0, 246.94, 293.66], 7)
      : "";
  const voiceSharedClara =
    typeof window !== "undefined"
      ? createDemoToneDataUri([293.66, 369.99, 440.0], 9)
      : "";

  return {
    currentUserId: "user-maya",
    journals: [
      {
        id: "journal-daily-life",
        ownerId: "user-maya",
        title: "Daily Life Journal",
        description:
          "Shared everyday moments, quiet walks, coffee runs, and the small details we never want to forget.",
        coverGradient:
          "linear-gradient(145deg, #474329 0%, #2C4A66 55%, #8C6D53 100%)",
        privacy: "shared",
        createdAt: "2026-11-18T09:00:00.000Z",
        updatedAt: "2026-11-30T19:45:00.000Z",
      },
      {
        id: "journal-personal-maya",
        ownerId: "user-maya",
        title: "Personal Journal",
        description:
          "Private thoughts, late-night reflections, and unfiltered pages kept strictly for myself.",
        coverGradient:
          "linear-gradient(145deg, #101E2E 0%, #1C3147 65%, #34495E 100%)",
        privacy: "private",
        createdAt: "2026-11-15T21:10:00.000Z",
        updatedAt: "2026-11-29T23:15:00.000Z",
      },
      {
        id: "journal-sunday-letters",
        ownerId: "user-clara",
        title: "Sunday Letters & Film",
        description:
          "Weekend rolls, handwritten postcards, and little audio dispatches from Clara.",
        coverGradient:
          "linear-gradient(145deg, #24384D 0%, #3F5E6B 55%, #7C8B7A 100%)",
        privacy: "shared",
        createdAt: "2026-11-10T11:30:00.000Z",
        updatedAt: "2026-11-28T17:20:00.000Z",
      },
      {
        id: "journal-personal-clara",
        ownerId: "user-clara",
        title: "Clara's Quiet Pages",
        description:
          "Clara's private reflections. Never visible to Maya or anyone else.",
        coverGradient:
          "linear-gradient(145deg, #152232 0%, #22384D 100%)",
        privacy: "private",
        createdAt: "2026-11-12T08:00:00.000Z",
        updatedAt: "2026-11-27T22:00:00.000Z",
      },
    ],
    members: [
      {
        id: "mem-1",
        journalId: "journal-daily-life",
        userId: "user-maya",
        displayName: "Maya",
        email: "maya@stillmind.demo",
        role: "owner",
        joinedAt: "2026-11-18T09:00:00.000Z",
      },
      {
        id: "mem-2",
        journalId: "journal-daily-life",
        userId: "user-clara",
        displayName: "Clara",
        email: "clara@stillmind.demo",
        role: "collaborator",
        joinedAt: "2026-11-18T09:15:00.000Z",
      },
      {
        id: "mem-3",
        journalId: "journal-personal-maya",
        userId: "user-maya",
        displayName: "Maya",
        email: "maya@stillmind.demo",
        role: "owner",
        joinedAt: "2026-11-15T21:10:00.000Z",
      },
      {
        id: "mem-4",
        journalId: "journal-sunday-letters",
        userId: "user-clara",
        displayName: "Clara",
        email: "clara@stillmind.demo",
        role: "owner",
        joinedAt: "2026-11-10T11:30:00.000Z",
      },
      {
        id: "mem-5",
        journalId: "journal-sunday-letters",
        userId: "user-maya",
        displayName: "Maya",
        email: "maya@stillmind.demo",
        role: "collaborator",
        joinedAt: "2026-11-11T10:00:00.000Z",
      },
      {
        id: "mem-6",
        journalId: "journal-personal-clara",
        userId: "user-clara",
        displayName: "Clara",
        email: "clara@stillmind.demo",
        role: "owner",
        joinedAt: "2026-11-12T08:00:00.000Z",
      },
    ],
    invitations: [],
    days: [
      {
        id: "day-daily-3",
        journalId: "journal-daily-life",
        date: "2026-11-30",
        dayNumber: 3,
        title: "Late afternoon light on the platform",
        summary: "Train ride home, two espressos, and catching the last amber light.",
        createdAt: "2026-11-30T17:15:00.000Z",
      },
      {
        id: "day-daily-2",
        journalId: "journal-daily-life",
        date: "2026-11-26",
        dayNumber: 2,
        title: "Rain against the bakery window",
        summary: "Cardamom buns, wet coats, and a long walk by the canal.",
        createdAt: "2026-11-26T14:20:00.000Z",
      },
      {
        id: "day-daily-1",
        journalId: "journal-daily-life",
        date: "2026-11-21",
        dayNumber: 1,
        title: "A beautiful beginning",
        summary: "The first day we started keeping everything in one quiet place.",
        createdAt: "2026-11-21T10:00:00.000Z",
      },
      {
        id: "day-personal-1",
        journalId: "journal-personal-maya",
        date: "2026-11-29",
        dayNumber: 1,
        title: "Midnight thoughts before December",
        summary: "Unfinished sentences and a promise to slow down.",
        createdAt: "2026-11-29T23:10:00.000Z",
      },
      {
        id: "day-sunday-1",
        journalId: "journal-sunday-letters",
        date: "2026-11-28",
        dayNumber: 1,
        title: "First roll back from the lab",
        summary: "Warm grain, harbor wind, and a voice note from the pier.",
        createdAt: "2026-11-28T16:45:00.000Z",
      },
      {
        id: "day-clara-private-1",
        journalId: "journal-personal-clara",
        date: "2026-11-27",
        dayNumber: 1,
        title: "Notes for myself",
        summary: "Quiet personal entry.",
        createdAt: "2026-11-27T21:45:00.000Z",
      },
    ],
    entries: [
      {
        id: "entry-1",
        journalId: "journal-daily-life",
        dayId: "day-daily-3",
        authorId: "user-maya",
        type: "note",
        title: "The 5:12 train felt like a film still",
        body: "We barely spoke for the first ten minutes because the whole carriage turned gold as we crossed the bridge.\n\nYou fell asleep against the window with your headphones still on, and I wrote down three things I want us to remember about this autumn before it slips away.",
        attachments: [],
        createdAt: "2026-11-30T18:05:00.000Z",
        updatedAt: "2026-11-30T18:05:00.000Z",
      },
      {
        id: "entry-2",
        journalId: "journal-daily-life",
        dayId: "day-daily-3",
        authorId: "user-clara",
        type: "photo",
        title: "Bridge crossing at dusk",
        body: "Taken through the scratched train glass right before the sun dropped.",
        attachments: [
          {
            id: "att-1",
            entryId: "entry-2",
            kind: "photo",
            url: "/demo/bridge-dusk.jpg",
            mime: "image/jpeg",
            caption: "Gold across the water from carriage 4",
            createdAt: "2026-11-30T18:12:00.000Z",
          },
          {
            id: "att-2",
            entryId: "entry-2",
            kind: "photo",
            url: "/demo/platform-lights.jpg",
            mime: "image/jpeg",
            caption: "Waiting at the last stop",
            createdAt: "2026-11-30T18:14:00.000Z",
          },
        ],
        createdAt: "2026-11-30T18:12:00.000Z",
        updatedAt: "2026-11-30T18:14:00.000Z",
      },
      {
        id: "entry-3",
        journalId: "journal-daily-life",
        dayId: "day-daily-3",
        authorId: "user-clara",
        type: "voice",
        title: "Walk home from the station",
        body: "Recorded while walking under the streetlamps.",
        attachments: [
          {
            id: "att-3",
            entryId: "entry-3",
            kind: "voice",
            url: voiceTrain,
            mime: "audio/wav",
            durationSec: 10,
            createdAt: "2026-11-30T19:40:00.000Z",
          },
        ],
        createdAt: "2026-11-30T19:40:00.000Z",
        updatedAt: "2026-11-30T19:40:00.000Z",
      },
      {
        id: "entry-4",
        journalId: "journal-daily-life",
        dayId: "day-daily-2",
        authorId: "user-clara",
        type: "note",
        title: "Cardamom buns & fogged-up windows",
        body: "We stayed at the corner table for two hours watching people hurry past with umbrellas.\n\nNothing urgent happened, which is exactly why I wanted to write it down.",
        attachments: [],
        createdAt: "2026-11-26T15:10:00.000Z",
        updatedAt: "2026-11-26T15:10:00.000Z",
      },
      {
        id: "entry-5",
        journalId: "journal-daily-life",
        dayId: "day-daily-2",
        authorId: "user-maya",
        type: "photo",
        title: "Canal reflection after rain",
        body: "Still water once the drizzle stopped.",
        attachments: [
          {
            id: "att-4",
            entryId: "entry-5",
            kind: "photo",
            url: "/demo/canal-rain.jpg",
            mime: "image/jpeg",
            caption: "Blue hour along the canal path",
            createdAt: "2026-11-26T16:30:00.000Z",
          },
        ],
        createdAt: "2026-11-26T16:30:00.000Z",
        updatedAt: "2026-11-26T16:30:00.000Z",
      },
      {
        id: "entry-6",
        journalId: "journal-daily-life",
        dayId: "day-daily-1",
        authorId: "user-maya",
        type: "voice",
        title: "First morning voice memo",
        body: "Testing our new shared memory book.",
        attachments: [
          {
            id: "att-5",
            entryId: "entry-6",
            kind: "voice",
            url: voiceMorning,
            mime: "audio/wav",
            durationSec: 8,
            createdAt: "2026-11-21T10:15:00.000Z",
          },
        ],
        createdAt: "2026-11-21T10:15:00.000Z",
        updatedAt: "2026-11-21T10:15:00.000Z",
      },
      {
        id: "entry-7",
        journalId: "journal-personal-maya",
        dayId: "day-personal-1",
        authorId: "user-maya",
        type: "note",
        title: "Things I only say on paper",
        body: "Today felt heavier than I let on. Having a place where I don't have to perform or tidy up my sentences makes breathing easier.\n\nTomorrow I want to wake up early, make tea, and not look at my phone for the first hour.",
        attachments: [],
        createdAt: "2026-11-29T23:12:00.000Z",
        updatedAt: "2026-11-29T23:12:00.000Z",
      },
      {
        id: "entry-8",
        journalId: "journal-personal-maya",
        dayId: "day-personal-1",
        authorId: "user-maya",
        type: "voice",
        title: "Late night check-in",
        body: "Just for me.",
        attachments: [
          {
            id: "att-6",
            entryId: "entry-8",
            kind: "voice",
            url: voicePersonal,
            mime: "audio/wav",
            durationSec: 7,
            createdAt: "2026-11-29T23:15:00.000Z",
          },
        ],
        createdAt: "2026-11-29T23:15:00.000Z",
        updatedAt: "2026-11-29T23:15:00.000Z",
      },
      {
        id: "entry-9",
        journalId: "journal-sunday-letters",
        dayId: "day-sunday-1",
        authorId: "user-clara",
        type: "photo",
        title: "Harbor wind on 35mm",
        body: "First frame of the roll.",
        attachments: [
          {
            id: "att-7",
            entryId: "entry-9",
            kind: "photo",
            url: "/demo/harbor-wind.jpg",
            mime: "image/jpeg",
            caption: "Ferry wake at 4pm",
            createdAt: "2026-11-28T16:50:00.000Z",
          },
        ],
        createdAt: "2026-11-28T16:50:00.000Z",
        updatedAt: "2026-11-28T16:50:00.000Z",
      },
      {
        id: "entry-10",
        journalId: "journal-sunday-letters",
        dayId: "day-sunday-1",
        authorId: "user-clara",
        type: "voice",
        title: "From the wooden pier",
        body: "Seagulls and cold air.",
        attachments: [
          {
            id: "att-8",
            entryId: "entry-10",
            kind: "voice",
            url: voiceSharedClara,
            mime: "audio/wav",
            durationSec: 9,
            createdAt: "2026-11-28T17:15:00.000Z",
          },
        ],
        createdAt: "2026-11-28T17:15:00.000Z",
        updatedAt: "2026-11-28T17:15:00.000Z",
      },
      {
        id: "entry-11",
        journalId: "journal-personal-clara",
        dayId: "day-clara-private-1",
        authorId: "user-clara",
        type: "note",
        title: "Private thought",
        body: "Only Clara can read this.",
        attachments: [],
        createdAt: "2026-11-27T21:50:00.000Z",
        updatedAt: "2026-11-27T21:50:00.000Z",
      },
    ],
  };
}
