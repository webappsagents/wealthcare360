/**
 * CoachHub.tsx — WealthCare 360 Life Coach Hub
 * Design: Obsidian Premium Dark, time-aware sky background
 * One unified screen: Video Chat | Live Chat | Schedule | Private Messages
 */

import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useTimeTheme } from "@/contexts/TimeThemeContext";
import AppShell from "@/components/AppShell";
import {
  Video,
  MessageCircle,
  Calendar,
  Mail,
  ChevronLeft,
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  VideoOff,
  Send,
  Plus,
  Clock,
  CheckCircle2,
  Star,
  Lock,
  Paperclip,
  Smile,
  ChevronRight,
  X,
  Check,
  AlertCircle,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";

type Tab = "video" | "chat" | "schedule" | "messages";

interface Message {
  id: string;
  sender: "user" | "coach";
  text: string;
  time: string;
  read: boolean;
}

interface Appointment {
  id: string;
  date: string;
  time: string;
  type: "video" | "phone" | "chat";
  status: "upcoming" | "completed" | "cancelled";
  topic: string;
}

interface PrivateMessage {
  id: string;
  subject: string;
  preview: string;
  from: "user" | "coach";
  time: string;
  read: boolean;
  starred: boolean;
  body: string;
}

const COACH = {
  name: "Dr. Amara Osei",
  title: "Certified Life & Wealth Coach",
  avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=120&h=120&fit=crop&crop=face",
  rating: 4.9,
  sessions: 127,
  specialty: "Financial Wellness & Mindset",
  status: "online",
  nextAvailable: "Today 3:00 PM",
};

const INITIAL_MESSAGES: Message[] = [
  { id: "1", sender: "coach", text: "Good morning Jordan! Ready for your weekly check-in? I reviewed your financial goals — great progress on the emergency fund! 🎉", time: "9:02 AM", read: true },
  { id: "2", sender: "user", text: "Thanks Dr. Osei! I hit 80% this week. Still struggling with the discretionary spending though.", time: "9:15 AM", read: true },
  { id: "3", sender: "coach", text: "That's fantastic progress! Let's talk about the spending patterns in our next session. I have some strategies that work really well for your profile.", time: "9:18 AM", read: true },
  { id: "4", sender: "user", text: "Looking forward to it. Should I bring my bank statements?", time: "9:20 AM", read: true },
  { id: "5", sender: "coach", text: "Yes please! Also, I'd love to review your wellness scores — the cross-dimensional insights are where the real breakthroughs happen. See you Thursday! 💪", time: "9:22 AM", read: true },
];

const APPOINTMENTS: Appointment[] = [
  { id: "1", date: "Thu, Mar 13", time: "10:00 AM", type: "video", status: "upcoming", topic: "Financial Goals Review + Spending Audit" },
  { id: "2", date: "Thu, Mar 20", time: "10:00 AM", type: "video", status: "upcoming", topic: "Q1 Wellness Assessment" },
  { id: "3", date: "Thu, Mar 6", time: "10:00 AM", type: "video", status: "completed", topic: "Emergency Fund Strategy" },
  { id: "4", date: "Thu, Feb 27", time: "10:00 AM", type: "phone", status: "completed", topic: "Career Transition Planning" },
];

const AVAILABLE_SLOTS = [
  { date: "Today", slots: ["3:00 PM", "4:30 PM"] },
  { date: "Tomorrow", slots: ["9:00 AM", "11:00 AM", "2:00 PM"] },
  { date: "Thu Mar 13", slots: ["10:00 AM", "1:00 PM", "3:30 PM"] },
  { date: "Fri Mar 14", slots: ["9:30 AM", "11:30 AM"] },
  { date: "Mon Mar 17", slots: ["10:00 AM", "2:00 PM", "4:00 PM"] },
];

const PRIVATE_MESSAGES: PrivateMessage[] = [
  {
    id: "1",
    subject: "Your Q1 Wellness Report is Ready",
    preview: "I've completed your comprehensive Q1 analysis across all 8 dimensions...",
    from: "coach",
    time: "Yesterday",
    read: false,
    starred: true,
    body: "Hi Jordan,\n\nI've completed your comprehensive Q1 wellness analysis across all 8 dimensions. Your overall score improved by 12 points — this is exceptional progress for a single quarter.\n\nKey highlights:\n• Financial: +18 pts (Emergency Fund at 80%)\n• Physical: +8 pts (Consistent workout streak)\n• Intellectual: +15 pts (3 courses completed)\n\nYour biggest opportunity area is Emotional Wellness. I'd like to dedicate our next session to building a resilience framework that complements your financial discipline.\n\nSee you Thursday!\n\nDr. Amara Osei",
  },
  {
    id: "2",
    subject: "Resource: The Wealth-Wellness Connection",
    preview: "I thought this article would resonate with your journey...",
    from: "coach",
    time: "Mon",
    read: true,
    starred: false,
    body: "Hi Jordan,\n\nI came across this research paper on the correlation between financial stress and physical health outcomes. Given your goals, I think it will provide great context for why we focus on all 8 dimensions together.\n\nLink: [The Wealth-Wellness Connection — Harvard Study 2024]\n\nLet me know your thoughts after reading!\n\nDr. Osei",
  },
  {
    id: "3",
    subject: "Rescheduling Request",
    preview: "Hi Dr. Osei, I need to move our Thursday session...",
    from: "user",
    time: "Sun",
    read: true,
    starred: false,
    body: "Hi Dr. Osei,\n\nI need to reschedule our Thursday session — I have a work conflict that just came up. Would Friday at 10 AM work for you instead?\n\nSorry for the short notice!\n\nJordan",
  },
];

const SESSION_TOPICS = [
  "Financial Goals Review",
  "Spending & Budget Audit",
  "Career & Occupational Wellness",
  "Emotional Resilience",
  "Physical Health Planning",
  "Social Connection Strategy",
  "Spiritual & Purpose Work",
  "Environmental Wellness",
  "General Check-In",
];

export default function CoachHub() {
  const [, navigate] = useLocation();
  const skyTheme = useTimeTheme();
  const { user } = useAuth();
  const userDisplayName = user?.name || "You";
  const [activeTab, setActiveTab] = useState<Tab>("video");

  // Video call state
  const [callState, setCallState] = useState<"idle" | "calling" | "connected">("idle");
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const callTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [callDuration, setCallDuration] = useState(0);

  // Chat state
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [chatInput, setChatInput] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Schedule state
  const [selectedSlot, setSelectedSlot] = useState<{ date: string; time: string } | null>(null);
  const [selectedTopic, setSelectedTopic] = useState(SESSION_TOPICS[0]);
  const [sessionType, setSessionType] = useState<"video" | "phone" | "chat">("video");
  const [bookingStep, setBookingStep] = useState<"pick" | "confirm" | "booked">("pick");

  // Messages state
  const [selectedMessage, setSelectedMessage] = useState<PrivateMessage | null>(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeSubject, setComposeSubject] = useState("");
  const [composeBody, setComposeBody] = useState("");
  const [privateMessages, setPrivateMessages] = useState<PrivateMessage[]>(PRIVATE_MESSAGES);

  useEffect(() => {
    if (callState === "connected") {
      callTimerRef.current = setInterval(() => setCallDuration(d => d + 1), 1000);
    } else {
      if (callTimerRef.current) clearInterval(callTimerRef.current);
      setCallDuration(0);
    }
    return () => { if (callTimerRef.current) clearInterval(callTimerRef.current); };
  }, [callState]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const formatDuration = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  const startCall = () => {
    setCallState("calling");
    setTimeout(() => setCallState("connected"), 2500);
  };

  const endCall = () => {
    setCallState("idle");
    toast.success(`Session ended — ${formatDuration(callDuration)}`);
  };

  const sendMessage = () => {
    if (!chatInput.trim()) return;
    const newMsg: Message = {
      id: Date.now().toString(),
      sender: "user",
      text: chatInput.trim(),
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      read: true,
    };
    setMessages(prev => [...prev, newMsg]);
    setChatInput("");
    // Simulate coach reply
    setTimeout(() => {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        sender: "coach",
        text: "Thanks for sharing that, Jordan. I'll make a note and we can dive deeper in our next session. Keep up the great work! 🌟",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        read: true,
      }]);
    }, 1800);
  };

  const bookAppointment = () => {
    if (!selectedSlot) return;
    setBookingStep("booked");
    toast.success(`Session booked for ${selectedSlot.date} at ${selectedSlot.time}`);
  };

  const sendPrivateMessage = () => {
    if (!composeSubject.trim() || !composeBody.trim()) return;
    const newMsg: PrivateMessage = {
      id: Date.now().toString(),
      subject: composeSubject,
      preview: composeBody.slice(0, 60) + "...",
      from: "user",
      time: "Just now",
      read: true,
      starred: false,
      body: composeBody,
    };
    setPrivateMessages(prev => [newMsg, ...prev]);
    setComposeOpen(false);
    setComposeSubject("");
    setComposeBody("");
    toast.success("Message sent to Dr. Osei");
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "video", label: "Video", icon: <Video size={16} /> },
    { id: "chat", label: "Chat", icon: <MessageCircle size={16} /> },
    { id: "schedule", label: "Schedule", icon: <Calendar size={16} /> },
    { id: "messages", label: "Messages", icon: <Mail size={16} /> },
  ];

  const unreadCount = privateMessages.filter(m => !m.read && m.from === "coach").length;

  return (
    <AppShell>
      <div className="flex flex-col h-full" style={{ background: skyTheme.gradient }}>
        {/* Header */}
        <div className="flex items-center gap-3 px-4 pt-12 pb-3">
          <button
            onClick={() => navigate("/dashboard")}
            className="w-9 h-9 rounded-full flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.12)" }}
          >
            <ChevronLeft size={18} color="white" />
          </button>
          <div className="flex-1">
            <p className="text-white/60 text-xs tracking-widest uppercase">Life Coach</p>
            <h1 className="text-white font-bold text-lg leading-tight">Coach Hub</h1>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full" style={{ background: "rgba(34,197,94,0.2)" }}>
            <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            <span className="text-green-300 text-xs font-medium">Online</span>
          </div>
        </div>

        {/* Coach Card */}
        <div className="mx-4 mb-3 rounded-2xl p-4 flex items-center gap-3" style={{ background: "rgba(255,255,255,0.08)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.12)" }}>
          <div className="relative">
            <img src={COACH.avatar} alt={COACH.name} className="w-14 h-14 rounded-full object-cover border-2 border-white/20" />
            <div className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-green-400 border-2 border-[#020818]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white font-semibold text-sm">{COACH.name}</p>
            <p className="text-white/60 text-xs">{COACH.title}</p>
            <div className="flex items-center gap-2 mt-1">
              <div className="flex items-center gap-0.5">
                <Star size={10} className="text-amber-400 fill-amber-400" />
                <span className="text-amber-300 text-xs font-medium">{COACH.rating}</span>
              </div>
              <span className="text-white/30 text-xs">•</span>
              <span className="text-white/50 text-xs">{COACH.sessions} sessions</span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-white/50 text-xs">Next available</p>
            <p className="text-emerald-300 text-xs font-semibold">{COACH.nextAvailable}</p>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="mx-4 mb-3 flex rounded-xl p-1" style={{ background: "rgba(0,0,0,0.3)" }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all relative"
              style={{
                background: activeTab === tab.id ? "rgba(255,255,255,0.15)" : "transparent",
                color: activeTab === tab.id ? "white" : "rgba(255,255,255,0.45)",
              }}
            >
              {tab.icon}
              {tab.label}
              {tab.id === "messages" && unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] flex items-center justify-center font-bold">
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            {/* ─── VIDEO TAB ─── */}
            {activeTab === "video" && (
              <motion.div
                key="video"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="h-full flex flex-col px-4 pb-4 gap-3"
              >
                {/* Video Frame */}
                <div className="relative rounded-2xl overflow-hidden flex-1 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.5)", minHeight: 200 }}>
                  {callState === "idle" && (
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-white/20">
                        <img src={COACH.avatar} alt={COACH.name} className="w-full h-full object-cover" />
                      </div>
                      <p className="text-white font-semibold">{COACH.name}</p>
                      <p className="text-white/50 text-sm">Tap to start video session</p>
                    </div>
                  )}
                  {callState === "calling" && (
                    <div className="flex flex-col items-center gap-3">
                      <div className="relative">
                        <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-white/20">
                          <img src={COACH.avatar} alt={COACH.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="absolute inset-0 rounded-full border-2 border-emerald-400 animate-ping opacity-50" />
                      </div>
                      <p className="text-white font-semibold">Calling {COACH.name}...</p>
                      <div className="flex gap-1">
                        {[0, 1, 2].map(i => (
                          <motion.div
                            key={i}
                            className="w-2 h-2 rounded-full bg-emerald-400"
                            animate={{ opacity: [0.3, 1, 0.3] }}
                            transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.4 }}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                  {callState === "connected" && (
                    <>
                      {/* Coach video (simulated) */}
                      <img src={COACH.avatar} alt={COACH.name} className="w-full h-full object-cover opacity-80" style={{ filter: "brightness(0.7)" }} />
                      {/* Self view */}
                      <div className="absolute top-3 right-3 w-16 h-20 rounded-xl overflow-hidden border-2 border-white/30" style={{ background: "#1a1a2e" }}>
                        {camOn ? (
                          <div className="w-full h-full flex items-center justify-center" style={{ background: "linear-gradient(135deg, #1e3a5f, #0f2027)" }}>
                            <User size={24} color="rgba(255,255,255,0.4)" />
                          </div>
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gray-800">
                            <VideoOff size={16} color="rgba(255,255,255,0.4)" />
                          </div>
                        )}
                      </div>
                      {/* Duration */}
                      <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full" style={{ background: "rgba(0,0,0,0.5)" }}>
                        <span className="text-white text-xs font-mono">{formatDuration(callDuration)}</span>
                      </div>
                      {/* Live badge */}
                      <div className="absolute bottom-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full" style={{ background: "rgba(239,68,68,0.8)" }}>
                        <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                        <span className="text-white text-xs font-semibold">LIVE</span>
                      </div>
                    </>
                  )}
                </div>

                {/* Call Controls */}
                {callState === "connected" ? (
                  <div className="flex items-center justify-center gap-4">
                    <button
                      onClick={() => setMicOn(v => !v)}
                      className="w-12 h-12 rounded-full flex items-center justify-center transition-all"
                      style={{ background: micOn ? "rgba(255,255,255,0.15)" : "rgba(239,68,68,0.8)" }}
                    >
                      {micOn ? <Mic size={20} color="white" /> : <MicOff size={20} color="white" />}
                    </button>
                    <button
                      onClick={endCall}
                      className="w-16 h-16 rounded-full flex items-center justify-center"
                      style={{ background: "rgba(239,68,68,0.9)" }}
                    >
                      <PhoneOff size={24} color="white" />
                    </button>
                    <button
                      onClick={() => setCamOn(v => !v)}
                      className="w-12 h-12 rounded-full flex items-center justify-center transition-all"
                      style={{ background: camOn ? "rgba(255,255,255,0.15)" : "rgba(239,68,68,0.8)" }}
                    >
                      {camOn ? <Video size={20} color="white" /> : <VideoOff size={20} color="white" />}
                    </button>
                  </div>
                ) : callState === "calling" ? (
                  <div className="flex justify-center">
                    <button
                      onClick={() => setCallState("idle")}
                      className="w-14 h-14 rounded-full flex items-center justify-center"
                      style={{ background: "rgba(239,68,68,0.9)" }}
                    >
                      <PhoneOff size={22} color="white" />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-3">
                    <button
                      onClick={startCall}
                      className="flex-1 py-3.5 rounded-2xl flex items-center justify-center gap-2 font-semibold text-white"
                      style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}
                    >
                      <Video size={18} />
                      Start Video Session
                    </button>
                    <button
                      onClick={() => { toast.info("Calling Dr. Osei..."); }}
                      className="w-14 rounded-2xl flex items-center justify-center"
                      style={{ background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.15)" }}
                    >
                      <Phone size={18} color="white" />
                    </button>
                  </div>
                )}

                {/* Session Notes */}
                <div className="rounded-xl p-3" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <p className="text-white/50 text-xs mb-1.5 flex items-center gap-1.5">
                    <Lock size={10} />
                    Private session notes
                  </p>
                  <p className="text-white/70 text-xs leading-relaxed">Next session: Financial Goals Review + Spending Audit — Thu Mar 13, 10:00 AM</p>
                </div>
              </motion.div>
            )}

            {/* ─── CHAT TAB ─── */}
            {activeTab === "chat" && (
              <motion.div
                key="chat"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="h-full flex flex-col"
              >
                {/* Messages */}
                <div className="flex-1 overflow-y-auto px-4 pb-2 space-y-3" style={{ maxHeight: "calc(100% - 72px)" }}>
                  <div className="flex justify-center mb-2">
                    <span className="text-white/30 text-xs px-3 py-1 rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>Today</span>
                  </div>
                  {messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"} gap-2`}>
                      {msg.sender === "coach" && (
                        <img src={COACH.avatar} alt="coach" className="w-7 h-7 rounded-full object-cover flex-shrink-0 mt-1" />
                      )}
                      <div
                        className="max-w-[78%] rounded-2xl px-3.5 py-2.5"
                        style={{
                          background: msg.sender === "user"
                            ? "linear-gradient(135deg, #3b82f6, #1d4ed8)"
                            : "rgba(255,255,255,0.12)",
                          borderBottomRightRadius: msg.sender === "user" ? 4 : undefined,
                          borderBottomLeftRadius: msg.sender === "coach" ? 4 : undefined,
                        }}
                      >
                        <p className="text-white text-sm leading-relaxed">{msg.text}</p>
                        <p className="text-white/40 text-[10px] mt-1 text-right">{msg.time}</p>
                      </div>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>

                {/* Input */}
                <div className="px-4 pb-4 pt-2 flex items-center gap-2">
                  <button className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "rgba(255,255,255,0.1)" }}>
                    <Paperclip size={16} color="rgba(255,255,255,0.6)" />
                  </button>
                  <div className="flex-1 flex items-center gap-2 rounded-2xl px-3.5 py-2.5" style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.12)" }}>
                    <input
                      value={chatInput}
                      onChange={e => setChatInput(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && sendMessage()}
                      placeholder="Message Dr. Osei..."
                      className="flex-1 bg-transparent text-white text-sm placeholder-white/30 outline-none"
                    />
                    <Smile size={16} color="rgba(255,255,255,0.4)" />
                  </div>
                  <button
                    onClick={sendMessage}
                    disabled={!chatInput.trim()}
                    className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 transition-all"
                    style={{ background: chatInput.trim() ? "linear-gradient(135deg, #3b82f6, #1d4ed8)" : "rgba(255,255,255,0.1)" }}
                  >
                    <Send size={15} color="white" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* ─── SCHEDULE TAB ─── */}
            {activeTab === "schedule" && (
              <motion.div
                key="schedule"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="h-full overflow-y-auto px-4 pb-4 space-y-4"
              >
                {/* Upcoming */}
                <div>
                  <p className="text-white/50 text-xs tracking-widest uppercase mb-2">Upcoming Sessions</p>
                  {APPOINTMENTS.filter(a => a.status === "upcoming").map(appt => (
                    <div key={appt.id} className="mb-2 rounded-xl p-3.5 flex items-center gap-3" style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.1)" }}>
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(59,130,246,0.2)" }}>
                        {appt.type === "video" ? <Video size={18} color="#60a5fa" /> : <Phone size={18} color="#60a5fa" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-medium truncate">{appt.topic}</p>
                        <p className="text-white/50 text-xs">{appt.date} · {appt.time}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold" style={{ background: "rgba(16,185,129,0.2)", color: "#34d399" }}>Confirmed</span>
                    </div>
                  ))}
                </div>

                {/* Book New */}
                <div>
                  <p className="text-white/50 text-xs tracking-widest uppercase mb-2">Book a Session</p>
                  <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}>
                    {bookingStep === "pick" && (
                      <div className="p-4 space-y-4">
                        {/* Session Type */}
                        <div>
                          <p className="text-white/60 text-xs mb-2">Session Type</p>
                          <div className="flex gap-2">
                            {(["video", "phone", "chat"] as const).map(t => (
                              <button
                                key={t}
                                onClick={() => setSessionType(t)}
                                className="flex-1 py-2 rounded-xl text-xs font-medium capitalize transition-all"
                                style={{
                                  background: sessionType === t ? "rgba(59,130,246,0.3)" : "rgba(255,255,255,0.06)",
                                  color: sessionType === t ? "#93c5fd" : "rgba(255,255,255,0.5)",
                                  border: `1px solid ${sessionType === t ? "rgba(59,130,246,0.5)" : "rgba(255,255,255,0.08)"}`,
                                }}
                              >
                                {t}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Topic */}
                        <div>
                          <p className="text-white/60 text-xs mb-2">Topic</p>
                          <div className="rounded-xl overflow-hidden" style={{ background: "rgba(0,0,0,0.2)" }}>
                            <select
                              value={selectedTopic}
                              onChange={e => setSelectedTopic(e.target.value)}
                              className="w-full bg-transparent text-white text-sm px-3 py-2.5 outline-none"
                            >
                              {SESSION_TOPICS.map(t => <option key={t} value={t} style={{ background: "#1a1a2e" }}>{t}</option>)}
                            </select>
                          </div>
                        </div>

                        {/* Available Slots */}
                        <div>
                          <p className="text-white/60 text-xs mb-2">Available Times</p>
                          {AVAILABLE_SLOTS.map(day => (
                            <div key={day.date} className="mb-3">
                              <p className="text-white/40 text-xs mb-1.5">{day.date}</p>
                              <div className="flex flex-wrap gap-2">
                                {day.slots.map(slot => (
                                  <button
                                    key={slot}
                                    onClick={() => setSelectedSlot({ date: day.date, time: slot })}
                                    className="px-3 py-1.5 rounded-xl text-xs font-medium transition-all"
                                    style={{
                                      background: selectedSlot?.date === day.date && selectedSlot?.time === slot
                                        ? "linear-gradient(135deg, #10b981, #059669)"
                                        : "rgba(255,255,255,0.08)",
                                      color: selectedSlot?.date === day.date && selectedSlot?.time === slot
                                        ? "white"
                                        : "rgba(255,255,255,0.6)",
                                    }}
                                  >
                                    {slot}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>

                        <button
                          onClick={() => selectedSlot && setBookingStep("confirm")}
                          disabled={!selectedSlot}
                          className="w-full py-3.5 rounded-2xl font-semibold text-white text-sm transition-all"
                          style={{ background: selectedSlot ? "linear-gradient(135deg, #10b981, #059669)" : "rgba(255,255,255,0.1)", opacity: selectedSlot ? 1 : 0.5 }}
                        >
                          {selectedSlot ? `Review Booking →` : "Select a Time Slot"}
                        </button>
                      </div>
                    )}

                    {bookingStep === "confirm" && selectedSlot && (
                      <div className="p-4 space-y-4">
                        <p className="text-white font-semibold text-center">Confirm Your Session</p>
                        <div className="space-y-2.5">
                          {[
                            { label: "Coach", value: COACH.name },
                            { label: "Date", value: selectedSlot.date },
                            { label: "Time", value: selectedSlot.time },
                            { label: "Type", value: sessionType.charAt(0).toUpperCase() + sessionType.slice(1) },
                            { label: "Topic", value: selectedTopic },
                          ].map(row => (
                            <div key={row.label} className="flex justify-between items-center">
                              <span className="text-white/50 text-sm">{row.label}</span>
                              <span className="text-white text-sm font-medium">{row.value}</span>
                            </div>
                          ))}
                        </div>
                        <div className="flex gap-2 pt-2">
                          <button
                            onClick={() => setBookingStep("pick")}
                            className="flex-1 py-3 rounded-2xl text-sm font-medium"
                            style={{ background: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.7)" }}
                          >
                            Back
                          </button>
                          <button
                            onClick={bookAppointment}
                            className="flex-1 py-3 rounded-2xl text-sm font-semibold text-white"
                            style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}
                          >
                            Confirm Booking
                          </button>
                        </div>
                      </div>
                    )}

                    {bookingStep === "booked" && selectedSlot && (
                      <div className="p-6 flex flex-col items-center gap-3">
                        <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: "rgba(16,185,129,0.2)" }}>
                          <CheckCircle2 size={28} color="#34d399" />
                        </div>
                        <p className="text-white font-bold text-lg">Session Booked!</p>
                        <p className="text-white/60 text-sm text-center">{selectedSlot.date} at {selectedSlot.time} with {COACH.name}</p>
                        <button
                          onClick={() => { setBookingStep("pick"); setSelectedSlot(null); }}
                          className="mt-2 px-6 py-2.5 rounded-xl text-sm font-medium"
                          style={{ background: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.8)" }}
                        >
                          Book Another
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Past Sessions */}
                <div>
                  <p className="text-white/50 text-xs tracking-widest uppercase mb-2">Past Sessions</p>
                  {APPOINTMENTS.filter(a => a.status === "completed").map(appt => (
                    <div key={appt.id} className="mb-2 rounded-xl p-3 flex items-center gap-3 opacity-60" style={{ background: "rgba(255,255,255,0.05)" }}>
                      <CheckCircle2 size={18} color="#34d399" className="flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-white/80 text-xs font-medium truncate">{appt.topic}</p>
                        <p className="text-white/40 text-xs">{appt.date}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* ─── MESSAGES TAB ─── */}
            {activeTab === "messages" && !selectedMessage && !composeOpen && (
              <motion.div
                key="messages"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="h-full flex flex-col"
              >
                {/* Compose Button */}
                <div className="px-4 pb-3 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Lock size={12} color="rgba(255,255,255,0.4)" />
                    <span className="text-white/40 text-xs">End-to-end encrypted</span>
                  </div>
                  <button
                    onClick={() => setComposeOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-white"
                    style={{ background: "linear-gradient(135deg, #3b82f6, #1d4ed8)" }}
                  >
                    <Plus size={13} />
                    Compose
                  </button>
                </div>

                {/* Message List */}
                <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-2">
                  {privateMessages.map(msg => (
                    <button
                      key={msg.id}
                      onClick={() => {
                        setSelectedMessage(msg);
                        setPrivateMessages(prev => prev.map(m => m.id === msg.id ? { ...m, read: true } : m));
                      }}
                      className="w-full rounded-xl p-3.5 text-left transition-all"
                      style={{
                        background: !msg.read && msg.from === "coach" ? "rgba(59,130,246,0.12)" : "rgba(255,255,255,0.06)",
                        border: `1px solid ${!msg.read && msg.from === "coach" ? "rgba(59,130,246,0.25)" : "rgba(255,255,255,0.08)"}`,
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <div className="relative flex-shrink-0">
                          {msg.from === "coach" ? (
                            <img src={COACH.avatar} alt="coach" className="w-9 h-9 rounded-full object-cover" />
                          ) : (
                            <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold" style={{ background: "linear-gradient(135deg, #3b82f6, #1d4ed8)" }}>J</div>
                          )}
                          {!msg.read && msg.from === "coach" && (
                            <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-blue-400 border border-[#020818]" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-0.5">
                            <p className={`text-sm truncate ${!msg.read && msg.from === "coach" ? "text-white font-semibold" : "text-white/80 font-medium"}`}>
                              {msg.subject}
                            </p>
                            <div className="flex items-center gap-1.5 flex-shrink-0 ml-2">
                              {msg.starred && <Star size={11} className="text-amber-400 fill-amber-400" />}
                              <span className="text-white/30 text-xs">{msg.time}</span>
                            </div>
                          </div>
                          <p className="text-white/40 text-xs truncate">{msg.from === "coach" ? COACH.name : "You"} — {msg.preview}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Message Detail */}
            {activeTab === "messages" && selectedMessage && (
              <motion.div
                key="message-detail"
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                transition={{ duration: 0.2 }}
                className="h-full flex flex-col px-4 pb-4"
              >
                <div className="flex items-center gap-3 mb-4">
                  <button onClick={() => setSelectedMessage(null)} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.1)" }}>
                    <ChevronLeft size={16} color="white" />
                  </button>
                  <p className="text-white font-semibold text-sm flex-1 truncate">{selectedMessage.subject}</p>
                  <button
                    onClick={() => setPrivateMessages(prev => prev.map(m => m.id === selectedMessage.id ? { ...m, starred: !m.starred } : m))}
                  >
                    <Star size={18} className={selectedMessage.starred ? "text-amber-400 fill-amber-400" : "text-white/30"} />
                  </button>
                </div>
                <div className="flex items-center gap-2.5 mb-4 pb-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                  {selectedMessage.from === "coach" ? (
                    <img src={COACH.avatar} alt="coach" className="w-9 h-9 rounded-full object-cover" />
                  ) : (
                    <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm" style={{ background: "linear-gradient(135deg, #3b82f6, #1d4ed8)" }}>{userDisplayName[0]?.toUpperCase() ?? "U"}</div>
                  )}
                  <div>
                    <p className="text-white text-sm font-medium">{selectedMessage.from === "coach" ? COACH.name : userDisplayName}</p>
                    <p className="text-white/40 text-xs">{selectedMessage.time}</p>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto">
                  <p className="text-white/80 text-sm leading-relaxed whitespace-pre-line">{selectedMessage.body}</p>
                </div>
                <button
                  onClick={() => { setSelectedMessage(null); setComposeOpen(true); setComposeSubject(`Re: ${selectedMessage.subject}`); }}
                  className="mt-4 w-full py-3 rounded-2xl font-semibold text-white text-sm"
                  style={{ background: "linear-gradient(135deg, #3b82f6, #1d4ed8)" }}
                >
                  Reply
                </button>
              </motion.div>
            )}

            {/* Compose */}
            {activeTab === "messages" && composeOpen && (
              <motion.div
                key="compose"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 30 }}
                transition={{ duration: 0.2 }}
                className="h-full flex flex-col px-4 pb-4"
              >
                <div className="flex items-center gap-3 mb-4">
                  <button onClick={() => setComposeOpen(false)} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.1)" }}>
                    <X size={16} color="white" />
                  </button>
                  <p className="text-white font-semibold flex-1">New Message</p>
                  <button
                    onClick={sendPrivateMessage}
                    disabled={!composeSubject.trim() || !composeBody.trim()}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white transition-all"
                    style={{ background: composeSubject.trim() && composeBody.trim() ? "linear-gradient(135deg, #3b82f6, #1d4ed8)" : "rgba(255,255,255,0.1)" }}
                  >
                    <Send size={12} />
                    Send
                  </button>
                </div>
                <div className="flex items-center gap-2 mb-3 pb-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                  <span className="text-white/40 text-sm">To:</span>
                  <span className="text-white/80 text-sm">{COACH.name}</span>
                </div>
                <input
                  value={composeSubject}
                  onChange={e => setComposeSubject(e.target.value)}
                  placeholder="Subject"
                  className="w-full bg-transparent text-white text-sm placeholder-white/30 outline-none mb-3 pb-3"
                  style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}
                />
                <textarea
                  value={composeBody}
                  onChange={e => setComposeBody(e.target.value)}
                  placeholder="Write your message to Dr. Osei..."
                  className="flex-1 w-full bg-transparent text-white/80 text-sm placeholder-white/30 outline-none resize-none leading-relaxed"
                />
                <div className="flex items-center gap-1.5 mt-3 pt-3" style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                  <Lock size={10} color="rgba(255,255,255,0.3)" />
                  <span className="text-white/30 text-xs">This message is private and encrypted</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </AppShell>
  );
}
