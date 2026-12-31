
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import {
    Search,
    Plus,
    Send,
    MessageCircle,
    MoreHorizontal,
    Paperclip,
    ArrowLeft,
    Inbox as InboxIcon,
    X,
    Users,
    Loader2,
    RefreshCw,
} from "lucide-react";

import { api } from "../api";

const getId = (user) => user?.id || user?._id || user?.userId || "";

const formatTime = (value) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
    });
};

const formatConversationTime = (value) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    const today = new Date();

    if (date.toDateString() === today.toDateString()) {
        return formatTime(value);
    }

    return date.toLocaleDateString([], {
        day: "numeric",
        month: "short",
    });
};

const Inbox = () => {
    const { currentWorkspace, user } = useSelector(
        (state) => state.workspace
    );

    const currentUserId = getId(user);
    const workspaceId = currentWorkspace?.id;

    const [search, setSearch] = useState("");
    const [selectedConversation, setSelectedConversation] = useState(null);

    const [conversations, setConversations] = useState([]);
    const [messages, setMessages] = useState([]);

    const [message, setMessage] = useState("");

    const [loading, setLoading] = useState(true);
    const [messagesLoading, setMessagesLoading] = useState(false);
    const [sending, setSending] = useState(false);

    const [showNewMessage, setShowNewMessage] = useState(false);
    const [recipientSearch, setRecipientSearch] = useState("");
    const [creatingConversation, setCreatingConversation] = useState(false);

    const [error, setError] = useState("");

    const messagesEndRef = useRef(null);
    const requestIdRef = useRef(0);

    // Workspace users available for direct messaging.
    const workspaceMembers = useMemo(() => {
        if (!currentWorkspace) return [];

        const members = [];

        if (
            currentWorkspace.owner &&
            getId(currentWorkspace.owner) !== currentUserId
        ) {
            members.push(currentWorkspace.owner);
        }

        (currentWorkspace.members || []).forEach((member) => {
            const memberUser = member.user || member;

            const memberId =
                member.userId || getId(memberUser);

            if (
                memberId &&
                memberId !== currentUserId &&
                !members.some((item) => getId(item) === memberId)
            ) {
                members.push({
                    ...memberUser,
                    id: memberId,
                });
            }
        });

        return members;
    }, [currentWorkspace, currentUserId]);

    // Convert backend conversation response into frontend display data.
    const normalizeConversation = useCallback(
        (conversation) => {
            const otherParticipant = (
                conversation.participants || []
            ).find(
                (participant) =>
                    getId(participant) !== currentUserId
            );

            return {
                ...conversation,
                name: otherParticipant?.name || "Unknown user",
                image: otherParticipant?.image || "",
                recipientId: getId(otherParticipant),
                time: formatConversationTime(
                    conversation.lastMessageAt
                ),
                unreadCount: conversation.unreadCount || 0,
            };
        },
        [currentUserId]
    );

    // Fetch conversations.
    const fetchConversations = useCallback(
        async (showLoader = true) => {
            if (!workspaceId || !currentUserId) {
                setConversations([]);
                setLoading(false);
                return;
            }

            if (showLoader) setLoading(true);

            setError("");

            try {
                const data = await api("/inbox/conversations");

                const workspaceConversations = (
                    Array.isArray(data) ? data : []
                )
                    .filter(
                        (conversation) =>
                            conversation.workspaceId === workspaceId
                    )
                    .map(normalizeConversation);

                setConversations(workspaceConversations);
            } catch (err) {
                setError(err.message || "Unable to load conversations.");
                if (showLoader) toast.error(err.message);
            } finally {
                if (showLoader) setLoading(false);
            }
        },
        [workspaceId, currentUserId, normalizeConversation]
    );

    useEffect(() => {
        setSelectedConversation(null);
        setMessages([]);
        setSearch("");
        fetchConversations();
    }, [fetchConversations]);

    // Fetch messages whenever a conversation is selected.
    useEffect(() => {
        if (!selectedConversation?.id) {
            setMessages([]);
            return;
        }

        let cancelled = false;
        const requestId = ++requestIdRef.current;

        const loadMessages = async () => {
            setMessagesLoading(true);

            try {
                const data = await api(
                    `/inbox/conversations/${encodeURIComponent(
                        selectedConversation.id
                    )}/messages`
                );

                if (cancelled || requestId !== requestIdRef.current) return;

                setMessages(Array.isArray(data) ? data : []);

                // Mark this conversation as read.
                await api(
                    `/inbox/conversations/${encodeURIComponent(
                        selectedConversation.id
                    )}/read`,
                    { method: "PATCH" }
                );

                if (cancelled || requestId !== requestIdRef.current) return;

                setConversations((prev) =>
                    prev.map((conversation) =>
                        conversation.id === selectedConversation.id
                            ? { ...conversation, unreadCount: 0 }
                            : conversation
                    )
                );

                setSelectedConversation((prev) =>
                    prev?.id === selectedConversation.id
                        ? { ...prev, unreadCount: 0 }
                        : prev
                );
            } catch (err) {
                if (!cancelled) {
                    toast.error(err.message || "Unable to load messages.");
                }
            } finally {
                if (!cancelled) setMessagesLoading(false);
            }
        };

        loadMessages();

        return () => {
            cancelled = true;
        };
    }, [selectedConversation?.id]);

    // Automatically scroll to the latest message.
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "end",
        });
    }, [messages]);

    // Search conversations.
    const filteredConversations = useMemo(() => {
        const query = search.trim().toLowerCase();

        if (!query) return conversations;

        return conversations.filter((conversation) =>
            conversation.name.toLowerCase().includes(query)
        );
    }, [conversations, search]);

    // Search workspace members for new conversations.
    const filteredMembers = useMemo(() => {
        const query = recipientSearch.trim().toLowerCase();

        return workspaceMembers.filter((member) =>
            (member.name || member.email || "")
                .toLowerCase()
                .includes(query)
        );
    }, [workspaceMembers, recipientSearch]);

    // Create or open an existing conversation.
    const handleNewConversation = async (recipient) => {
        const recipientId = getId(recipient);

        if (!workspaceId || !recipientId || creatingConversation) return;

        setCreatingConversation(true);

        try {
            const data = await api("/inbox/conversations", {
                method: "POST",
                body: {
                    workspaceId,
                    recipientId,
                },
            });

            const conversation = normalizeConversation(data);

            setConversations((prev) => {
                const exists = prev.some(
                    (item) => item.id === conversation.id
                );

                if (exists) {
                    return prev.map((item) =>
                        item.id === conversation.id
                            ? conversation
                            : item
                    );
                }

                return [conversation, ...prev];
            });

            setSelectedConversation(conversation);
            setMessages([]);
            setMessage("");
            setShowNewMessage(false);
            setRecipientSearch("");

        } catch (err) {
            toast.error(err.message || "Unable to start conversation.");
        } finally {
            setCreatingConversation(false);
        }
    };

    // Send and save message.
    const handleSendMessage = async (e) => {
        e.preventDefault();

        const text = message.trim();

        if (!text || !selectedConversation || sending) return;

        setSending(true);

        try {
            const data = await api(
                `/inbox/conversations/${encodeURIComponent(
                    selectedConversation.id
                )}/messages`,
                {
                    method: "POST",
                    body: { text },
                }
            );

            setMessages((prev) => [...prev, data]);

            setConversations((prev) => {
                const updated = prev.map((conversation) =>
                    conversation.id === selectedConversation.id
                        ? {
                              ...conversation,
                              lastMessage: data.text,
                              lastMessageAt: data.createdAt,
                              time: formatConversationTime(data.createdAt),
                          }
                        : conversation
                );

                return updated.sort(
                    (a, b) =>
                        new Date(b.lastMessageAt || 0) -
                        new Date(a.lastMessageAt || 0)
                );
            });

            setSelectedConversation((prev) =>
                prev?.id === selectedConversation.id
                    ? {
                          ...prev,
                          lastMessage: data.text,
                          lastMessageAt: data.createdAt,
                          time: formatConversationTime(data.createdAt),
                      }
                    : prev
            );

            setMessage("");
        } catch (err) {
            toast.error(err.message || "Message could not be sent.");
        } finally {
            setSending(false);
        }
    };

    const activeMessages = messages;

    if (!workspaceId) {
        return (
            <div className="w-full min-h-[400px] flex flex-col items-center justify-center text-center">
                <InboxIcon size={35} className="text-gray-400 mb-4" />
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    No workspace selected
                </h2>
                <p className="text-sm text-gray-500 dark:text-zinc-400 mt-2">
                    Select a workspace to access your inbox.
                </p>
            </div>
        );
    }

    return (
        <div className="w-full h-[calc(100dvh-130px)] min-h-[500px] flex flex-col gap-5">

            {/* Header */}
            <div className="flex items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">
                        Inbox
                    </h1>
                    <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
                        Your personal conversations and messages.
                    </p>
                </div>

                <button
                    onClick={() => setShowNewMessage(true)}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium transition-colors"
                >
                    <Plus size={17} />
                    <span className="hidden sm:inline">New message</span>
                </button>
            </div>

            {/* Inbox Layout */}
            <div className="flex-1 min-h-0 flex overflow-hidden rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">

                {/* Conversation Sidebar */}
                <div
                    className={`w-full md:w-[320px] lg:w-[360px] shrink-0 flex flex-col border-r border-gray-200 dark:border-zinc-800 ${
                        selectedConversation ? "hidden md:flex" : "flex"
                    }`}
                >
                    {/* Search */}
                    <div className="p-4 border-b border-gray-100 dark:border-zinc-800">
                        <div className="relative">
                            <Search
                                size={17}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                            />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search conversations..."
                                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-transparent focus:border-violet-500 outline-none text-sm text-gray-900 dark:text-white placeholder:text-gray-400"
                            />
                        </div>
                    </div>

                    {/* Conversation List */}
                    <div className="flex-1 overflow-y-auto">
                        {loading ? (
                            <div className="h-full flex items-center justify-center">
                                <Loader2 size={23} className="animate-spin text-violet-500" />
                            </div>
                        ) : error && conversations.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center px-6 text-center">
                                <p className="text-sm text-gray-500 dark:text-zinc-400">
                                    {error}
                                </p>
                                <button
                                    onClick={() => fetchConversations()}
                                    className="mt-3 text-sm text-violet-600 dark:text-violet-400 flex items-center gap-2"
                                >
                                    <RefreshCw size={14} />
                                    Try again
                                </button>
                            </div>
                        ) : filteredConversations.length > 0 ? (
                            filteredConversations.map((conversation) => (
                                <button
                                    key={conversation.id}
                                    onClick={() => setSelectedConversation(conversation)}
                                    className={`w-full flex items-center gap-3 p-4 text-left border-b border-gray-100 dark:border-zinc-800/70 transition-colors ${
                                        selectedConversation?.id === conversation.id
                                            ? "bg-violet-50 dark:bg-violet-500/10"
                                            : "hover:bg-gray-50 dark:hover:bg-zinc-800/60"
                                    }`}
                                >
                                    <div className="w-11 h-11 rounded-full bg-violet-100 dark:bg-violet-500/15 flex items-center justify-center text-violet-600 dark:text-violet-400 font-semibold shrink-0 overflow-hidden">
                                        {conversation.image ? (
                                            <img
                                                src={conversation.image}
                                                alt=""
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            conversation.name?.charAt(0)?.toUpperCase()
                                        )}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2">
                                            <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                                                {conversation.name}
                                            </p>
                                            <span className="text-[11px] text-gray-400 shrink-0">
                                                {conversation.time}
                                            </span>
                                        </div>

                                        <div className="flex items-center justify-between gap-2 mt-1">
                                            <p className="text-xs text-gray-500 dark:text-zinc-400 truncate">
                                                {conversation.lastMessage || "Start a conversation"}
                                            </p>

                                            {conversation.unreadCount > 0 && (
                                                <span className="min-w-5 h-5 px-1 rounded-full bg-violet-600 text-white text-[10px] flex items-center justify-center shrink-0">
                                                    {conversation.unreadCount > 99
                                                        ? "99+"
                                                        : conversation.unreadCount}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </button>
                            ))
                        ) : (
                            <div className="h-full min-h-[280px] flex flex-col items-center justify-center px-6 text-center">
                                <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-zinc-800 flex items-center justify-center mb-4">
                                    <InboxIcon size={25} className="text-gray-400" />
                                </div>

                                <h3 className="text-sm font-semibold text-gray-800 dark:text-zinc-200">
                                    {search ? "No conversations found" : "Your inbox is empty"}
                                </h3>

                                <p className="text-xs text-gray-500 dark:text-zinc-400 mt-2 max-w-[220px] leading-relaxed">
                                    {search
                                        ? "Try searching with another name."
                                        : "Start a conversation with someone in your workspace."}
                                </p>

                                {!search && (
                                    <button
                                        onClick={() => setShowNewMessage(true)}
                                        className="mt-4 text-sm font-medium text-violet-600 dark:text-violet-400 hover:underline"
                                    >
                                        Start a conversation
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Chat Area */}
                <div
                    className={`flex-1 min-w-0 flex-col ${
                        selectedConversation ? "flex" : "hidden md:flex"
                    }`}
                >
                    {selectedConversation ? (
                        <>
                            {/* Chat Header */}
                            <div className="h-[72px] shrink-0 px-4 sm:px-6 flex items-center justify-between border-b border-gray-200 dark:border-zinc-800">
                                <div className="flex items-center gap-3 min-w-0">
                                    <button
                                        onClick={() => setSelectedConversation(null)}
                                        className="md:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-500"
                                    >
                                        <ArrowLeft size={19} />
                                    </button>

                                    <div className="w-10 h-10 rounded-full bg-violet-100 dark:bg-violet-500/15 flex items-center justify-center text-violet-600 dark:text-violet-400 font-semibold shrink-0 overflow-hidden">
                                        {selectedConversation.image ? (
                                            <img
                                                src={selectedConversation.image}
                                                alt=""
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            selectedConversation.name?.charAt(0)?.toUpperCase()
                                        )}
                                    </div>

                                    <div className="min-w-0">
                                        <h3 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                                            {selectedConversation.name}
                                        </h3>
                                        <p className="text-xs text-gray-500 dark:text-zinc-400">
                                            Personal conversation
                                        </p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-500"
                                    title="More options"
                                >
                                    <MoreHorizontal size={20} />
                                </button>
                            </div>

                            {/* Messages */}
                            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                                {messagesLoading ? (
                                    <div className="h-full flex items-center justify-center">
                                        <Loader2 size={23} className="animate-spin text-violet-500" />
                                    </div>
                                ) : activeMessages.length > 0 ? (
                                    activeMessages.map((item) => {
                                        const isMine = item.senderId === currentUserId;

                                        return (
                                            <div
                                                key={item.id}
                                                className={`flex ${
                                                    isMine ? "justify-end" : "justify-start"
                                                }`}
                                            >
                                                <div
                                                    className={`max-w-[80%] sm:max-w-[65%] ${
                                                        isMine ? "items-end" : "items-start"
                                                    } flex flex-col`}
                                                >
                                                    <div
                                                        className={`px-4 py-3 rounded-2xl text-sm leading-relaxed break-words whitespace-pre-wrap ${
                                                            isMine
                                                                ? "bg-violet-600 text-white rounded-br-md"
                                                                : "bg-gray-100 dark:bg-zinc-800 text-gray-800 dark:text-zinc-200 rounded-bl-md"
                                                        }`}
                                                    >
                                                        {item.text}
                                                    </div>

                                                    <span className="text-[10px] text-gray-400 mt-1 px-1">
                                                        {formatTime(item.createdAt)}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="h-full flex flex-col items-center justify-center text-center">
                                        <div className="w-14 h-14 rounded-2xl bg-violet-50 dark:bg-violet-500/10 flex items-center justify-center mb-4">
                                            <MessageCircle size={25} className="text-violet-500" />
                                        </div>

                                        <h3 className="text-sm font-semibold text-gray-800 dark:text-zinc-200">
                                            Start the conversation
                                        </h3>

                                        <p className="text-xs text-gray-500 dark:text-zinc-400 mt-2">
                                            Send your first personal message.
                                        </p>
                                    </div>
                                )}

                                <div ref={messagesEndRef} />
                            </div>

                            {/* Message Composer */}
                            <form
                                onSubmit={handleSendMessage}
                                className="p-3 sm:p-4 border-t border-gray-200 dark:border-zinc-800"
                            >
                                <div className="flex items-end gap-2 p-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-800/70 focus-within:border-violet-500 transition-colors">
                                    <button
                                        type="button"
                                        title="Attachments coming soon"
                                        className="p-2 text-gray-400 hover:text-violet-500 transition-colors"
                                    >
                                        <Paperclip size={19} />
                                    </button>

                                    <textarea
                                        value={message}
                                        onChange={(e) => setMessage(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (
                                                e.key === "Enter" &&
                                                !e.shiftKey &&
                                                !e.nativeEvent.isComposing
                                            ) {
                                                e.preventDefault();
                                                handleSendMessage(e);
                                            }
                                        }}
                                        placeholder="Write a message..."
                                        rows={1}
                                        maxLength={5000}
                                        disabled={sending}
                                        className="flex-1 max-h-28 resize-none bg-transparent outline-none text-sm text-gray-900 dark:text-white placeholder:text-gray-400 py-2 disabled:opacity-60"
                                    />

                                    <button
                                        type="submit"
                                        disabled={!message.trim() || sending}
                                        className="p-2.5 rounded-lg bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                    >
                                        {sending ? (
                                            <Loader2 size={17} className="animate-spin" />
                                        ) : (
                                            <Send size={17} />
                                        )}
                                    </button>
                                </div>

                                <p className="text-[10px] text-gray-400 mt-2 px-1">
                                    Press Enter to send · Shift + Enter for a new line
                                </p>
                            </form>
                        </>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                            <div className="w-16 h-16 rounded-2xl bg-violet-50 dark:bg-violet-500/10 flex items-center justify-center mb-5">
                                <MessageCircle size={29} className="text-violet-500" />
                            </div>

                            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                                Your personal inbox
                            </h2>

                            <p className="text-sm text-gray-500 dark:text-zinc-400 mt-2 max-w-sm leading-relaxed">
                                Select a conversation to view messages, or start a new conversation with a team member.
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* New Conversation Modal */}
            {showNewMessage && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) {
                            setShowNewMessage(false);
                        }
                    }}
                >
                    <div className="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
                        <div className="flex items-center justify-between p-5 border-b border-gray-200 dark:border-zinc-800">
                            <div>
                                <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                                    New message
                                </h2>
                                <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">
                                    Choose a workspace member.
                                </p>
                            </div>

                            <button
                                onClick={() => setShowNewMessage(false)}
                                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-500"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="p-4">
                            <div className="relative">
                                <Search
                                    size={17}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                />

                                <input
                                    autoFocus
                                    value={recipientSearch}
                                    onChange={(e) => setRecipientSearch(e.target.value)}
                                    placeholder="Search team members..."
                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 focus:border-violet-500 outline-none text-sm text-gray-900 dark:text-white"
                                />
                            </div>
                        </div>

                        <div className="max-h-[320px] overflow-y-auto px-2 pb-3">
                            {filteredMembers.length > 0 ? (
                                filteredMembers.map((member) => (
                                    <button
                                        key={getId(member)}
                                        disabled={creatingConversation}
                                        onClick={() => handleNewConversation(member)}
                                        className="w-full flex items-center gap-3 p-3 rounded-xl text-left hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50"
                                    >
                                        <div className="w-10 h-10 rounded-full bg-violet-100 dark:bg-violet-500/15 flex items-center justify-center text-violet-600 dark:text-violet-400 font-semibold shrink-0 overflow-hidden">
                                            {member.image ? (
                                                <img
                                                    src={member.image}
                                                    alt=""
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                member.name?.charAt(0)?.toUpperCase() || "U"
                                            )}
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                                {member.name || "Workspace member"}
                                            </p>
                                            <p className="text-xs text-gray-500 dark:text-zinc-400 truncate">
                                                {member.email || "Team member"}
                                            </p>
                                        </div>

                                        {creatingConversation ? (
                                            <Loader2 size={17} className="animate-spin text-violet-500" />
                                        ) : (
                                            <MessageCircle size={17} className="text-gray-400" />
                                        )}
                                    </button>
                                ))
                            ) : (
                                <div className="py-10 text-center">
                                    <Users size={25} className="mx-auto text-gray-400 mb-3" />

                                    <p className="text-sm font-medium text-gray-800 dark:text-zinc-200">
                                        {workspaceMembers.length === 0
                                            ? "No other workspace members"
                                            : "No members found"}
                                    </p>

                                    <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">
                                        {workspaceMembers.length === 0
                                            ? "Invite someone to your workspace to start messaging."
                                            : "Try another search."}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Inbox;
