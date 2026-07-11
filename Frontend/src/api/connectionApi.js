import axiosInstance from "./axiosInstance";

export const getConnectionStatuses = async () => {
  const response = await axiosInstance.get("/api/connections/statuses");
  return response.data?.statuses || {};
};

export const getMyConnections = async () => {
  const response = await axiosInstance.get("/api/connections");
  return response.data?.connections || [];
};

export const sendConnectionRequest = async (userId) => {
  const response = await axiosInstance.post(`/api/connections/${userId}`);
  return response.data?.connection || null;
};

export const removeConnection = async (userId) => {
  const response = await axiosInstance.delete(`/api/connections/${userId}`);
  return response.data;
};

export const acceptConnectionRequest = async (connectionId) => {
  const response = await axiosInstance.patch(`/api/connections/${connectionId}/accept`);
  return response.data?.connection || null;
};

export const rejectConnectionRequest = async (connectionId) => {
  const response = await axiosInstance.patch(`/api/connections/${connectionId}/reject`);
  return response.data?.connection || null;
};
