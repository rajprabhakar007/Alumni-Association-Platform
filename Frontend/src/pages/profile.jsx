import { createElement, useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  Briefcase,
  Calendar,
  Camera,
  Check,
  Code,
  Edit2,
  ExternalLink,
  Eye,
  FileText,
  Folder,
  Github,
  Globe,
  GraduationCap,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Plus,
  Save,
  Share2,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import { useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  getProfileByUserId,
  getMyProfile,
  getAppliedJobs,
  saveMyProfile,
  uploadCoverPhoto,
  uploadProfilePicture,
  uploadResume,
} from "../api/platformApi";
import { getMyConnections } from "../api/connectionApi";
import { getMyMentorProfile, getMyMentorshipSessions } from "../api/mentorApi";
import AppLayout from "../app_layout";
import { fetchUser, updateUser } from "../app/userSlice";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";

const DEFAULT_PROFILE_INFO = {
  name: "EchoAlma Member",
  title: "",
  company: "",
  location: "",
  bio: "",
  email: "",
  phone: "",
  linkedin: "",
  website: "",
  github: "",
  pronouns: "",
  openToWork: false,
  profilePic: "",
  bannerImage: "",
  resumeName: "",
  resumeUrl: "",
};

const DEFAULT_LANGUAGES = [
  { id: "lang-english", name: "English", level: "Professional" },
];

const DEFAULT_CERTIFICATIONS = [];

const makeId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const toDateInput = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
};

const toDisplayDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("default", { month: "short", year: "numeric" });
};

const fileNameFromUrl = (url) => {
  if (!url) return "";
  const lastPart = url.split("/").pop() || "";
  return decodeURIComponent(lastPart.split("?")[0]) || "Uploaded file";
};

const storageKey = (userId) => `almaconnect-profile-extras-${userId || "guest"}`;

const getStoredExtras = (userId) => {
  try {
    return JSON.parse(localStorage.getItem(storageKey(userId)) || "{}");
  } catch {
    return {};
  }
};

const FieldLabel = ({ children, required = false }) => (
  <label className="text-sm font-medium text-foreground">
    {children}
    {required && <span className="ml-1 text-primary">*</span>}
  </label>
);

const Field = ({ label, required, children }) => (
  <label className="grid gap-2">
    <FieldLabel required={required}>{label}</FieldLabel>
    {children}
  </label>
);

const Modal = ({ open, title, onClose, children }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-h-[88vh] w-full max-w-2xl overflow-auto rounded-lg border bg-card shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-card px-5 py-4">
          <h2 className="text-xl font-semibold">{title}</h2>
          <Button type="button" variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
            <span className="sr-only">Close</span>
          </Button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
};

const ModalActions = ({ onCancel, saving, label = "Save changes" }) => (
  <div className="mt-5 flex justify-end gap-3 border-t pt-4">
    <Button type="button" variant="outline" onClick={onCancel}>
      Cancel
    </Button>
    <Button type="submit" disabled={saving}>
      <Save className="h-4 w-4" />
      {saving ? "Saving..." : label}
    </Button>
  </div>
);

const SectionHeader = ({ icon, title, description, onAdd, onEdit, addLabel = "Add" }) => (
  <CardHeader className="flex flex-row items-start justify-between gap-4">
    <div>
      <CardTitle className="flex items-center gap-2">
        {createElement(icon, { className: "h-5 w-5 text-primary" })}
        {title}
      </CardTitle>
      {description && <CardDescription className="mt-1">{description}</CardDescription>}
    </div>
    <div className="flex shrink-0 gap-2">
      {onAdd && (
        <Button type="button" size="sm" variant="outline" onClick={onAdd}>
          <Plus className="h-4 w-4" />
          {addLabel}
        </Button>
      )}
      {onEdit && (
        <Button type="button" size="sm" variant="outline" onClick={onEdit}>
          <Edit2 className="h-4 w-4" />
          Edit
        </Button>
      )}
    </div>
  </CardHeader>
);

const IconButton = ({ label, icon, onClick, destructive = false }) => (
  <Button
    type="button"
    size="icon"
    variant="ghost"
    onClick={onClick}
    className={destructive ? "text-destructive hover:text-destructive" : ""}
  >
    {createElement(icon, { className: "h-4 w-4" })}
    <span className="sr-only">{label}</span>
  </Button>
);

const normalizeExperience = (items = []) =>
  items.map((item) => ({
    id: item._id || item.id || makeId("experience"),
    company: item.company || "",
    role: item.title || item.role || "",
    type: item.type || "Full-time",
    startDate: toDateInput(item.startDate || item.start),
    endDate: toDateInput(item.endDate || item.end),
    current: !item.endDate && !item.end ? Boolean(item.startDate || item.start) : Boolean(item.current),
    location: item.location || "",
    description: item.description || "",
  }));

const normalizeEducation = (items = []) =>
  items.map((item) => ({
    id: item._id || item.id || makeId("education"),
    school: item.institution || item.school || "",
    degree: item.degree || "",
    field: item.fieldOfStudy || item.field || "",
    startYear: item.startYear ? String(item.startYear) : item.start || "",
    endYear: item.endYear ? String(item.endYear) : item.end || "",
    grade: item.grade || "",
    activities: item.activities || "",
  }));

const normalizeProjects = (items = []) =>
  items.map((item) => ({
    id: item._id || item.id || makeId("project"),
    name: item.title || item.name || "",
    url: item.projectUrl || item.url || "",
    githubUrl: item.githubUrl || "",
    description: item.description || "",
    tags: item.technologies || item.tags || [],
  }));

