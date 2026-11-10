export interface CommunityMember {
  id: string;
  name: string;
  initials: string;
  role: "admin" | "landlord" | "tenant";
  flat: string;
  avatarBg: string;
  textColor?: string;
}

export interface ChatMessage {
  id: string;
  channelId: string;
  senderId: string;
  senderName: string;
  senderInitials: string;
  senderRole?: "admin" | "landlord" | "tenant";
  senderFlat: string;
  avatarBg: string;
  content: string;
  timestamp: string;
  isSelf?: boolean;
}

export interface CommunityNotice {
  id: string;
  title: string;
  content: string;
  category: "urgent" | "general" | "event";
  isPinned?: boolean;
  postedBy: string;
  postedRole: string;
  postedAt: string;
  createdAt: string;
}

export interface CommunityChannel {
  id: string;
  name: string;
  description: string;
  unreadCount?: number;
}

export const mockCommunityMembers: CommunityMember[] = [
  {
    id: "m-1",
    name: "Rafiq Hasan",
    initials: "RH",
    role: "tenant",
    flat: "Flat 4B",
    avatarBg: "bg-[#c9d9d1]",
    textColor: "text-[#14231f]",
  },
  {
    id: "m-2",
    name: "Mrs. Sultana",
    initials: "MS",
    role: "admin",
    flat: "Building Admin",
    avatarBg: "bg-[#f1e4c8]",
    textColor: "text-[#7a4e00]",
  },
  {
    id: "m-3",
    name: "Nadia Akter",
    initials: "NA",
    role: "tenant",
    flat: "Flat 2A",
    avatarBg: "bg-[#d6d0e0]",
    textColor: "text-[#14231f]",
  },
  {
    id: "m-4",
    name: "Mr. Karim",
    initials: "MK",
    role: "landlord",
    flat: "Flat 1A",
    avatarBg: "bg-[#dcebe4]",
    textColor: "text-[#0b5a49]",
  },
  {
    id: "m-you",
    name: "You",
    initials: "ME",
    role: "tenant",
    flat: "Flat 3A",
    avatarBg: "bg-[#0e6b57]",
    textColor: "text-white",
  },
];

export const mockChannels: CommunityChannel[] = [
  {
    id: "notices",
    name: "Notices",
    description: "Official announcements from building management",
    unreadCount: 2,
  },
  {
    id: "general",
    name: "General",
    description: "Chat with your neighbors",
  },
  {
    id: "maintenance",
    name: "Maintenance",
    description: "Lift, generator, water pump & common area reports",
  },
  {
    id: "events",
    name: "Events",
    description: "Building meetings, rooftop gatherings, and celebrations",
  },
];

export const initialChatMessages: ChatMessage[] = [
  {
    id: "msg-1",
    channelId: "general",
    senderId: "m-1",
    senderName: "Rafiq Hasan",
    senderInitials: "RH",
    senderFlat: "Flat 4B",
    avatarBg: "bg-[#c9d9d1]",
    content: "Does anyone know when the water supply will be back?",
    timestamp: "10:12 AM",
  },
  {
    id: "msg-2",
    channelId: "general",
    senderId: "m-2",
    senderName: "Mrs. Sultana",
    senderInitials: "MS",
    senderRole: "admin",
    senderFlat: "Building Admin",
    avatarBg: "bg-[#f1e4c8]",
    content: "Tank cleaning is on Saturday, 9 AM to 1 PM. Please store water beforehand.",
    timestamp: "10:15 AM",
  },
  {
    id: "msg-3",
    channelId: "general",
    senderId: "m-3",
    senderName: "Nadia Akter",
    senderInitials: "NA",
    senderFlat: "Flat 2A",
    avatarBg: "bg-[#d6d0e0]",
    content: "Thanks! Will the lift be off during that time too?",
    timestamp: "10:18 AM",
  },
  {
    id: "msg-4",
    channelId: "general",
    senderId: "m-you",
    senderName: "You",
    senderInitials: "ME",
    senderFlat: "Flat 3A",
    avatarBg: "bg-[#0e6b57]",
    content: "I think the lift stays on, only the water is affected.",
    timestamp: "10:20 AM",
    isSelf: true,
  },
  {
    id: "msg-5",
    channelId: "general",
    senderId: "m-4",
    senderName: "Mr. Karim",
    senderInitials: "MK",
    senderRole: "landlord",
    senderFlat: "Flat 1A",
    avatarBg: "bg-[#dcebe4]",
    content: "Correct, the lift stays on. I will confirm with the technician.",
    timestamp: "10:22 AM",
  },
  // Maintenance channel messages
  {
    id: "msg-m1",
    channelId: "maintenance",
    senderId: "m-1",
    senderName: "Rafiq Hasan",
    senderInitials: "RH",
    senderFlat: "Flat 4B",
    avatarBg: "bg-[#c9d9d1]",
    content: "The 3rd floor corridor light is flickering. Can caretaker check?",
    timestamp: "Yesterday",
  },
  {
    id: "msg-m2",
    channelId: "maintenance",
    senderId: "m-2",
    senderName: "Mrs. Sultana",
    senderInitials: "MS",
    senderRole: "admin",
    senderFlat: "Building Admin",
    avatarBg: "bg-[#f1e4c8]",
    content: "Replaced this morning with a new LED tube. Please let me know if any issue.",
    timestamp: "9:00 AM",
  },
  // Events channel messages
  {
    id: "msg-e1",
    channelId: "events",
    senderId: "m-2",
    senderName: "Mrs. Sultana",
    senderInitials: "MS",
    senderRole: "admin",
    senderFlat: "Building Admin",
    avatarBg: "bg-[#f1e4c8]",
    content: "Annual building security and fire safety review meeting scheduled for next Friday at 7:30 PM on the rooftop.",
    timestamp: "Nov 8",
  },
];

export const initialNotices: CommunityNotice[] = [
  {
    id: "not-1",
    title: "Water tank cleaning",
    content: "Saturday, 9 AM to 1 PM. Please store water in advance.",
    category: "urgent",
    isPinned: true,
    postedBy: "Admin",
    postedRole: "Building Admin",
    postedAt: "Today",
    createdAt: "2026-11-10T09:00:00Z",
  },
  {
    id: "not-2",
    title: "Monthly service charge",
    content: "Please pay by the 10th. Receipts are automatically tracked in your tenancy record.",
    category: "general",
    isPinned: false,
    postedBy: "Admin",
    postedRole: "Building Admin",
    postedAt: "2 days ago",
    createdAt: "2026-11-08T10:00:00Z",
  },
];
