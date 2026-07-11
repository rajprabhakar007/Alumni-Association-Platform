import { useCallback, useEffect, useMemo, useState } from "react";
import { MessageCircle, Send } from "lucide-react";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { createDirectChat, getChats, getMessages } from "../api/chatApi";
import { getMyConnections } from "../api/connectionApi";
import { getSocket } from "../api/socket";
import AppLayout from "../app_layout";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";

const getUserId = (user) => user?._id || user?.id || "";

const getOtherUser = (connection, currentUserId) => {
  const requester = connection.requester || {};
  const recipient = connection.recipient || {};
  const requesterId = getUserId(requester);

  return requesterId === currentUserId ? recipient : requester;
};

const getChatTitle = (chat, currentUserId) => {
  if (chat?.chatName) return chat.chatName;
  if (chat?.isGroupChat) return "Group chat";

  const otherMember = chat?.members?.find(
    (member) => getUserId(member) !== currentUserId,
  );

  return otherMember?.name || "Direct message";
};

const getChatPartner = (chat, currentUserId) => {
  if (chat?.isGroupChat) return null;

  return (
    chat?.members?.find((member) => getUserId(member) !== currentUserId) ||
    null
  );
};

const getInitials = (name = "User") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

const mergeMessage = (messages, nextMessage) => {
  if (!nextMessage?._id) return messages;
  if (messages.some((message) => message._id === nextMessage._id)) {
    return messages;
  }

  return [...messages, nextMessage];
};