const normalizeSkills = (backendSkills = [], storedSkills = []) => {
  if (backendSkills.length) {
    return backendSkills.map((skill) => {
      const stored = storedSkills.find((item) => item.name === skill);
      return {
        id: stored?.id || makeId("skill"),
        name: skill,
        level: stored?.level || 3,
      };
    });
  }

  return storedSkills;
};

export default function ProfilePage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.user);
  const { userId } = useParams();
  const isOwnProfile = !userId || userId === user?._id;
  const [profileInfo, setProfileInfo] = useState(DEFAULT_PROFILE_INFO);
  const [experiences, setExperiences] = useState([]);
  const [education, setEducation] = useState([]);
  const [skills, setSkills] = useState([]);
  const [certifications, setCertifications] = useState(DEFAULT_CERTIFICATIONS);
  const [languages, setLanguages] = useState(DEFAULT_LANGUAGES);
  const [projects, setProjects] = useState([]);
  const [modal, setModal] = useState(null);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [avatarHover, setAvatarHover] = useState(false);
  const [readyToStore, setReadyToStore] = useState(false);
  const [profileStats, setProfileStats] = useState({
    connections: 0,
    appliedJobs: 0,
    bookedSessions: 0,
  });

  const profilePicRef = useRef(null);
  const bannerRef = useRef(null);
  const resumeRef = useRef(null);

  useEffect(() => {
    const loadProfile = async () => {
      const activeUserId = isOwnProfile ? user?._id : userId;
      const extras = isOwnProfile ? getStoredExtras(activeUserId) : {};
      setLoading(true);
      setReadyToStore(false);

      try {
        const profileResponse = isOwnProfile
          ? { profile: await getMyProfile(), user }
          : await getProfileByUserId(userId);
        const backendProfile = profileResponse.profile;
        const profileUser = profileResponse.user || backendProfile?.user || user;
        const normalizedExperience = normalizeExperience(backendProfile?.experience || []);
        const normalizedEducation = normalizeEducation(backendProfile?.education || []);
        const normalizedProjects = normalizeProjects(backendProfile?.projects || []);
        const normalizedSkills = normalizeSkills(backendProfile?.skills || [], extras.skills || []);
        const firstExperience = normalizedExperience[0] || {};

        setProfileInfo({
          ...DEFAULT_PROFILE_INFO,
          ...extras.profileInfo,
          name: extras.profileInfo?.name || profileUser?.name || DEFAULT_PROFILE_INFO.name,
          email: extras.profileInfo?.email || profileUser?.email || "",
          title: extras.profileInfo?.title || firstExperience.role || "",
          company: extras.profileInfo?.company || firstExperience.company || "",
          location: backendProfile?.location || extras.profileInfo?.location || "",
          bio: backendProfile?.bio || extras.profileInfo?.bio || "",
          linkedin: backendProfile?.socialLinks?.linkedin || extras.profileInfo?.linkedin || "",
          github: backendProfile?.socialLinks?.github || extras.profileInfo?.github || "",
          website: backendProfile?.socialLinks?.portfolio || extras.profileInfo?.website || "",
          profilePic: profileUser?.profilePicture || extras.profileInfo?.profilePic || "",
          bannerImage: backendProfile?.media?.coverPhoto || extras.profileInfo?.bannerImage || "",
          resumeUrl: backendProfile?.media?.resume || extras.profileInfo?.resumeUrl || "",
          resumeName:
            extras.profileInfo?.resumeName || fileNameFromUrl(backendProfile?.media?.resume) || "",
        });

        setExperiences(normalizedExperience);
        setEducation(normalizedEducation);
        setProjects(normalizedProjects.length ? normalizedProjects : extras.projects || []);
        setSkills(normalizedSkills);
        setCertifications(extras.certifications || DEFAULT_CERTIFICATIONS);
        setLanguages(extras.languages || DEFAULT_LANGUAGES);
      } catch {
        setProfileInfo({
          ...DEFAULT_PROFILE_INFO,
          ...extras.profileInfo,
          name: extras.profileInfo?.name || (isOwnProfile ? user?.name : "") || DEFAULT_PROFILE_INFO.name,
          email: extras.profileInfo?.email || (isOwnProfile ? user?.email : "") || "",
        });
        setExperiences(extras.experiences || []);
        setEducation(extras.education || []);
        setProjects(extras.projects || []);
        setSkills(extras.skills || []);
        setCertifications(extras.certifications || DEFAULT_CERTIFICATIONS);
        setLanguages(extras.languages || DEFAULT_LANGUAGES);
      } finally {
        setLoading(false);
        setReadyToStore(isOwnProfile);
      }
    };

    loadProfile();
  }, [isOwnProfile, user, userId]);

  useEffect(() => {
    if (!readyToStore || !isOwnProfile) return;

    localStorage.setItem(
      storageKey(user?._id),
      JSON.stringify({
        profileInfo,
        skills,
        certifications,
        languages,
        projects,
        experiences,
        education,
      }),
    );
  }, [certifications, education, experiences, isOwnProfile, languages, profileInfo, projects, readyToStore, skills, user?._id]);

  useEffect(() => {
    const loadProfileStats = async () => {
      if (!isOwnProfile || !user?._id) {
        setProfileStats({
          connections: 0,
          appliedJobs: 0,
          bookedSessions: 0,
        });
        return;
      }

      const [connections, appliedJobs] = await Promise.all([
        getMyConnections().catch(() => []),
        getAppliedJobs().catch(() => []),
      ]);

      let bookedSessions = 0;

      if (user.role === "student") {
        const sessions = await getMyMentorshipSessions().catch(() => []);
        bookedSessions = sessions.length;
      }

      if (user.role === "alumni") {
        const mentorData = await getMyMentorProfile().catch(() => null);
        bookedSessions = Number(mentorData?.mentor?.stats?.sessionsBooked || 0);
      }

      setProfileStats({
        connections: connections.length,
        appliedJobs: appliedJobs.length,
        bookedSessions,
      });
    };

    loadProfileStats();
  }, [isOwnProfile, user?._id, user?.role]);

  const initials = useMemo(
    () =>
      profileInfo.name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase() || "A",
    [profileInfo.name],
  );

  const completion = useMemo(() => {
    const completeItems = [
      profileInfo.name,
      profileInfo.title,
      profileInfo.bio?.length > 50,
      profileInfo.email,
      profileInfo.profilePic,
      experiences.length > 0,
      education.length > 0,
      skills.length > 3,
      profileInfo.resumeName,
    ].filter(Boolean).length;

    return Math.min(completeItems * 11, 100);
  }, [education.length, experiences.length, profileInfo, skills.length]);

  const resumePreviewUrl = useMemo(() => {
    if (!profileInfo.resumeUrl) return "";
    return profileInfo.resumeUrl;
  }, [profileInfo.resumeUrl]);

  const canEmbedResume = useMemo(() => {
    const source = `${profileInfo.resumeName} ${profileInfo.resumeUrl}`.toLowerCase();
    return source.includes(".pdf");
  }, [profileInfo.resumeName, profileInfo.resumeUrl]);

  const updateForm = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const fieldProps = (key) => ({
    value: form[key] || "",
    onChange: (event) => updateForm(key, event.target.value),
  });

  const openModal = (section, item = null) => {
    if (!isOwnProfile) return;
    setModal(section);
    setEditId(item?.id || null);
    setForm(item ? { ...item } : {});
  };

  const closeModal = () => {
    setModal(null);
    setEditId(null);
    setForm({});
  };

  const buildPayload = ({
    nextInfo = profileInfo,
    nextSkills = skills,
    nextEducation = education,
    nextExperiences = experiences,
    nextProjects = projects,
  } = {}) => ({
    name: nextInfo.name || "",
    bio: nextInfo.bio || "",
    location: nextInfo.location || "",
    skills: nextSkills.map((skill) => skill.name).filter(Boolean),
    education: nextEducation
      .filter((item) => item.school || item.degree || item.field)
      .map((item) => ({
        institution: item.school || "Engineering College",
        degree: item.degree || "Bachelor of Technology",
        fieldOfStudy: item.field || "Engineering",
        startYear: Number(item.startYear) || new Date().getFullYear(),
        endYear: Number(item.endYear) || undefined,
      })),
    experience: nextExperiences
      .filter((item) => item.company || item.role)
      .map((item) => ({
        company: item.company || "Company not added",
        title: item.role || "Role not added",
        startDate: item.startDate ? new Date(item.startDate) : new Date(),
        endDate: item.current || !item.endDate ? undefined : new Date(item.endDate),
        description: item.description || "",
        location: item.location || "",
      })),
    projects: nextProjects
      .filter((item) => item.name)
      .map((item) => ({
        title: item.name,
        description: item.description || "",
        technologies: item.tags || [],
        projectUrl: item.url || "",
        githubUrl: item.githubUrl || "",
      })),
    socialLinks: {
      linkedin: nextInfo.linkedin || "",
      github: nextInfo.github || "",
      portfolio: nextInfo.website || "",
    },
  });

  const syncSupportedProfile = async (nextState = {}) => {
    if (!isOwnProfile) return;

    try {
      const saved = await saveMyProfile(buildPayload(nextState));
      if (saved.user) {
        dispatch(updateUser(saved.user));
      }
      await dispatch(fetchUser());
      setMessage("Profile updated successfully.");
    } catch {
      setMessage("Saved locally. Backend profile update failed.");
    }
  };

  const saveProfileSection = async (event) => {
    event.preventDefault();
    const nextInfo = { ...profileInfo, ...form };
    setSaving(true);
    setProfileInfo(nextInfo);
    await syncSupportedProfile({ nextInfo });
    setSaving(false);
    closeModal();
  };

  const saveAbout = async (event) => {
    event.preventDefault();
    const nextInfo = { ...profileInfo, bio: form.bio || "" };
    setSaving(true);
    setProfileInfo(nextInfo);
    await syncSupportedProfile({ nextInfo });
    setSaving(false);
    closeModal();
  };

  const saveContact = async (event) => {
    event.preventDefault();
    const nextInfo = { ...profileInfo, ...form };
    setSaving(true);
    setProfileInfo(nextInfo);
    await syncSupportedProfile({ nextInfo });
    setSaving(false);
    closeModal();
  };

  const saveExperience = async (event) => {
    event.preventDefault();
    if (!form.role || !form.company) return;

    const data = {
      ...form,
      id: editId || makeId("experience"),
      type: form.type || "Full-time",
      current: Boolean(form.current),
    };
    const nextExperiences = editId
      ? experiences.map((item) => (item.id === editId ? data : item))
      : [data, ...experiences];

    setSaving(true);
    setExperiences(nextExperiences);
    await syncSupportedProfile({ nextExperiences });
    setSaving(false);
    closeModal();
  };

  const saveEducation = async (event) => {
    event.preventDefault();
    if (!form.school || !form.degree) return;

    const data = { ...form, id: editId || makeId("education") };
    const nextEducation = editId
      ? education.map((item) => (item.id === editId ? data : item))
      : [data, ...education];

    setSaving(true);
    setEducation(nextEducation);
    await syncSupportedProfile({ nextEducation });
    setSaving(false);
    closeModal();
  };

  const saveSkill = async (event) => {
    event.preventDefault();
    if (!form.name?.trim()) return;

    const nextSkills = [
      ...skills,
      {
        id: makeId("skill"),
        name: form.name.trim(),
        level: Number(form.level) || 3,
      },
    ];

    setSaving(true);
    setSkills(nextSkills);
    await syncSupportedProfile({ nextSkills });
    setSaving(false);
    closeModal();
  };

  const saveLanguage = (event) => {
    event.preventDefault();
    if (!form.name?.trim()) return;

    setLanguages((current) => [
      ...current,
      {
        id: makeId("language"),
        name: form.name.trim(),
        level: form.level || "Conversational",
      },
    ]);
    closeModal();
  };

  const saveCertification = (event) => {
    event.preventDefault();
    if (!form.name?.trim()) return;

    const data = { ...form, id: editId || makeId("certification") };
    setCertifications((current) =>
      editId ? current.map((item) => (item.id === editId ? data : item)) : [data, ...current],
    );
    closeModal();
  };

  const saveProject = async (event) => {
    event.preventDefault();
    if (!form.name?.trim()) return;

    const data = {
      ...form,
      id: editId || makeId("project"),
      tags:
        typeof form.tags === "string"
          ? form.tags
              .split(",")
              .map((tag) => tag.trim())
              .filter(Boolean)
          : form.tags || [],
    };
    const nextProjects = editId
      ? projects.map((item) => (item.id === editId ? data : item))
      : [data, ...projects];

    setSaving(true);
    setProjects(nextProjects);
    await syncSupportedProfile({ nextProjects });
    setSaving(false);
    closeModal();
  };

  const deleteItem = async (section, id) => {
    if (section === "experience") {
      const nextExperiences = experiences.filter((item) => item.id !== id);
      setExperiences(nextExperiences);
      await syncSupportedProfile({ nextExperiences });
    }

    if (section === "education") {
      const nextEducation = education.filter((item) => item.id !== id);
      setEducation(nextEducation);
      await syncSupportedProfile({ nextEducation });
    }

    if (section === "skill") {
      const nextSkills = skills.filter((item) => item.id !== id);
      setSkills(nextSkills);
      await syncSupportedProfile({ nextSkills });
    }

    if (section === "project") {
      const nextProjects = projects.filter((item) => item.id !== id);
      setProjects(nextProjects);
      await syncSupportedProfile({ nextProjects });
    }

    if (section === "certification") {
      setCertifications((current) => current.filter((item) => item.id !== id));
    }

    if (section === "language") {
      setLanguages((current) => current.filter((item) => item.id !== id));
    }
  };

  const handleProfilePicture = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    setProfileInfo((current) => ({ ...current, profilePic: previewUrl }));

    try {
      const uploadedUrl = await uploadProfilePicture(file);
      if (uploadedUrl) setProfileInfo((current) => ({ ...current, profilePic: uploadedUrl }));
      setMessage("Profile picture updated.");
    } catch {
      setMessage("Profile picture preview updated. Upload failed.");
    }
  };

  const handleBanner = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    setProfileInfo((current) => ({ ...current, bannerImage: previewUrl }));

    try {
      const uploadedUrl = await uploadCoverPhoto(file);
      if (uploadedUrl) setProfileInfo((current) => ({ ...current, bannerImage: uploadedUrl }));
      setMessage("Cover photo updated.");
    } catch {
      setMessage("Cover photo preview updated. Upload failed.");
    }
  };

  const handleResume = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setProfileInfo((current) => ({ ...current, resumeName: file.name }));

    try {
      const uploadedUrl = await uploadResume(file);
      if (uploadedUrl) {
        setProfileInfo((current) => ({
          ...current,
          resumeUrl: uploadedUrl,
          resumeName: file.name,
        }));
      }
      setMessage("Resume updated.");
    } catch {
      setMessage("Resume selected locally. Upload failed.");
    }
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-6xl space-y-6">
        <Card className="overflow-hidden">
          <div
            className="relative h-48 bg-primary"
            style={
              profileInfo.bannerImage
                ? { backgroundImage: `url(${profileInfo.bannerImage})`, backgroundSize: "cover", backgroundPosition: "center" }
                : undefined
            }
          >
            {isOwnProfile && (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="absolute right-4 top-4"
                  onClick={() => bannerRef.current?.click()}
                >
                  <Camera className="h-4 w-4" />
                  Change banner
                </Button>
                <input ref={bannerRef} type="file" accept="image/*" className="hidden" onChange={handleBanner} />
              </>
            )}
          </div>

          <div className="px-6 pb-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className="-mt-14 shrink-0">
                  <button
                    type="button"
                    onClick={() => isOwnProfile && profilePicRef.current?.click()}
                    onMouseEnter={() => setAvatarHover(true)}
                    onMouseLeave={() => setAvatarHover(false)}
                    className={`relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-card bg-primary text-3xl font-bold text-primary-foreground shadow-lg ${isOwnProfile ? "cursor-pointer" : ""}`}
                  >
                    {profileInfo.profilePic ? (
                      <img src={profileInfo.profilePic} alt={profileInfo.name} className="h-full w-full object-cover" />
                    ) : (
                      initials
                    )}
                    {avatarHover && isOwnProfile && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/40">
                        <Camera className="h-6 w-6 text-white" />
                      </span>
                    )}
                  </button>
                  {isOwnProfile && (
                    <input ref={profilePicRef} type="file" accept="image/*" className="hidden" onChange={handleProfilePicture} />
                  )}
                </div>

                <div className="pt-4 sm:pt-6">
                  <h1 className="text-4xl font-bold leading-tight text-foreground sm:text-5xl">
                    {profileInfo.name}
                  </h1>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {profileInfo.pronouns && (
                      <span className="rounded-full bg-secondary px-3 py-1 text-xs text-primary">
                        {profileInfo.pronouns}
                      </span>
                    )}
                    {profileInfo.openToWork && (
                      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                        Open to work
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-base font-medium text-muted-foreground">
                    {profileInfo.title || "Add your title"}
                    {profileInfo.company ? ` at ${profileInfo.company}` : ""}
                  </p>
                  <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4" />
                    {profileInfo.location || "Location not added"}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Button type="button" variant="outline">
                  <Share2 className="h-4 w-4" />
                  Share
                </Button>
                {isOwnProfile && (
                  <Button type="button" onClick={() => openModal("profile", profileInfo)}>
                    <Edit2 className="h-4 w-4" />
                    Edit profile
                  </Button>
                )}
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-2xl font-bold text-primary">{profileStats.connections}</p>
                <p className="text-xs text-muted-foreground">Connections</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-primary">{profileStats.appliedJobs}</p>
                <p className="text-xs text-muted-foreground">Applied jobs</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-primary">{profileStats.bookedSessions}</p>
                <p className="text-xs text-muted-foreground">Booked sessions</p>
              </div>
            </div>

            <div className="mt-6 rounded-md bg-secondary p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-semibold">
                  Profile strength: <span className="text-primary">{completion}%</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {completion < 100 ? "Complete your profile to stand out." : "Profile complete."}
                </p>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-background">
                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${completion}%` }} />
              </div>
            </div>
          </div>
        </Card>

        {message && <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>}
        {loading && <p className="rounded-md border bg-card px-3 py-2 text-sm text-muted-foreground">Loading profile...</p>}

        <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
          <div className="space-y-6">
            <Card>
              <SectionHeader
                icon={Mail}
                title="Contact Info"
                onEdit={isOwnProfile ? () => openModal("contact", profileInfo) : undefined}
              />
              <CardContent className="space-y-4">
                {[
                  { icon: Mail, label: "Email", value: profileInfo.email },
                  { icon: Phone, label: "Phone", value: profileInfo.phone },
                  { icon: Globe, label: "Website", value: profileInfo.website },
                  { icon: Linkedin, label: "LinkedIn", value: profileInfo.linkedin },
                  { icon: Github, label: "GitHub", value: profileInfo.github },
                ]
                  .filter((item) => item.value)
                  .map(({ icon, label, value }) => (
                    <div key={label} className="flex items-center gap-3">
                      <span className="rounded-md bg-secondary p-2 text-primary">
                        {createElement(icon, { className: "h-4 w-4" })}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
                        <p className="truncate text-sm text-foreground">{value}</p>
                      </div>
                    </div>
                  ))}
                {!profileInfo.email && <p className="text-sm text-muted-foreground">No contact info added yet.</p>}
              </CardContent>
            </Card>

            <Card>
              <SectionHeader icon={FileText} title="Resume" />
              <CardContent>
                {profileInfo.resumeName ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 rounded-md border p-3">
                      <span className="rounded-md bg-secondary p-2 text-primary">
                        <FileText className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{profileInfo.resumeName}</p>
                        <p className="text-xs text-muted-foreground">Uploaded recently</p>
                      </div>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={!profileInfo.resumeUrl}
                        onClick={() => setModal("resumePreview")}
                      >
                        <Eye className="h-4 w-4" />
                        Preview
                      </Button>
                      {isOwnProfile && (
                        <Button type="button" onClick={() => resumeRef.current?.click()}>
                          <Upload className="h-4 w-4" />
                          Replace
                        </Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center">
                    <p className="mb-4 text-sm text-muted-foreground">
                      Upload your resume to share with recruiters and alumni.
                    </p>
                    {isOwnProfile && (
                      <Button type="button" onClick={() => resumeRef.current?.click()}>
                        <Upload className="h-4 w-4" />
                        Upload resume
                      </Button>
                    )}
                  </div>
                )}
                {isOwnProfile && (
                  <input ref={resumeRef} type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={handleResume} />
                )}
              </CardContent>
            </Card>

            <Card>
              <SectionHeader
                icon={Code}
                title="Skills"
                onAdd={isOwnProfile ? () => openModal("skill", { level: 3 }) : undefined}
              />
              <CardContent className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <span key={skill.id} className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-sm text-primary">
                    {skill.name}
                    <span className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((level) => (
                        <span
                          key={level}
                          className={`h-1.5 w-1.5 rounded-full ${level <= skill.level ? "bg-primary" : "bg-background"}`}
                        />
                      ))}
                    </span>
                    {isOwnProfile && (
                      <button type="button" onClick={() => deleteItem("skill", skill.id)} className="text-muted-foreground">
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </span>
                ))}
                {!skills.length && <p className="text-sm text-muted-foreground">No skills added yet.</p>}
              </CardContent>
            </Card>

            <Card>
              <SectionHeader
                icon={Globe}
                title="Languages"
                onAdd={isOwnProfile ? () => openModal("language", { level: "Conversational" }) : undefined}
              />
              <CardContent className="space-y-3">
                {languages.map((language) => (
                  <div key={language.id} className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">{language.name}</p>
                      <p className="text-sm text-muted-foreground">{language.level}</p>
                    </div>
                    {isOwnProfile && (
                      <IconButton label="Remove language" icon={Trash2} destructive onClick={() => deleteItem("language", language.id)} />
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <SectionHeader
                icon={User}
                title="About"
                onEdit={isOwnProfile ? () => openModal("about", { bio: profileInfo.bio }) : undefined}
              />
              <CardContent>
                <p className="whitespace-pre-line text-sm leading-7 text-muted-foreground">
                  {profileInfo.bio || "Add a short summary about your background, interests, and how alumni or students can connect with you."}
                </p>
              </CardContent>
            </Card>

            <Card>
              <SectionHeader
                icon={Briefcase}
                title="Work Experience"
                onAdd={isOwnProfile ? () => openModal("experience", { type: "Full-time" }) : undefined}
              />
              <CardContent className="space-y-5">
                {experiences.map((item) => (
                  <div key={item.id} className="border-l-2 border-border pl-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold">{item.role}</h3>
                        <p className="text-sm text-muted-foreground">
                          {item.company}
                          {item.type ? ` - ${item.type}` : ""}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          {toDisplayDate(item.startDate) || "Start not added"} - {item.current ? "Present" : toDisplayDate(item.endDate) || "End not added"}
                          {item.location && (
                            <>
                              <span>-</span>
                              <MapPin className="h-3 w-3" />
                              {item.location}
                            </>
                          )}
                        </p>
                        {item.description && <p className="mt-2 text-sm text-muted-foreground">{item.description}</p>}
                      </div>
                      {isOwnProfile && (
                        <div className="flex">
                          <IconButton label="Edit experience" icon={Edit2} onClick={() => openModal("experience", item)} />
                          <IconButton label="Delete experience" icon={Trash2} destructive onClick={() => deleteItem("experience", item.id)} />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {!experiences.length && <p className="text-sm text-muted-foreground">No work experience added yet.</p>}
              </CardContent>
            </Card>

            <Card>
              <SectionHeader
                icon={GraduationCap}
                title="Education"
                onAdd={isOwnProfile ? () => openModal("education") : undefined}
              />
              <CardContent className="space-y-5">
                {education.map((item) => (
                  <div key={item.id} className="border-l-2 border-border pl-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold">{item.school}</h3>
                        <p className="text-sm text-muted-foreground">
                          {item.degree}
                          {item.field ? ` - ${item.field}` : ""}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {item.startYear || "Start year"} - {item.endYear || "End year"}
                          {item.grade ? ` - ${item.grade}` : ""}
                        </p>
                        {item.activities && <p className="mt-2 text-sm text-muted-foreground">{item.activities}</p>}
                      </div>
                      {isOwnProfile && (
                        <div className="flex">
                          <IconButton label="Edit education" icon={Edit2} onClick={() => openModal("education", item)} />
                          <IconButton label="Delete education" icon={Trash2} destructive onClick={() => deleteItem("education", item.id)} />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {!education.length && <p className="text-sm text-muted-foreground">No education added yet.</p>}
              </CardContent>
            </Card>

            <Card>
              <SectionHeader
                icon={Award}
                title="Certifications and Licenses"
                onAdd={isOwnProfile ? () => openModal("certification") : undefined}
              />
              <CardContent className="space-y-4">
                {certifications.map((item) => (
                  <div key={item.id} className="flex items-start gap-3 rounded-md border p-4">
                    <span className="rounded-md bg-secondary p-2 text-primary">
                      <Award className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold">{item.name}</h3>
                      <p className="text-sm text-muted-foreground">{item.issuer}</p>
                      <p className="text-xs text-muted-foreground">
                        Issued {item.date || "date not added"}
                        {item.credentialId ? ` - ID: ${item.credentialId}` : ""}
                      </p>
                    </div>
                    {isOwnProfile && (
                      <div className="flex">
                        <IconButton label="Edit certification" icon={Edit2} onClick={() => openModal("certification", item)} />
                        <IconButton label="Delete certification" icon={Trash2} destructive onClick={() => deleteItem("certification", item.id)} />
                      </div>
                    )}
                  </div>
                ))}
                {!certifications.length && <p className="text-sm text-muted-foreground">No certifications added yet.</p>}
              </CardContent>
            </Card>

            <Card>
              <SectionHeader
                icon={Folder}
                title="Projects"
                onAdd={isOwnProfile ? () => openModal("project") : undefined}
              />
              <CardContent className="space-y-4">
                {projects.map((item) => (
                  <div key={item.id} className="rounded-md border p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold">{item.name}</h3>
                        {item.url && (
                          <a href={item.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm text-primary">
                            <ExternalLink className="h-3 w-3" />
                            {item.url}
                          </a>
                        )}
                      </div>
                      {isOwnProfile && (
                        <div className="flex">
                          <IconButton label="Edit project" icon={Edit2} onClick={() => openModal("project", { ...item, tags: item.tags?.join(", ") || "" })} />
                          <IconButton label="Delete project" icon={Trash2} destructive onClick={() => deleteItem("project", item.id)} />
                        </div>
                      )}
                    </div>
                    {item.description && <p className="mt-2 text-sm text-muted-foreground">{item.description}</p>}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(item.tags || []).map((tag) => (
                        <span key={tag} className="rounded-full bg-secondary px-2.5 py-1 text-xs text-primary">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
                {!projects.length && <p className="text-sm text-muted-foreground">No projects added yet.</p>}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Modal open={modal === "profile"} onClose={closeModal} title="Edit Profile">
        <form onSubmit={saveProfileSection} className="grid gap-4 md:grid-cols-2">
          <Field label="Full name" required>
            <Input {...fieldProps("name")} required />
          </Field>
          <Field label="Pronouns">
            <Input {...fieldProps("pronouns")} placeholder="he/him, she/her" />
          </Field>
          <Field label="Title">
            <Input {...fieldProps("title")} placeholder="Software Engineer" />
          </Field>
          <Field label="Company">
            <Input {...fieldProps("company")} placeholder="Company name" />
          </Field>
          <Field label="Location">
            <Input {...fieldProps("location")} placeholder="City, country" />
          </Field>
          <label className="flex items-center gap-3 rounded-md border p-3 md:col-span-2">
            <button
              type="button"
              onClick={() => updateForm("openToWork", !form.openToWork)}
              className={`flex h-5 w-5 items-center justify-center rounded border ${form.openToWork ? "bg-primary text-primary-foreground" : ""}`}
            >
              {form.openToWork && <Check className="h-3 w-3" />}
            </button>
            <span className="text-sm font-medium">Open to work</span>
          </label>
          <div className="md:col-span-2">
            <ModalActions onCancel={closeModal} saving={saving} />
          </div>
        </form>
      </Modal>

      <Modal open={modal === "about"} onClose={closeModal} title="Edit About">
        <form onSubmit={saveAbout}>
          <Field label="Bio / summary">
            <textarea
              {...fieldProps("bio")}
              rows={7}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none"
              placeholder="Describe your background, skills, and what you are looking for."
            />
          </Field>
          <ModalActions onCancel={closeModal} saving={saving} />
        </form>
      </Modal>

      <Modal open={modal === "contact"} onClose={closeModal} title="Edit Contact Info">
        <form onSubmit={saveContact} className="grid gap-4 md:grid-cols-2">
          <Field label="Email">
            <Input type="email" {...fieldProps("email")} />
          </Field>
          <Field label="Phone">
            <Input {...fieldProps("phone")} />
          </Field>
          <Field label="Website">
            <Input {...fieldProps("website")} />
          </Field>
          <Field label="LinkedIn">
            <Input {...fieldProps("linkedin")} />
          </Field>
          <Field label="GitHub">
            <Input {...fieldProps("github")} />
          </Field>
          <div className="md:col-span-2">
            <ModalActions onCancel={closeModal} saving={saving} />
          </div>
        </form>
      </Modal>

      <Modal open={modal === "experience"} onClose={closeModal} title={editId ? "Edit Experience" : "Add Experience"}>
        <form onSubmit={saveExperience} className="grid gap-4 md:grid-cols-2">
          <Field label="Job title" required>
            <Input {...fieldProps("role")} required />
          </Field>
          <Field label="Company" required>
            <Input {...fieldProps("company")} required />
          </Field>
          <Field label="Employment type">
            <select
              value={form.type || "Full-time"}
              onChange={(event) => updateForm("type", event.target.value)}
              className="h-10 rounded-md border bg-background px-3 text-sm"
            >
              <option>Full-time</option>
              <option>Part-time</option>
              <option>Contract</option>
              <option>Internship</option>
              <option>Freelance</option>
              <option>Self-employed</option>
            </select>
          </Field>
          <Field label="Location">
            <Input {...fieldProps("location")} />
          </Field>
          <Field label="Start date">
            <Input type="date" {...fieldProps("startDate")} />
          </Field>
          <Field label="End date">
            <Input type="date" {...fieldProps("endDate")} disabled={Boolean(form.current)} />
          </Field>
          <label className="flex items-center gap-3 rounded-md border p-3 md:col-span-2">
            <button
              type="button"
              onClick={() => updateForm("current", !form.current)}
              className={`flex h-5 w-5 items-center justify-center rounded border ${form.current ? "bg-primary text-primary-foreground" : ""}`}
            >
              {form.current && <Check className="h-3 w-3" />}
            </button>
            <span className="text-sm font-medium">I currently work here</span>
          </label>
          <Field label="Description">
            <textarea
              {...fieldProps("description")}
              rows={4}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none"
            />
          </Field>
          <div className="md:col-span-2">
            <ModalActions onCancel={closeModal} saving={saving} label={editId ? "Save changes" : "Add experience"} />
          </div>
        </form>
      </Modal>

      <Modal open={modal === "education"} onClose={closeModal} title={editId ? "Edit Education" : "Add Education"}>
        <form onSubmit={saveEducation} className="grid gap-4 md:grid-cols-2">
          <Field label="School / university" required>
            <Input {...fieldProps("school")} required />
          </Field>
          <Field label="Degree" required>
            <Input {...fieldProps("degree")} required />
          </Field>
          <Field label="Field of study">
            <Input {...fieldProps("field")} />
          </Field>
          <Field label="Grade / GPA">
            <Input {...fieldProps("grade")} />
          </Field>
          <Field label="Start year">
            <Input {...fieldProps("startYear")} />
          </Field>
          <Field label="End year">
            <Input {...fieldProps("endYear")} />
          </Field>
          <div className="md:col-span-2">
            <Field label="Activities and societies">
              <textarea
                {...fieldProps("activities")}
                rows={3}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none"
              />
            </Field>
          </div>
          <div className="md:col-span-2">
            <ModalActions onCancel={closeModal} saving={saving} label={editId ? "Save changes" : "Add education"} />
          </div>
        </form>
      </Modal>

      <Modal open={modal === "skill"} onClose={closeModal} title="Add Skill">
        <form onSubmit={saveSkill} className="space-y-4">
          <Field label="Skill name" required>
            <Input value={form.name || ""} onChange={(event) => updateForm("name", event.target.value)} required />
          </Field>
          <Field label="Proficiency level">
            <div className="grid grid-cols-5 gap-2">
              {[
                ["1", "Beginner"],
                ["2", "Basic"],
                ["3", "Intermediate"],
                ["4", "Advanced"],
                ["5", "Expert"],
              ].map(([value, label]) => (
                <Button
                  key={value}
                  type="button"
                  variant={String(form.level || 3) === value ? "default" : "outline"}
                  onClick={() => updateForm("level", value)}
                  className="px-2 text-xs"
                >
                  {label}
                </Button>
              ))}
            </div>
          </Field>
          <ModalActions onCancel={closeModal} saving={saving} label="Add skill" />
        </form>
      </Modal>

      <Modal open={modal === "language"} onClose={closeModal} title="Add Language">
        <form onSubmit={saveLanguage} className="space-y-4">
          <Field label="Language" required>
            <Input value={form.name || ""} onChange={(event) => updateForm("name", event.target.value)} required />
          </Field>
          <Field label="Proficiency">
            <select
              value={form.level || "Conversational"}
              onChange={(event) => updateForm("level", event.target.value)}
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option>Native</option>
              <option>Professional</option>
              <option>Conversational</option>
              <option>Elementary</option>
            </select>
          </Field>
          <ModalActions onCancel={closeModal} saving={false} label="Add language" />
        </form>
      </Modal>

      <Modal open={modal === "certification"} onClose={closeModal} title={editId ? "Edit Certification" : "Add Certification"}>
        <form onSubmit={saveCertification} className="grid gap-4 md:grid-cols-2">
          <Field label="Certification name" required>
            <Input {...fieldProps("name")} required />
          </Field>
          <Field label="Issuing organization">
            <Input {...fieldProps("issuer")} />
          </Field>
          <Field label="Issue date">
            <Input {...fieldProps("date")} />
          </Field>
          <Field label="Credential ID">
            <Input {...fieldProps("credentialId")} />
          </Field>
          <Field label="Credential URL">
            <Input {...fieldProps("url")} />
          </Field>
          <div className="md:col-span-2">
            <ModalActions onCancel={closeModal} saving={false} label={editId ? "Save changes" : "Add certification"} />
          </div>
        </form>
      </Modal>

      <Modal open={modal === "project"} onClose={closeModal} title={editId ? "Edit Project" : "Add Project"}>
        <form onSubmit={saveProject} className="grid gap-4 md:grid-cols-2">
          <Field label="Project name" required>
            <Input {...fieldProps("name")} required />
          </Field>
          <Field label="Project URL">
            <Input {...fieldProps("url")} />
          </Field>
          <Field label="GitHub URL">
            <Input {...fieldProps("githubUrl")} />
          </Field>
          <Field label="Tags comma separated">
            <Input {...fieldProps("tags")} placeholder="React, API, Design" />
          </Field>
          <div className="md:col-span-2">
            <Field label="Description">
              <textarea
                {...fieldProps("description")}
                rows={4}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none"
              />
            </Field>
          </div>
          <div className="md:col-span-2">
            <ModalActions onCancel={closeModal} saving={saving} label={editId ? "Save changes" : "Add project"} />
          </div>
        </form>
      </Modal>

      <Modal open={modal === "resumePreview"} onClose={closeModal} title="Resume Preview">
        {resumePreviewUrl ? (
          <div className="space-y-4">
            <div className="rounded-md border bg-secondary/40 p-3">
              <p className="truncate text-sm font-semibold">{profileInfo.resumeName || "Uploaded resume"}</p>
            </div>

            {canEmbedResume ? (
              <object
                data={resumePreviewUrl}
                type="application/pdf"
                className="h-[70vh] w-full rounded-md border bg-background"
              >
                <iframe
                  src={resumePreviewUrl}
                  title="Resume preview"
                  className="h-[70vh] w-full rounded-md border-0"
                />
              </object>
            ) : (
              <div className="rounded-md border bg-background p-6 text-center">
                <FileText className="mx-auto h-10 w-10 text-primary" />
                <p className="mt-3 text-sm text-muted-foreground">
                  This resume format cannot be embedded in the browser preview.
                </p>
              </div>
            )}

            <div className="flex justify-end">
              <Button type="button" onClick={() => window.open(resumePreviewUrl, "_blank", "noopener,noreferrer")}>
                <ExternalLink className="h-4 w-4" />
                Open resume
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No resume file is available to preview.</p>
        )}
      </Modal>
    </AppLayout>
  );
}
