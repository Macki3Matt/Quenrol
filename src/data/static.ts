import { Bell, Building2, CalendarClock, CheckCircle2, HelpCircle, ShieldCheck, Smartphone, Sparkles } from "lucide-react";

// Replace this placeholder with your real logo path after you add the image file:
// Example: export const LOGO_IMAGE_SRC = "/images/branding/quenrol-logo.png";
export const LOGO_IMAGE_SRC = "/images/branding/Logo.png";

export const USER_CATEGORIES = [
  "Student",
  "Applicant",
  "Parent or Guardian",
  "Visitor",
  "Alumni",
  "Faculty",
  "Staff",
  "Other"
];

export const STUDENT_TYPES = ["Regular Student", "Irregular Student", "Not Applicable"];

export const APP_FEATURES = [
  {
    title: "Remote queueing",
    description: "Join an office queue without standing in a crowded physical line.",
    icon: Smartphone
  },
  {
    title: "Live status",
    description: "See the current serving number, people ahead, and estimated waiting time.",
    icon: CalendarClock
  },
  {
    title: "Early reminders",
    description: "Choose alerts when you are 5, 10, or 20 slots away.",
    icon: Bell
  },
  {
    title: "Staff dashboard",
    description: "Queue officers can call, hold, recall, skip, and manage tickets safely.",
    icon: Building2
  },
  {
    title: "Privacy-safe display",
    description: "Public screens use ticket codes or masked identities instead of full names.",
    icon: ShieldCheck
  },
  {
    title: "Calm experience",
    description: "Minimal screens, gentle animation, clear hierarchy, and undo actions.",
    icon: Sparkles
  }
];

export const DEVELOPERS = [
  {
    name: "Mcbryan C. Matabang",
    role: "Programmer",
    // Put the real image file in public/images/developers, then update this path.
    // Example: "/images/developers/mcbryan.jpg"
    photo: "/images/developers/mcbryan.png"
  },
  {
    name: "Jilian V. Mabuti",
    role: "UI and UX Tester",
    // Example: "/images/developers/jilian.jpg"
    photo: "/images/developers/jilian.png"
  },
  {
    name: "Angel Rose C. Lumanas",
    role: "UI and UX Tester",
    // Example: "/images/developers/angel.jpg"
    photo: "/images/developers/angel.png"
  }
];

export const FAQS = [
  {
    question: "What is Quenrol?",
    answer: "Quenrol is a smart queue management app for enrollment and school office transactions. It helps students and visitors get a digital ticket, track their turn, and receive reminders before being served."
  },
  {
    question: "Can admins and users communicate?",
    answer: "Yes. The floating chat button lets users send questions to queue officers, and admins can respond through the same real-time channel."
  },
  {
    question: "What keeps the queue fair?",
    answer: "The database enforces one active ticket per user per office, while staff can still register walk-ins or apply approved priority rules."
  }
];

export const CALM_TIPS = [
  "Use the main action first: Get Ticket, Confirm Presence, or Call Next.",
  "Disruptive actions show a confirmation or an undo option.",
  "The layout adapts from compact phones to tablets, foldables, and desktop screens."
];

export const EMPTY_ICON = HelpCircle;
export const COMPLETE_ICON = CheckCircle2;
