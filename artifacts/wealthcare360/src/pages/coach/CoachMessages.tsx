import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import CoachLayout from "./CoachLayout";
import { toast } from "sonner";

export default function CoachMessages() {
  const { user, isAuthenticated, loading } = useAuth();
  const [, setLocation] = useLocation();
  const [selectedClientId, setSelectedClientId] = useState<number | null>(null);
  const [messageText, setMessageText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const utils = trpc.useUtils();

  const { data: clients } = trpc.coach.getClients.useQuery(undefined, {
    enabled: isAuthenticated && (user?.role === "coach" || user?.role === "admin"),
  });

  const { data: messages, isLoading: messagesLoading } = trpc.coach.getMessages.useQuery(
    { withUserId: selectedClientId! },
    { enabled: !!selectedClientId && isAuthenticated }
  );

  const sendMessage = trpc.coach.sendMessage.useMutation({
    onSuccess: () => {
      setMessageText("");
      utils.coach.getMessages.invalidate({ withUserId: selectedClientId! });
    },
    onError: () => toast.error("Failed to send message"),
  });

  useEffect(() => {
    if (!loading && (!isAuthenticated || (user && user.role !== "coach" && user.role !== "admin"))) {
      setLocation("/coach-portal");
    }
  }, [user, loading, isAuthenticated, setLocation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const selectedClient = clients?.find((c) => c?.id === selectedClientId);

  return (
    <CoachLayout>
      <div className="flex gap-4 h-[calc(100vh-8rem)]">
        {/* Client list */}
        <div
          className="w-64 flex-shrink-0 rounded-2xl overflow-hidden flex flex-col"
          style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
        >
          <div className="p-4 border-b border-white/5">
            <h2
              className="text-white font-semibold text-sm"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              Messages
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {!clients || clients.length === 0 ? (
              <div className="p-4 text-center">
                <p
                  className="text-white/30 text-xs"
                  style={{ fontFamily: "'DM Sans', sans-serif" }}
                >
                  No clients yet
                </p>
              </div>
            ) : (
              clients.map((client) => (
                <button
                  key={client!.id}
                  onClick={() => setSelectedClientId(client!.id)}
                  className="w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all"
                  style={{
                    background:
                      selectedClientId === client!.id
                        ? "rgba(124,58,237,0.15)"
                        : "transparent",
                    border:
                      selectedClientId === client!.id
                        ? "1px solid rgba(124,58,237,0.3)"
                        : "1px solid transparent",
                  }}
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                    style={{ background: "linear-gradient(135deg, #7C3AED, #4F46E5)" }}
                  >
                    {(client!.name ?? "?")[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div
                      className="text-white text-xs font-medium truncate"
                      style={{ fontFamily: "'DM Sans', sans-serif" }}
                    >
                      {client!.name ?? "Unknown"}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Message thread */}
        <div
          className="flex-1 rounded-2xl flex flex-col overflow-hidden"
          style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
        >
          {!selectedClientId ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <div className="text-4xl mb-4">💬</div>
              <div
                className="text-white/60 text-base font-medium mb-2"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                Select a client to message
              </div>
              <div
                className="text-white/30 text-sm"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
              >
                Choose a client from the left panel to start a conversation.
              </div>
            </div>
          ) : (
            <>
              {/* Thread header */}
              <div
                className="p-4 border-b border-white/5 flex items-center gap-3"
              >
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
                  style={{ background: "linear-gradient(135deg, #7C3AED, #4F46E5)" }}
                >
                  {(selectedClient?.name ?? "?")[0]?.toUpperCase()}
                </div>
                <div>
                  <div
                    className="text-white text-sm font-semibold"
                    style={{ fontFamily: "'DM Sans', sans-serif" }}
                  >
                    {selectedClient?.name ?? "Client"}
                  </div>
                  <div
                    className="text-white/30 text-xs"
                    style={{ fontFamily: "'DM Sans', sans-serif" }}
                  >
                    {selectedClient?.email ?? ""}
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messagesLoading ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="w-6 h-6 rounded-full border-2 border-violet-500/30 border-t-violet-500 animate-spin" />
                  </div>
                ) : !messages || messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center">
                    <div className="text-3xl mb-3">👋</div>
                    <div
                      className="text-white/40 text-sm"
                      style={{ fontFamily: "'DM Sans', sans-serif" }}
                    >
                      No messages yet. Say hello!
                    </div>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMe = msg.senderId === user?.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className="max-w-xs px-4 py-2.5 rounded-2xl text-sm"
                          style={{
                            background: isMe
                              ? "linear-gradient(135deg, #7C3AED, #4F46E5)"
                              : "rgba(255,255,255,0.08)",
                            color: isMe ? "#fff" : "rgba(255,255,255,0.8)",
                            fontFamily: "'DM Sans', sans-serif",
                          }}
                        >
                          {msg.content}
                          <div
                            className="text-xs mt-1 opacity-50"
                            style={{ fontFamily: "'DM Sans', sans-serif" }}
                          >
                            {new Date(msg.createdAt).toLocaleTimeString("en-US", {
                              hour: "numeric",
                              minute: "2-digit",
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="p-4 border-t border-white/5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Type a message..."
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && messageText.trim()) {
                        e.preventDefault();
                        sendMessage.mutate({ receiverId: selectedClientId, content: messageText });
                      }
                    }}
                    className="flex-1 px-4 py-2.5 rounded-xl text-white text-sm outline-none placeholder-white/25"
                    style={{
                      background: "rgba(255,255,255,0.06)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      fontFamily: "'DM Sans', sans-serif",
                    }}
                  />
                  <button
                    onClick={() => {
                      if (messageText.trim()) {
                        sendMessage.mutate({ receiverId: selectedClientId, content: messageText });
                      }
                    }}
                    disabled={!messageText.trim() || sendMessage.isPending}
                    className="w-10 h-10 rounded-xl flex items-center justify-center disabled:opacity-50 transition-all"
                    style={{ background: "linear-gradient(135deg, #7C3AED, #4F46E5)" }}
                  >
                    <span className="text-white text-sm">→</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </CoachLayout>
  );
}