export default function MessagesPage() {
  const { user } = useSelector((state) => state.user);
  const [searchParams] = useSearchParams();
  const currentUserId = getUserId(user);
  const requestedUserId = searchParams.get("user") || "";
  const [conversations, setConversations] = useState([]);
  const [activePartnerId, setActivePartnerId] = useState("");
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const activeConversation = useMemo(
    () =>
      conversations.find(
        (conversation) => conversation.partnerId === activePartnerId,
      ),
    [activePartnerId, conversations],
  );
  const activeConversationIsConnected = Boolean(activeConversation?.isConnected);
  const activeConversationChat = activeConversation?.chat || null;
  const activeConversationChatId = activeConversationChat?._id || "";
  const hasActiveConversation = Boolean(activeConversation);
  const canSendActiveMessage = Boolean(
    activeConversationIsConnected && activeChat?._id && !sending,
  );

  const loadConversations = useCallback(async () => {
    if (!currentUserId) return;

    setLoading(true);
    setError("");

    try {
      const [connections, chats] = await Promise.all([
        getMyConnections(),
        getChats().catch(() => []),
      ]);
      const acceptedConnections = connections.filter(
        (connection) => connection.status === "accepted",
      );
      const connectionByMemberId = new Map();
      const conversationByPartnerId = new Map();

      acceptedConnections.forEach((connection) => {
        const partner = getOtherUser(connection, currentUserId);
        const partnerId = getUserId(partner);

        if (partnerId) {
          connectionByMemberId.set(partnerId, { connection, partner });
        }
      });

      chats.forEach((chat) => {
        const partner = getChatPartner(chat, currentUserId);
        const partnerId = getUserId(partner);
        const activeConnection = connectionByMemberId.get(partnerId);

        if (partnerId) {
          conversationByPartnerId.set(partnerId, {
            connection: activeConnection?.connection || null,
            partner: activeConnection?.partner || partner,
            partnerId,
            chat,
            isConnected: Boolean(activeConnection),
          });
        }
      });

      connectionByMemberId.forEach(({ connection, partner }, partnerId) => {
        if (!conversationByPartnerId.has(partnerId)) {
          conversationByPartnerId.set(partnerId, {
            connection,
            partner,
            partnerId,
            chat: null,
            isConnected: true,
          });
        }
      });

      const nextConversations = Array.from(conversationByPartnerId.values()).sort(
        (first, second) =>
          new Date(second.chat?.updatedAt || second.connection?.updatedAt || 0) -
          new Date(first.chat?.updatedAt || first.connection?.updatedAt || 0),
      );

      setConversations(nextConversations);
      setActivePartnerId((current) => {
        if (requestedUserId && nextConversations.some((item) => item.partnerId === requestedUserId)) {
          return requestedUserId;
        }

        if (current && nextConversations.some((item) => item.partnerId === current)) {
          return current;
        }

        return nextConversations[0]?.partnerId || "";
      });
    } catch (loadError) {
      setError(loadError.response?.data?.message || "Unable to load conversations.");
    } finally {
      setLoading(false);
    }
  }, [currentUserId, requestedUserId]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!activePartnerId) {
      setActiveChat(null);
      setMessages([]);
      return undefined;
    }

    if (!hasActiveConversation) {
      setActiveChat(null);
      setMessages([]);
      return undefined;
    }

    let isMounted = true;
    setLoadingMessages(true);
    setError("");

    const openChat = async () => {
      try {
        let chat = activeConversationChat;

        if (!chat?._id && activeConversationIsConnected) {
          chat = await createDirectChat(activePartnerId);
        }

        if (!isMounted) return;

        if (!chat?._id) {
          setActiveChat(null);
          setMessages([]);
          return;
        }

        setActiveChat(chat);
        setConversations((current) =>
          current.map((conversation) => {
            if (
              conversation.partnerId !== activePartnerId ||
              conversation.chat?._id === chat._id
            ) {
              return conversation;
            }

            return { ...conversation, chat };
          }),
        );

        const data = await getMessages(chat._id);
        if (isMounted) setMessages(data);
      } catch (openError) {
        if (isMounted) {
          setError(openError.response?.data?.message || "Unable to open conversation.");
          setMessages([]);
        }
      } finally {
        if (isMounted) setLoadingMessages(false);
      }
    };

    openChat();

    return () => {
      isMounted = false;
    };
  }, [
    activeConversationChat,
    activeConversationChatId,
    activeConversationIsConnected,
    activePartnerId,
    hasActiveConversation,
  ]);

  useEffect(() => {
    if (!activeChat?._id) return undefined;

    const socket = getSocket();
    socket.emit("chat:join", { chatId: activeChat._id });

    const handleNewMessage = ({ chatId, message }) => {
      if (chatId === activeChat._id) {
        setMessages((current) => mergeMessage(current, message));
      }
    };

    socket.on("message:new", handleNewMessage);

    return () => {
      socket.emit("chat:leave", { chatId: activeChat._id });
      socket.off("message:new", handleNewMessage);
    };
  }, [activeChat?._id]);

  useEffect(() => {
    if (!currentUserId) return undefined;

    const socket = getSocket();
    const handleChatUpdated = ({ chat }) => {
      setConversations((current) =>
        current.map((conversation) => {
          const isSameChat = conversation.chat?._id === chat._id;
          const hasPartner = chat.members?.some(
            (member) => getUserId(member) === conversation.partnerId,
          );

          return isSameChat || hasPartner ? { ...conversation, chat } : conversation;
        }),
      );

      setActiveChat((current) => (current?._id === chat._id ? chat : current));
    };

    socket.on("chat:updated", handleChatUpdated);

    return () => {
      socket.off("chat:updated", handleChatUpdated);
    };
  }, [currentUserId]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const content = draft.trim();

    if (!content || !activeChat?._id || sending) return;

    if (!activeConversationIsConnected) {
      setError("You two are not connected anymore.");
      return;
    }

    setSending(true);
    getSocket().emit(
      "message:send",
      { chatId: activeChat._id, content },
      (response = {}) => {
        setSending(false);

        if (!response.success) {
          setError(response.message || "Message could not be sent.");
          return;
        }

        setDraft("");
        setMessages((current) => mergeMessage(current, response.message));
        setActiveChat(response.chat);
        setConversations((current) =>
          current.map((conversation) =>
            conversation.partnerId === activePartnerId
              ? { ...conversation, chat: response.chat }
              : conversation,
          ),
        );
      },
    );
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <section>
          <p className="text-sm font-medium text-primary">Messages</p>
          <h1 className="mt-2 text-3xl font-bold">Continue alumni and mentorship conversations.</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Your active connections and past conversations stay available in one place.
          </p>
        </section>

        {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <section className="grid min-h-[620px] gap-6 xl:grid-cols-[360px_1fr]">
          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-primary" />
                Conversations
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 p-3">
              {loading ? (
                <p className="p-3 text-sm text-muted-foreground">Loading conversations...</p>
              ) : conversations.length === 0 ? (
                <p className="p-3 text-sm text-muted-foreground">
                  No conversations yet.
                </p>
              ) : (
                conversations.map((conversation) => {
                  const partner = conversation.partner || {};
                  const latestMessage = conversation.chat?.latestMessage?.content;

                  return (
                    <button
                      key={conversation.partnerId}
                      type="button"
                      onClick={() => setActivePartnerId(conversation.partnerId)}
                      className={`w-full rounded-md p-3 text-left transition-colors ${
                        activePartnerId === conversation.partnerId ? "bg-secondary" : "hover:bg-secondary"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarImage src={partner.profilePicture} alt={partner.name} />
                          <AvatarFallback>{getInitials(partner.name)}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h2 className="truncate font-semibold">{partner.name || "User"}</h2>
                            {!conversation.isConnected && (
                              <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                                Not connected
                              </span>
                            )}
                          </div>
                          <p className="truncate text-sm text-muted-foreground">
                            {latestMessage ||
                              (conversation.isConnected ? "Start a conversation" : "No more messages")}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card className="flex overflow-hidden">
            <div className="flex min-h-full w-full flex-col">
              <CardHeader className="border-b">
                <CardTitle>
                  {activeChat
                    ? getChatTitle(activeChat, currentUserId)
                    : activeConversation?.partner?.name || "Select a conversation"}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col p-0">
                <div className="flex-1 space-y-3 overflow-auto p-4">
                  {!loadingMessages && activePartnerId && activeConversation && !activeConversation.isConnected && (
                    <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                      You two are not connected anymore. Past messages are visible, but no more messages can be sent.
                    </div>
                  )}

                  {loadingMessages ? (
                    <p className="text-sm text-muted-foreground">Loading messages...</p>
                  ) : !activePartnerId ? (
                    <p className="text-sm text-muted-foreground">
                      Select a conversation to view your messages.
                    </p>
                  ) : messages.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No messages in this conversation yet.
                    </p>
                  ) : (
                    <>
                      {messages.map((message) => {
                        const isMine = getUserId(message.sender) === currentUserId;

                        return (
                          <div
                            key={message._id}
                            className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`max-w-[75%] rounded-md px-3 py-2 text-sm ${
                                isMine ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"
                              }`}
                            >
                              <p>{message.content}</p>
                              <p className="mt-1 text-xs opacity-70">
                                {message.sender?.name || "Member"} -{" "}
                                {new Date(message.createdAt).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </>
                  )}
                </div>
                <form onSubmit={handleSubmit} className="flex gap-2 border-t p-4">
                  <Input
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder={
                      !activePartnerId
                        ? "Select a conversation first"
                        : activeConversationIsConnected
                        ? "Type a message..."
                        : "You two are not connected anymore"
                    }
                    disabled={!canSendActiveMessage}
                  />
                  <Button type="submit" disabled={!canSendActiveMessage || !draft.trim()}>
                    <Send className="h-4 w-4" />
                    Send
                  </Button>
                </form>
              </CardContent>
            </div>
          </Card>
        </section>
      </div>
    </AppLayout>
  );
}
