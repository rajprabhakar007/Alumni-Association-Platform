import axiosInstance from "./axiosInstance";

const normalizeService = (service = {}) => ({
  title: service.title || "",
  type: service.type || "1:1 Call",
  description: service.description || "",
  durationMinutes: Number(service.durationMinutes || 30),
  price: Number(service.price || 0),
  isActive: service.isActive !== false,
});

const normalizeStats = (stats = {}) => ({
  sessionsBooked: Number(stats.sessionsBooked || 0),
  sessionsCompleted: Number(stats.sessionsCompleted || 0),
  menteeEngagements: Number(stats.menteeEngagements || 0),
  attendanceRate: Number(stats.attendanceRate || 0),
  attendanceSamples: Number(stats.attendanceSamples || 0),
  averageRating: Number(stats.averageRating || 0),
  totalReviews: Number(stats.totalReviews || 0),
});

const normalizeReview = (review = {}) => ({
  ...review,
  id: review.id || review._id,
  reviewerName: review.reviewerName || review.reviewer?.name || "Mentee",
  reviewerAvatarUrl: review.reviewerAvatarUrl || review.reviewer?.profilePicture || "",
  rating: Number(review.rating || 0),
  comment: review.comment || "",
  reviewedAt: review.reviewedAt || review.createdAt || "",
});

export const normalizeSession = (session = {}) => ({
  ...session,
  id: session.id || session._id,
  mentor: session.mentor
    ? {
        ...session.mentor,
        id: session.mentor.id || session.mentor._id,
      }
    : null,
  mentorName: session.mentor
    ? `${session.mentor.firstName || ""} ${session.mentor.lastName || ""}`.trim() || "Mentor"
    : "Mentor",
  mentorProfileSlug: session.mentor?.profileSlug || "",
  menteeName: session.menteeName || session.mentee?.name || "Mentee",
  menteeEmail: session.menteeEmail || session.mentee?.email || "",
  serviceTitle: session.serviceTitle || "Mentorship session",
  serviceType: session.serviceType || "1:1 Call",
  durationMinutes: Number(session.durationMinutes || 0),
  review: session.review ? normalizeReview(session.review) : null,
});

const hasUploadFile = (payload = {}) => Boolean(payload.profileImageFile || payload.coverImageFile);

const buildMentorFormData = (payload = {}) => {
  const formData = new FormData();
  const {
    coverImageFile,
    profileImageFile,
    services,
    socialLinks,
    skills,
    topics,
    languages,
    ...rest
  } = payload;

  Object.entries(rest).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, value);
    }
  });

  formData.append("services", JSON.stringify(services || []));
  formData.append("socialLinks", JSON.stringify(socialLinks || {}));
  formData.append("skills", JSON.stringify(skills || []));
  formData.append("topics", JSON.stringify(topics || []));
  formData.append("languages", JSON.stringify(languages || []));

  if (profileImageFile) {
    formData.append("profileImage", profileImageFile);
  }

  if (coverImageFile) {
    formData.append("coverImage", coverImageFile);
  }

  return formData;
};

export const normalizeMentor = (mentor = null) => {
  if (!mentor) return null;

  const stats = normalizeStats(mentor.stats);

  return {
    ...mentor,
    id: mentor.id || mentor._id,
    topics: Array.isArray(mentor.topics) ? mentor.topics : [],
    skills: Array.isArray(mentor.skills) ? mentor.skills : [],
    languages: Array.isArray(mentor.languages) ? mentor.languages : [],
    services: Array.isArray(mentor.services) ? mentor.services.map(normalizeService) : [],
    socialLinks: mentor.socialLinks || {},
    experienceYears: Number(mentor.experienceYears || 0),
    stats,
    rating: stats.averageRating,
    totalReviews: stats.totalReviews,
  };
};

export const getMyMentorProfile = async () => {
  const response = await axiosInstance.get("/api/mentors/me");

  return {
    ...response.data,
    mentor: normalizeMentor(response.data?.mentor),
    reviews: Array.isArray(response.data?.reviews)
      ? response.data.reviews.map(normalizeReview)
      : [],
  };
};

export const saveMyMentorProfile = async (payload) => {
  const usesMultipart = hasUploadFile(payload);
  const response = await axiosInstance.put(
    "/api/mentors/me",
    usesMultipart ? buildMentorFormData(payload) : payload,
    {
      headers: usesMultipart ? { "Content-Type": "multipart/form-data" } : undefined,
    },
  );

  return {
    ...response.data,
    mentor: normalizeMentor(response.data?.mentor),
    reviews: Array.isArray(response.data?.reviews)
      ? response.data.reviews.map(normalizeReview)
      : [],
  };
};

export const updateMyMentorStatus = async (status) => {
  const response = await axiosInstance.patch("/api/mentors/me/status", { status });

  return {
    ...response.data,
    mentor: normalizeMentor(response.data?.mentor),
    reviews: Array.isArray(response.data?.reviews)
      ? response.data.reviews.map(normalizeReview)
      : [],
  };
};

export const getMyConductedSessions = async () => {
  const response = await axiosInstance.get("/api/mentors/me/sessions");

  return Array.isArray(response.data?.sessions)
    ? response.data.sessions.map(normalizeSession)
    : [];
};

export const getMyMentorshipSessions = async () => {
  const response = await axiosInstance.get("/api/mentors/student/sessions");

  return Array.isArray(response.data?.sessions)
    ? response.data.sessions.map(normalizeSession)
    : [];
};

export const createMentorSessionReview = async (sessionId, payload) => {
  const response = await axiosInstance.post(
    `/api/mentors/student/sessions/${sessionId}/review`,
    payload,
  );

  return {
    ...response.data,
    review: response.data?.review ? normalizeReview(response.data.review) : null,
  };
};

export const getMentors = async (params = {}) => {
  const response = await axiosInstance.get("/api/mentors", { params });
  const mentors = Array.isArray(response.data?.mentors) ? response.data.mentors : [];

  return mentors.map(normalizeMentor);
};

export const getMentorBySlug = async (profileSlug) => {
  const response = await axiosInstance.get(`/api/mentors/${profileSlug}`);

  return {
    ...response.data,
    mentor: normalizeMentor(response.data?.mentor),
    reviews: Array.isArray(response.data?.reviews)
      ? response.data.reviews.map(normalizeReview)
      : [],
  };
};

export const createMentorServiceOrder = async (profileSlug, payload) => {
  const response = await axiosInstance.post(
    `/api/mentors/${profileSlug}/services/orders`,
    payload,
  );

  return {
    ...response.data,
    session: response.data?.session ? normalizeSession(response.data.session) : null,
  };
};

export const verifyMentorServicePayment = async (profileSlug, payload) => {
  const response = await axiosInstance.post(
    `/api/mentors/${profileSlug}/services/verify`,
    payload,
  );

  return {
    ...response.data,
    session: response.data?.session ? normalizeSession(response.data.session) : null,
  };
};
