import axiosInstance from "./axiosInstance";
import { mentorshipRequests } from "../lib/platformData";

const platformBase = "/api/platform";

const readCollection = (data, key) => {
  if (Array.isArray(data)) return data;
  if (key && Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const withFallback = async (request, fallback, key) => {
  try {
    const response = await request();
    const collection = readCollection(response.data, key);
    return collection.length ? collection : fallback;
  } catch {
    return fallback;
  }
};

const normalizeProfile = (profile) => {
  const user = profile.user || {};
  const attachedProfile = profile.profile || profile;
  const latestEducation = attachedProfile.education?.[0] || {};
  const latestExperience = attachedProfile.experience?.[0] || {};
  const name = user.name || profile.name || "EchoAlma Member";

  return {
    id: profile.id || profile._id || user._id,
    name,
    role: user.role || profile.role || "member",
    email: user.email || profile.email || "",
    avatarUrl: user.profilePicture || profile.profilePicture || profile.avatarUrl || "",
    location: profile.location || attachedProfile.location || "",
    bio: profile.bio || attachedProfile.bio || "Profile details are being updated.",
    branch: profile.branch || latestEducation.fieldOfStudy || "",
    batch: profile.batch || latestEducation.endYear || latestEducation.startYear || "",
    industry: profile.industry || latestExperience.company || "",
    company: profile.company || latestExperience.company || "",
    title: profile.title || latestExperience.title || profile.role || "Community member",
    skills: profile.skills || attachedProfile.skills || [],
    interests: profile.skills || attachedProfile.skills || [],
  };
};

const normalizeJob = (job = {}) => ({
  ...job,
  id: job.id || job._id,
  skills: Array.isArray(job.skills) ? job.skills : [],
  applicants: Array.isArray(job.applicants) ? job.applicants : [],
  referralRequests: Array.isArray(job.referralRequests) ? job.referralRequests : [],
  imageUrl: job.imageUrl || "",
});

const normalizeEvent = (event = {}) => ({
  ...event,
  id: event.id || event._id,
  registrations: Array.isArray(event.registrations) ? event.registrations : [],
  imageUrl: event.imageUrl || "",
});

const normalizeDonation = (donation = {}) => ({
  ...donation,
  id: donation.id || donation._id,
  impactAreas: Array.isArray(donation.impactAreas) ? donation.impactAreas : [],
  contributions: Array.isArray(donation.contributions) ? donation.contributions : [],
  imageUrl: donation.imageUrl || "",
  goalAmount: Number(donation.goalAmount || 0),
  raisedAmount: Number(donation.raisedAmount || 0),
  donorCount: Number(donation.donorCount || 0),
});

const normalizeStory = (story = {}) => ({
  ...story,
  id: story.id || story._id,
  storyType: story.storyType || "alumni",
  title: story.title || story.achievementName || "Success story",
  impact: story.impact || "",
  description: story.description || "",
  imageUrl: story.imageUrl || "",
  publishedAt: story.publishedAt || story.createdAt || new Date().toISOString(),
});

export const getDirectory = async (params = {}) => {
  try {
    const response = await axiosInstance.get("/api/users", { params });
    const profiles = readCollection(response.data);
    return profiles.map(normalizeProfile);
  } catch {
    return [];
  }
};

export const getMyProfile = async () => {
  const response = await axiosInstance.get("/api/profiles/me");
  return response.data?.profile || null;
};

export const getProfileByUserId = async (userId) => {
  const response = await axiosInstance.get(`/api/profiles/${userId}`);
  return {
    profile: response.data?.profile || null,
    user: response.data?.user || response.data?.profile?.user || null,
    profileExists: Boolean(response.data?.profileExists),
  };
};

export const saveMyProfile = async (payload) => {
  const response = await axiosInstance.put("/api/profiles", payload);
  return response.data || {};
};

export const uploadProfilePicture = async (file) => {
  const formData = new FormData();
  formData.append("profilePicture", file);
  const response = await axiosInstance.post("/api/profiles/profile-picture", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data?.profilePicture || "";
};

export const uploadCoverPhoto = async (file) => {
  const formData = new FormData();
  formData.append("coverPhoto", file);
  const response = await axiosInstance.post("/api/profiles/cover-photo", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data?.coverPhoto || "";
};

export const uploadResume = async (file) => {
  const formData = new FormData();
  formData.append("resume", file);
  const response = await axiosInstance.post("/api/profiles/resume", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data?.resume || "";
};

export const getJobs = async () => {
  try {
    const response = await axiosInstance.get("/api/jobs");
    return readCollection(response.data, "jobs").map(normalizeJob);
  } catch {
    return [];
  }
};

export const getJobById = async (jobId) => {
  const response = await axiosInstance.get(`/api/jobs/${jobId}`);
  return normalizeJob(response.data?.job || response.data);
};

export const createJob = async (payload) => {
  const response = await axiosInstance.post("/api/jobs", payload);
  return normalizeJob(response.data?.job || response.data);
};

export const updateJob = async (jobId, payload) => {
  const response = await axiosInstance.patch(`/api/jobs/${jobId}`, payload);
  return {
    ...response.data,
    job: normalizeJob(response.data?.job || {}),
  };
};

export const deleteJob = async (jobId) => {
  const response = await axiosInstance.delete(`/api/jobs/${jobId}`);
  return response.data;
};

export const getAppliedJobs = async () => {
  const response = await axiosInstance.get("/api/jobs/applied/me");
  return readCollection(response.data, "jobs").map(normalizeJob);
};

export const getJobApplicants = async (jobId) => {
  const response = await axiosInstance.get(`/api/jobs/${jobId}/applicants`);
  return readCollection(response.data, "applicants");
};

export const applyToJob = async (jobId) => {
  const response = await axiosInstance.post(`/api/jobs/${jobId}/apply`);
  return {
    ...response.data,
    job: normalizeJob(response.data?.job || {}),
  };
};

export const requestJobReferral = async (jobId) => {
  const response = await axiosInstance.post(`/api/jobs/${jobId}/referral`);
  return {
    ...response.data,
    job: normalizeJob(response.data?.job || {}),
  };
};

export const getEvents = async () => {
  try {
    const response = await axiosInstance.get("/api/events");
    return readCollection(response.data, "events").map(normalizeEvent);
  } catch {
    return [];
  }
};

export const getEventById = async (eventId) => {
  const response = await axiosInstance.get(`/api/events/${eventId}`);
  return normalizeEvent(response.data?.event || response.data);
};

export const createEvent = async (payload) => {
  const response = await axiosInstance.post("/api/events", payload);
  return normalizeEvent(response.data?.event || response.data);
};

export const updateEvent = async (eventId, payload) => {
  const response = await axiosInstance.patch(`/api/events/${eventId}`, payload);
  return {
    ...response.data,
    event: normalizeEvent(response.data?.event || {}),
  };
};

export const deleteEvent = async (eventId) => {
  const response = await axiosInstance.delete(`/api/events/${eventId}`);
  return response.data;
};

export const getRegisteredEvents = async () => {
  const response = await axiosInstance.get("/api/events/registered/me");
  return readCollection(response.data, "events").map(normalizeEvent);
};

export const getEventRegistrations = async (eventId) => {
  const response = await axiosInstance.get(`/api/events/${eventId}/registrations`);
  return readCollection(response.data, "registrations");
};

export const registerForEvent = async (eventId) => {
  const response = await axiosInstance.post(`/api/events/${eventId}/registrations`);

  return {
    ...response.data,
    event: normalizeEvent(response.data?.event || {}),
  };
};

export const getDonations = async () => {
  try {
    const response = await axiosInstance.get("/api/donations");
    return readCollection(response.data, "donations").map(normalizeDonation);
  } catch {
    return [];
  }
};

export const getDonationById = async (donationId) => {
  const response = await axiosInstance.get(`/api/donations/${donationId}`);
  return normalizeDonation(response.data?.donation || response.data);
};

export const getMyDonations = async () => {
  const response = await axiosInstance.get("/api/donations/my/contributions");
  return readCollection(response.data, "donations");
};

export const createDonationDetail = async (payload) => {
  const response = await axiosInstance.post("/api/donations", payload);
  return normalizeDonation(response.data?.donation || response.data);
};

export const updateDonationDetail = async (donationId, payload) => {
  const response = await axiosInstance.patch(`/api/donations/${donationId}`, payload);
  return {
    ...response.data,
    donation: normalizeDonation(response.data?.donation || {}),
  };
};

export const deleteDonationDetail = async (donationId) => {
  const response = await axiosInstance.delete(`/api/donations/${donationId}`);
  return response.data;
};

export const getDonationContributions = async (donationId) => {
  const response = await axiosInstance.get(`/api/donations/${donationId}/contributions`);
  return readCollection(response.data, "contributions");
};

export const createDonationOrder = async (donationId, payload) => {
  const response = await axiosInstance.post(`/api/donations/${donationId}/orders`, payload);
  return response.data;
};

export const verifyDonationPayment = async (donationId, payload) => {
  const response = await axiosInstance.post(`/api/donations/${donationId}/verify`, payload);
  return {
    ...response.data,
    donation: normalizeDonation(response.data?.donation || {}),
  };
};

export const getSuccessStories = async (params = {}) => {
  try {
    const response = await axiosInstance.get("/api/stories", { params });
    return readCollection(response.data, "stories").map(normalizeStory);
  } catch {
    return [];
  }
};

export const getSuccessStoryById = async (storyId) => {
  const response = await axiosInstance.get(`/api/stories/${storyId}`);
  return normalizeStory(response.data?.story || response.data);
};

export const createSuccessStory = async (payload) => {
  const isMultipart = payload instanceof FormData;
  const response = await axiosInstance.post("/api/stories", payload, {
    headers: isMultipart ? { "Content-Type": "multipart/form-data" } : undefined,
  });

  return normalizeStory(response.data?.story || response.data);
};

export const getMentorshipRequests = () =>
  withFallback(
    () => axiosInstance.get(`${platformBase}/mentorship`),
    mentorshipRequests,
    "requests",
  );

export const createMentorshipRequest = async (payload) => {
  try {
    const response = await axiosInstance.post(`${platformBase}/mentorship`, payload);
    return response.data?.request || response.data;
  } catch {
    return { ...payload, id: `local-mentor-${Date.now()}`, status: "Open" };
  }
};
