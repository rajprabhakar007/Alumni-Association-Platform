import axiosInstance from "./axiosInstance";

export const getChats = async () => {
  const response = await axiosInstance.get("/api/chats");
  return response.data?.chats || [];
};

export const getUnreadMessageCount = async () => {
  const response = await axiosInstance.get("/api/chats/unread-count");
  return Number(response.data?.unreadCount || 0);
};

export const createDirectChat = async (participantId) => {
  const response = await axiosInstance.post("/api/chats", { participantId });
  return response.data?.chat || null;
};

export const getMessages = async (chatId) => {
  const response = await axiosInstance.get(`/api/chats/${chatId}/messages`);
  return response.data?.messages || [];
};

export const sendChatMessage = async (chatId, content) => {
  const response = await axiosInstance.post(`/api/chats/${chatId}/messages`, { content });
  return response.data?.message || null;
};
