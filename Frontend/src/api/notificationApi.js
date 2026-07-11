import axiosInstance from "./axiosInstance";

export const getNotifications = async () => {
  const response = await axiosInstance.get("/api/notifications");
  return {
    notifications: response.data?.notifications || [],
    unreadCount: response.data?.unreadCount || 0,
  };
};

export const getUnreadNotificationCount = async () => {
  const response = await axiosInstance.get("/api/notifications/count");
  return response.data?.unreadCount || 0;
};

export const markNotificationAsRead = async (notificationId) => {
  const response = await axiosInstance.patch(`/api/notifications/${notificationId}/read`);
  return response.data?.notification || null;
};

export const markAllNotificationsAsRead = async () => {
  const response = await axiosInstance.patch("/api/notifications/read-all");
  return response.data;
};
