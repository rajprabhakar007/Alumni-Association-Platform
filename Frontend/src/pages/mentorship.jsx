import { createElement, useEffect, useMemo, useState } from "react";
import {
  Award,
  BadgeCheck,
  BookOpen,
  Briefcase,
  CalendarCheck,
  Check,
  Clock,
  Edit2,
  ExternalLink,
  Globe,
  GraduationCap,
  ImagePlus,
  ListChecks,
  Link as LinkIcon,
  MapPin,
  MessageCircle,
  Rocket,
  Save,
  ShieldCheck,
  Sparkles,
  Star,
  User,
  Users,
  Video,
  Wallet,
} from "lucide-react";
import { useSelector } from "react-redux";
import {
  getMyConductedSessions,
  getMyMentorProfile,
  saveMyMentorProfile,
  updateMyMentorStatus,
} from "../api/mentorApi";
import AppLayout from "../app_layout";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { cn } from "../lib/utils";
import StudentMentorshipPage from "./studentMentorship.jsx";

const genderOptions = ["Male", "Female", "Non-binary", "Prefer not to say"];
const responseTimes = ["Within 12 hours", "Within 24 hours", "Within 2 days", "Within a week"];

const defaultServices = [
  {
    title: "1:1 Career Call",
    type: "1:1 Call",
    description: "Focused guidance call for career decisions, interview prep, or role clarity.",
    durationMinutes: 30,
    price: 0,
    isActive: true,
  },
  {
    title: "Resume Review",
    type: "Resume Review",
    description: "Detailed feedback on resume structure, impact bullets, and positioning.",
    durationMinutes: 20,
    price: 0,
    isActive: true,
  },
  {
    title: "Mock Interview",
    type: "Mock Interview",
    description: "Practice interview with actionable notes and a short improvement plan.",
    durationMinutes: 45,
    price: 0,
    isActive: false,
  },
];

const mentorBenefits = [
  {
    icon: Wallet,
    title: "Earn from expertise",
    text: "Set free or paid sessions while helping students make stronger career choices.",
  },
  {
    icon: CalendarCheck,
    title: "Control availability",
    text: "Publish your active services, preferred formats, and response expectations.",
  },
  {
    icon: ShieldCheck,
    title: "Alumni-first trust",
    text: "Your mentor profile stays connected to your verified alumni account.",
  },
];

const slugify = (value = "") =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const splitName = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  return {
    firstName: parts[0] || "",
    lastName: parts.slice(1).join(" ") || "",
  };
};

const listToText = (items = []) => items.filter(Boolean).join(", ");

const textToList = (value = "") =>
  String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const normalizeServicesForForm = (services = []) => {
  const savedByTitle = new Map(services.map((service) => [service.title, service]));
  const defaultTitles = new Set(defaultServices.map((service) => service.title));
  const mergedDefaults = defaultServices.map((service) => ({
    ...service,
    ...(savedByTitle.get(service.title) || {}),
  }));
  const customServices = services.filter((service) => !defaultTitles.has(service.title));

  return [...mergedDefaults, ...customServices];
};

const createEmptyForm = (user) => {
  const { firstName, lastName } = splitName(user?.name);

  return {
    firstName,
    lastName,
    profileSlug: slugify(user?.name || ""),
    gender: "Prefer not to say",
    headline: "",
    currentRole: "",
    company: "",
    experienceYears: "",
    location: "",
    about: "",
    topics: "",
    skills: "",
    languages: "English",
    education: "",
    achievements: "",
    availabilityNote: "",
    responseTime: "Within 24 hours",
    profileImageUrl: user?.profilePicture || "",
    profileImageFile: null,
    coverImageUrl: "",
    coverImageFile: null,
    linkedin: "",
    portfolio: "",
    introVideo: "",
    status: "active",
    services: defaultServices,
  };
};

const formFromMentor = (mentor, user) => {
  if (!mentor) return createEmptyForm(user);

  return {
    firstName: mentor.firstName || "",
    lastName: mentor.lastName || "",
    profileSlug: mentor.profileSlug || "",
    gender: mentor.gender || "Prefer not to say",
    headline: mentor.headline || "",
    currentRole: mentor.currentRole || "",
    company: mentor.company || "",
    experienceYears: mentor.experienceYears ? String(mentor.experienceYears) : "",
    location: mentor.location || "",
    about: mentor.about || "",
    topics: listToText(mentor.topics),
    skills: listToText(mentor.skills),
    languages: listToText(mentor.languages),
    education: mentor.education || "",
    achievements: mentor.achievements || "",
    availabilityNote: mentor.availabilityNote || "",
    responseTime: mentor.responseTime || "Within 24 hours",
    profileImageUrl: mentor.profileImageUrl || mentor.user?.profilePicture || user?.profilePicture || "",
    profileImageFile: null,
    coverImageUrl: mentor.coverImageUrl || "",
    coverImageFile: null,
    linkedin: mentor.socialLinks?.linkedin || "",
    portfolio: mentor.socialLinks?.portfolio || "",
    introVideo: mentor.socialLinks?.introVideo || "",
    status: mentor.status || "active",
    services: normalizeServicesForForm(mentor.services || []),
  };
};

const TextArea = ({ className, ...props }) => (
  <textarea
    className={cn(
      "w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      className,
    )}
    {...props}
  />
);

const Select = ({ className, children, ...props }) => (
  <select
    className={cn(
      "h-10 w-full rounded-md border border-input bg-background px-3 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      className,
    )}
    {...props}
  >
    {children}
  </select>
);

const Field = ({ label, required = false, children, helper }) => (
  <label className="grid gap-2">
    <span className="text-sm font-medium text-foreground">
      {label}
      {required && <span className="ml-1 text-primary">*</span>}
    </span>
    {children}
    {helper && <span className="text-xs text-muted-foreground">{helper}</span>}
  </label>
);

const ImageUploadField = ({ currentUrl, file, label, onChange }) => {
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return undefined;
    }

    const nextPreviewUrl = URL.createObjectURL(file);
    setPreviewUrl(nextPreviewUrl);

    return () => URL.revokeObjectURL(nextPreviewUrl);
  }, [file]);

  const imageSrc = previewUrl || currentUrl;

  return (
    <label className="grid gap-2">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <div className="grid gap-3 rounded-md border border-dashed bg-secondary/30 p-4">
        <div className="flex items-center gap-4">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-card">
            {imageSrc ? (
              <img src={imageSrc} alt="" className="h-full w-full object-cover" />
            ) : (
              <ImagePlus className="h-7 w-7 text-primary" />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{file?.name || "Upload image"}</p>
            <p className="mt-1 text-xs text-muted-foreground">JPG, PNG, or WEBP. Stored through Cloudinary.</p>
          </div>
        </div>
        <Input
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/webp"
          onChange={(event) => onChange(event.target.files?.[0] || null)}
        />
      </div>
    </label>
  );
};

const PillList = ({ items, emptyText }) => {
  if (!items?.length) {
    return <p className="text-sm text-muted-foreground">{emptyText}</p>;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <span key={item} className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-primary">
          {item}
        </span>
      ))}
    </div>
  );
};

const formatDateTime = (value) => {
  if (!value) return "Date not added";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleString("default", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatRating = (value) => {
  const rating = Number(value || 0);

  if (!rating) return "New";

  return Number.isInteger(rating) ? String(rating) : rating.toFixed(1);
};

const RatingStars = ({ value = 0, className = "h-4 w-4" }) => {
  const rating = Math.round(Number(value || 0));

  return (
    <div className="flex items-center justify-center gap-1">
      {[1, 2, 3, 4, 5].map((item) => (
        <Star
          key={item}
          className={cn(
            className,
            item <= rating ? "fill-[#f5b400] text-[#f5b400]" : "fill-secondary text-secondary",
          )}
        />
      ))}
    </div>
  );
};

const MentorPromotion = ({ onStart, userName }) => (
  <div className="space-y-6">
    <section className="overflow-hidden rounded-lg border bg-card">
      <div className="grid gap-8 p-6 lg:grid-cols-[1fr_0.9fr] lg:p-8">
        <div className="flex flex-col justify-center">
          <p className="text-sm font-semibold text-primary">Alumni Mentorship</p>
          <h1 className="mt-3 text-4xl font-bold text-foreground">
            Become a <span className="text-primary">Mentor</span>
          </h1>
          <p className="mt-3 max-w-2xl text-base text-muted-foreground">
            Guide students through placements, higher studies, portfolio building, and early career decisions with
            your lived experience.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {mentorBenefits.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-md border bg-background p-4">
                {createElement(Icon, { className: "h-5 w-5 text-primary" })}
                <h2 className="mt-3 text-sm font-semibold">{title}</h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>

          <Button type="button" onClick={onStart} className="mt-6 w-fit">
            <Rocket className="h-4 w-4" />
            Become a Mentor
          </Button>
        </div>

        <div className="relative min-h-[320px] overflow-hidden rounded-lg bg-secondary p-5">
          <div className="absolute left-0 top-10 h-20 w-full rotate-[-10deg] border-y-8 border-accent/70" />
          <div className="absolute bottom-0 right-0 h-40 w-40 rounded-tl-full bg-primary/10" />
          <div className="relative mx-auto flex h-full max-w-sm flex-col justify-end">
            <div className="rounded-lg border bg-card p-5 shadow-sm">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16 border-4 border-secondary">
                  <AvatarFallback>{userName?.charAt(0)?.toUpperCase() || "A"}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm text-muted-foreground">Mentor preview</p>
                  <h2 className="text-xl font-bold">{userName || "Alumni Mentor"}</h2>
                  <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">
                    <BadgeCheck className="h-3 w-3" />
                    Available
                  </span>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-md bg-secondary p-3">
                  <p className="text-xl font-bold text-primary">Set</p>
                  <p className="text-xs text-muted-foreground">Services ready</p>
                </div>
                <div className="rounded-md bg-[#eef8f0] p-3">
                  <p className="text-xl font-bold text-[#157347]">Live</p>
                  <p className="text-xs text-muted-foreground">Session tracking</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[
        ["1:1 calls", "Career clarity and role roadmaps"],
        ["Resume reviews", "Practical feedback before applications"],
        ["Mock interviews", "Practice with alumni context"],
        ["Resources", "Share templates, notes, and guides"],
      ].map(([title, text]) => (
        <Card key={title}>
          <CardContent className="p-5">
            <Sparkles className="h-5 w-5 text-primary" />
            <h2 className="mt-4 font-semibold">{title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{text}</p>
          </CardContent>
        </Card>
      ))}
    </section>
  </div>
);

const MentorForm = ({ form, mentorExists, onCancel, onChange, onServiceChange, onSubmit, saving }) => (
  <Card>
    <CardHeader>
      <CardTitle>{mentorExists ? "Edit Mentor Details" : "Become an EchoAlma Mentor"}</CardTitle>
      <CardDescription>Enter the details students will use to understand your mentorship style.</CardDescription>
    </CardHeader>
    <CardContent>
      <form onSubmit={onSubmit} className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="First name" required>
            <Input value={form.firstName} onChange={(event) => onChange("firstName", event.target.value)} required />
          </Field>
          <Field label="Last name" required>
            <Input value={form.lastName} onChange={(event) => onChange("lastName", event.target.value)} required />
          </Field>
          <Field label="Profile link" required helper={mentorExists ? "Profile link cannot be changed after saving." : "Use lowercase letters, numbers, and hyphens."}>
            <div className="flex rounded-md border border-input bg-background">
              <span className="flex items-center gap-2 border-r px-3 text-sm font-medium text-primary">
                <LinkIcon className="h-4 w-4" />
                echoalma.com/mentorship/
              </span>
              <Input
                value={form.profileSlug}
                onChange={(event) => onChange("profileSlug", slugify(event.target.value))}
                className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
                disabled={mentorExists}
                required
              />
            </div>
          </Field>
          <Field label="Gender" required>
            <Select value={form.gender} onChange={(event) => onChange("gender", event.target.value)} required>
              {genderOptions.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </Select>
          </Field>
          <Field label="Mentor headline" required>
            <Input
              value={form.headline}
              onChange={(event) => onChange("headline", event.target.value)}
              placeholder="Product leader helping students break into SaaS"
              required
            />
          </Field>
          <Field label="Current role" required>
            <Input value={form.currentRole} onChange={(event) => onChange("currentRole", event.target.value)} required />
          </Field>
          <Field label="Company" required>
            <Input value={form.company} onChange={(event) => onChange("company", event.target.value)} required />
          </Field>
          <Field label="Years of experience" required>
            <Input
              type="number"
              min="0"
              max="60"
              value={form.experienceYears}
              onChange={(event) => onChange("experienceYears", event.target.value)}
              required
            />
          </Field>
          <Field label="Location">
            <Input value={form.location} onChange={(event) => onChange("location", event.target.value)} placeholder="Bengaluru, India" />
          </Field>
          <Field label="Response time">
            <Select value={form.responseTime} onChange={(event) => onChange("responseTime", event.target.value)}>
              {responseTimes.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="About your mentorship" required>
          <TextArea
            rows={5}
            value={form.about}
            onChange={(event) => onChange("about", event.target.value)}
            placeholder="Share who you can help, what students can expect, and the outcomes you usually guide them toward."
            required
          />
        </Field>

        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Topics" required helper="Comma separated">
            <Input
              value={form.topics}
              onChange={(event) => onChange("topics", event.target.value)}
              placeholder="Placements, Product Management"
              required
            />
          </Field>
          <Field label="Skills" required helper="Comma separated">
            <Input
              value={form.skills}
              onChange={(event) => onChange("skills", event.target.value)}
              placeholder="React, System Design"
              required
            />
          </Field>
          <Field label="Languages" required helper="Comma separated">
            <Input value={form.languages} onChange={(event) => onChange("languages", event.target.value)} required />
          </Field>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Education">
            <Input
              value={form.education}
              onChange={(event) => onChange("education", event.target.value)}
              placeholder="MBA, IIM Indore | B.Tech, EchoAlma"
            />
          </Field>
          <Field label="Achievements">
            <Input
              value={form.achievements}
              onChange={(event) => onChange("achievements", event.target.value)}
              placeholder="Top mentor, 100+ students guided"
            />
          </Field>
          <ImageUploadField
            currentUrl={form.profileImageUrl}
            file={form.profileImageFile}
            label="Profile image"
            onChange={(file) => onChange("profileImageFile", file)}
          />
          <ImageUploadField
            currentUrl={form.coverImageUrl}
            file={form.coverImageFile}
            label="Cover image"
            onChange={(file) => onChange("coverImageFile", file)}
          />
        </div>

        <section className="space-y-3">
          <div>
            <h2 className="font-semibold">Available services</h2>
            <p className="text-sm text-muted-foreground">Enable at least one service and set duration or pricing.</p>
          </div>
          <div className="grid gap-3">
            {form.services.map((service, index) => (
              <div key={`${service.title}-${index}`} className="grid gap-3 rounded-md border p-4 lg:grid-cols-[auto_1fr_140px_140px] lg:items-center">
                <button
                  type="button"
                  onClick={() => onServiceChange(index, "isActive", !service.isActive)}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-md border",
                    service.isActive && "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  {service.isActive && <Check className="h-4 w-4" />}
                  <span className="sr-only">Toggle service</span>
                </button>
                <div className="grid gap-2">
                  <Input value={service.title} onChange={(event) => onServiceChange(index, "title", event.target.value)} required />
                  <Input
                    value={service.description}
                    onChange={(event) => onServiceChange(index, "description", event.target.value)}
                    placeholder="Short service description"
                  />
                </div>
                <Field label="Minutes">
                  <Input
                    type="number"
                    min="0"
                    value={service.durationMinutes}
                    onChange={(event) => onServiceChange(index, "durationMinutes", event.target.value)}
                  />
                </Field>
                <Field label="Price">
                  <Input
                    type="number"
                    min="0"
                    value={service.price}
                    onChange={(event) => onServiceChange(index, "price", event.target.value)}
                  />
                </Field>
              </div>
            ))}
          </div>
        </section>

        <Field label="Availability" required>
          <TextArea
            rows={3}
            value={form.availabilityNote}
            onChange={(event) => onChange("availabilityNote", event.target.value)}
            placeholder="Weekends after 6 PM, two slots per week, video calls preferred."
            required
          />
        </Field>

        <div className="grid gap-4 md:grid-cols-3">
          <Field label="LinkedIn URL">
            <Input value={form.linkedin} onChange={(event) => onChange("linkedin", event.target.value)} />
          </Field>
          <Field label="Portfolio URL">
            <Input value={form.portfolio} onChange={(event) => onChange("portfolio", event.target.value)} />
          </Field>
          <Field label="Intro video URL">
            <Input value={form.introVideo} onChange={(event) => onChange("introVideo", event.target.value)} />
          </Field>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : mentorExists ? "Save mentor details" : "Register as mentor"}
          </Button>
        </div>
      </form>
    </CardContent>
  </Card>
);

const Metric = ({ icon: Icon, label, value }) => (
  <div className="rounded-md border bg-card p-4">
    <div className="flex items-center gap-3">
      <span className="rounded-md bg-secondary p-2 text-primary">
        {createElement(Icon, { className: "h-4 w-4" })}
      </span>
      <div>
        <p className="text-xl font-bold">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  </div>
);

const DetailBlock = ({ icon: Icon, title, children }) => (
  <Card>
    <CardHeader className="pb-3">
      <CardTitle className="flex items-center gap-2 text-lg">
        {createElement(Icon, { className: "h-5 w-5 text-primary" })}
        {title}
      </CardTitle>
    </CardHeader>
    <CardContent>{children}</CardContent>
  </Card>
);

const ConductedSessionsPanel = ({ error, loading, sessions, visible }) => {
  if (!visible) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ListChecks className="h-5 w-5 text-primary" />
          Conducted Sessions
        </CardTitle>
        <CardDescription>Completed sessions are loaded from the mentor session records.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {loading && <p className="text-sm text-muted-foreground">Loading conducted sessions...</p>}
        {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm font-medium text-destructive">{error}</p>}
        {!loading && !error && !sessions.length && (
          <p className="rounded-md border bg-background px-4 py-3 text-sm text-muted-foreground">
            No completed sessions have been recorded yet.
          </p>
        )}
        {!loading &&
          !error &&
          sessions.map((session) => (
            <div key={session.id} className="rounded-md border bg-background p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{session.serviceTitle}</h3>
                    <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary">
                      {session.serviceType}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {session.menteeName}
                    {session.menteeEmail ? ` - ${session.menteeEmail}` : ""}
                  </p>
                </div>
                <span className="rounded-full bg-[#eaf7ef] px-2.5 py-1 text-xs font-semibold text-[#157347]">
                  Completed
                </span>
              </div>

              <div className="mt-4 grid gap-3 text-sm text-muted-foreground md:grid-cols-3">
                <span className="inline-flex items-center gap-2">
                  <CalendarCheck className="h-4 w-4 text-primary" />
                  {formatDateTime(session.scheduledAt)}
                </span>
                <span className="inline-flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  {session.durationMinutes} min
                </span>
                <span className="inline-flex items-center gap-2">
                  <Video className="h-4 w-4 text-primary" />
                  {session.meetingMode}
                </span>
              </div>

              {(session.outcome || session.notes || session.review) && (
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {(session.outcome || session.notes) && (
                    <div className="rounded-md border bg-card px-3 py-2 text-sm text-muted-foreground">
                      {session.outcome || session.notes}
                    </div>
                  )}
                  {session.review && (
                    <div className="rounded-md border bg-card px-3 py-2 text-sm">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-medium">Review</span>
                        <span className="rounded-full bg-[#087a45] px-2 py-0.5 text-xs font-bold text-white">
                          {formatRating(session.review.rating)}
                        </span>
                      </div>
                      <p className="mt-2 text-muted-foreground">{session.review.comment}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
      </CardContent>
    </Card>
  );
};

const ReviewsSection = ({ reviews, stats }) => {
  const averageRating = Number(stats?.averageRating || 0);
  const totalReviews = Number(stats?.totalReviews || reviews.length || 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Reviews</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-5 lg:grid-cols-[220px_1fr]">
        <div className="rounded-lg border bg-background p-5 text-center">
          <p className="text-4xl font-bold text-foreground">{formatRating(averageRating)}</p>
          <div className="mt-3">
            <RatingStars value={averageRating} className="h-5 w-5" />
          </div>
          <p className="mt-2 text-sm text-muted-foreground">Average Rating</p>
          <p className="mt-1 text-sm text-muted-foreground">({totalReviews} Reviews)</p>
        </div>

        <div className="max-h-[520px] overflow-auto rounded-lg border bg-background p-4">
          {!reviews.length && (
            <p className="rounded-md border bg-card px-4 py-3 text-sm text-muted-foreground">
              No reviews have been submitted yet.
            </p>
          )}
          <div className="space-y-5">
            {reviews.map((review) => (
              <div key={review.id} className="border-b pb-5 last:border-b-0 last:pb-0">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 gap-3">
                    <Avatar className="h-11 w-11">
                      <AvatarImage src={review.reviewerAvatarUrl} alt={review.reviewerName} />
                      <AvatarFallback>{review.reviewerName.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <h3 className="font-semibold">{review.reviewerName}</h3>
                      <p className="text-xs text-muted-foreground">{formatDateTime(review.reviewedAt)}</p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#087a45] px-2 py-1 text-xs font-bold text-white">
                    {formatRating(review.rating)}
                    <Star className="h-3 w-3 fill-white" />
                  </span>
                </div>
                <p className="mt-4 text-sm leading-6 text-muted-foreground">{review.comment}</p>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

const MentorDetails = ({
  mentor,
  onEdit,
  onStatusToggle,
  onToggleSessions,
  reviews,
  savingStatus,
  sessions,
  sessionsError,
  sessionsLoading,
  sessionsVisible,
}) => {
  const displayName = `${mentor.firstName} ${mentor.lastName}`.trim();
  const publicLink = `echoalma.com/mentorship/${mentor.profileSlug}`;
  const activeServices = mentor.services.filter((service) => service.isActive);
  const stats = mentor.stats || {};
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-lg border bg-card">
        <div className="h-36 bg-secondary">
          {mentor.coverImageUrl ? (
            <img src={mentor.coverImageUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="relative h-full overflow-hidden">
              <div className="absolute left-0 top-12 h-12 w-full rotate-[-8deg] border-y-8 border-accent/70" />
              <div className="absolute right-8 top-8 rounded-full bg-card/70 px-4 py-2 text-sm font-semibold text-primary">
                Mentor Panel
              </div>
            </div>
          )}
        </div>
        <div className="grid gap-5 p-6 lg:grid-cols-[1fr_auto]">
          <div className="flex flex-col gap-4 sm:flex-row">
            <Avatar className="-mt-16 h-28 w-28 border-4 border-card bg-card">
              <AvatarImage src={mentor.profileImageUrl || mentor.user?.profilePicture} alt={displayName} />
              <AvatarFallback className="text-2xl">{initials || "M"}</AvatarFallback>
            </Avatar>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-3xl font-bold">{displayName}</h1>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
                    mentor.status === "active"
                      ? "bg-[#eaf7ef] text-[#157347]"
                      : "bg-secondary text-muted-foreground",
                  )}
                >
                  <BadgeCheck className="h-3 w-3" />
                  {mentor.status === "active" ? "Available" : "Paused"}
                </span>
              </div>
              <p className="mt-2 max-w-3xl text-sm text-muted-foreground">{mentor.headline}</p>
              <div className="mt-3 flex flex-wrap gap-3 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Briefcase className="h-4 w-4" />
                  {mentor.currentRole} at {mentor.company}
                </span>
                {mentor.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {mentor.location}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {mentor.experienceYears} years of experience
                </span>
              </div>
              <div className="mt-4 inline-flex items-center gap-2 rounded-md border bg-background px-3 py-2 text-sm text-muted-foreground">
                <LinkIcon className="h-4 w-4 text-primary" />
                {publicLink}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-start gap-2 lg:justify-end">
            <Button type="button" variant="outline" onClick={onToggleSessions} disabled={sessionsLoading}>
              <ListChecks className="h-4 w-4" />
              {sessionsVisible ? "Hide sessions" : "View conducted sessions"}
            </Button>
            <Button type="button" variant="outline" onClick={onStatusToggle} disabled={savingStatus}>
              {mentor.status === "active" ? "Pause profile" : "Activate profile"}
            </Button>
            <Button type="button" onClick={onEdit}>
              <Edit2 className="h-4 w-4" />
              Edit details
            </Button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric icon={MessageCircle} label="Sessions completed" value={stats.sessionsCompleted || 0} />
        <Metric icon={Users} label="Mentee engagements" value={stats.menteeEngagements || 0} />
        <Metric
          icon={Star}
          label="Rating"
          value={stats.averageRating ? `${formatRating(stats.averageRating)}/5` : "New"}
        />
        <Metric icon={CalendarCheck} label="Attendance" value={`${stats.attendanceRate || 0}%`} />
      </section>

      <ConductedSessionsPanel
        error={sessionsError}
        loading={sessionsLoading}
        sessions={sessions}
        visible={sessionsVisible}
      />

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-6">
          <DetailBlock icon={User} title="About">
            <p className="whitespace-pre-line text-sm leading-7 text-muted-foreground">{mentor.about}</p>
          </DetailBlock>

          <DetailBlock icon={BookOpen} title="Topics">
            <PillList items={mentor.topics} emptyText="No topics added." />
          </DetailBlock>

          <DetailBlock icon={Award} title="Skills">
            <PillList items={mentor.skills} emptyText="No skills added." />
          </DetailBlock>

          <DetailBlock icon={Globe} title="Languages">
            <PillList items={mentor.languages} emptyText="No languages added." />
          </DetailBlock>
        </div>

        <div className="space-y-6">
          <DetailBlock icon={Video} title="Available Services">
            <div className="grid gap-3">
              {activeServices.map((service) => (
                <div key={service.title} className="rounded-md border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary">
                        {service.type}
                      </span>
                      <h3 className="mt-3 font-semibold">{service.title}</h3>
                      {service.description && (
                        <p className="mt-1 text-sm text-muted-foreground">{service.description}</p>
                      )}
                    </div>
                    <div className="text-right text-sm">
                      <p className="font-semibold">{service.price > 0 ? `Rs ${service.price}` : "Free"}</p>
                      <p className="text-muted-foreground">{service.durationMinutes} min</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </DetailBlock>

          <DetailBlock icon={Clock} title="Availability">
            <p className="whitespace-pre-line text-sm leading-7 text-muted-foreground">{mentor.availabilityNote}</p>
            <p className="mt-3 text-sm font-medium text-primary">{mentor.responseTime}</p>
          </DetailBlock>

          <DetailBlock icon={GraduationCap} title="Education and Achievements">
            <div className="space-y-3 text-sm text-muted-foreground">
              <p>{mentor.education || "No education details added."}</p>
              <p>{mentor.achievements || "No achievements added."}</p>
            </div>
          </DetailBlock>

          <DetailBlock icon={ExternalLink} title="Links">
            <div className="grid gap-2 text-sm">
              {[
                ["LinkedIn", mentor.socialLinks?.linkedin],
                ["Portfolio", mentor.socialLinks?.portfolio],
                ["Intro video", mentor.socialLinks?.introVideo],
              ].map(([label, href]) => (
                <div key={label} className="flex items-center justify-between gap-3 rounded-md border px-3 py-2">
                  <span className="text-muted-foreground">{label}</span>
                  {href ? (
                    <a href={href} target="_blank" rel="noreferrer" className="truncate font-medium text-primary">
                      {href}
                    </a>
                  ) : (
                    <span className="text-muted-foreground">Not added</span>
                  )}
                </div>
              ))}
            </div>
          </DetailBlock>
        </div>
      </section>

      <ReviewsSection reviews={reviews} stats={stats} />
    </div>
  );
};

export default function MentorshipPage() {
  const { user } = useSelector((state) => state.user);
  const [mentor, setMentor] = useState(null);
  const [mentorExists, setMentorExists] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [conductedSessions, setConductedSessions] = useState([]);
  const [sessionsVisible, setSessionsVisible] = useState(false);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [sessionsError, setSessionsError] = useState("");
  const [form, setForm] = useState(() => createEmptyForm(user));
  const [started, setStarted] = useState(false);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const isAlumni = user?.role?.toLowerCase() === "alumni";

  const userName = useMemo(() => user?.name || "Alumni Mentor", [user?.name]);

  useEffect(() => {
    const loadMentor = async () => {
      if (!user) return;

      if (!isAlumni) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const data = await getMyMentorProfile();
        setMentor(data.mentor);
        setMentorExists(Boolean(data.mentorExists));
        setReviews(data.reviews || []);
        setForm(formFromMentor(data.mentor, user));
      } catch (loadError) {
        setError(loadError.response?.data?.message || "Unable to load mentor details.");
        setForm(createEmptyForm(user));
      } finally {
        setLoading(false);
      }
    };

    loadMentor();
  }, [isAlumni, user]);

  const handleChange = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleServiceChange = (index, field, value) => {
    setForm((current) => ({
      ...current,
      services: current.services.map((service, serviceIndex) =>
        serviceIndex === index ? { ...service, [field]: value } : service,
      ),
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    const payload = {
      ...form,
      profileSlug: slugify(form.profileSlug),
      experienceYears: Number(form.experienceYears || 0),
      topics: textToList(form.topics),
      skills: textToList(form.skills),
      languages: textToList(form.languages),
      services: form.services.map((service) => ({
        ...service,
        durationMinutes: Number(service.durationMinutes || 0),
        price: Number(service.price || 0),
      })),
      socialLinks: {
        linkedin: form.linkedin,
        portfolio: form.portfolio,
        introVideo: form.introVideo,
      },
    };

    try {
      const saved = await saveMyMentorProfile(payload);
      setMentor(saved.mentor);
      setReviews(saved.reviews || []);
      setMentorExists(true);
      setForm(formFromMentor(saved.mentor, user));
      setStarted(false);
      setEditing(false);
      setMessage(saved.message || "Mentor details saved.");
    } catch (saveError) {
      setError(saveError.response?.data?.message || "Unable to save mentor details.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setError("");
    setMessage("");

    if (mentorExists) {
      setForm(formFromMentor(mentor, user));
      setEditing(false);
      return;
    }

    setStarted(false);
  };

  const handleStatusToggle = async () => {
    if (!mentor) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const nextStatus = mentor.status === "active" ? "paused" : "active";
      const saved = await updateMyMentorStatus(nextStatus);
      setMentor(saved.mentor);
      setReviews(saved.reviews || []);
      setForm(formFromMentor(saved.mentor, user));
      setMessage(saved.message || "Mentor status updated.");
    } catch (statusError) {
      setError(statusError.response?.data?.message || "Unable to update mentor status.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSessions = async () => {
    if (sessionsVisible) {
      setSessionsVisible(false);
      return;
    }

    setSessionsVisible(true);
    setSessionsError("");

    if (conductedSessions.length) return;

    setSessionsLoading(true);

    try {
      const sessions = await getMyConductedSessions();
      setConductedSessions(sessions);
    } catch (sessionError) {
      setSessionsError(sessionError.response?.data?.message || "Unable to load conducted sessions.");
    } finally {
      setSessionsLoading(false);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="rounded-md border bg-card px-5 py-4 text-sm text-muted-foreground shadow-sm">
          Loading mentorship panel...
        </div>
      </AppLayout>
    );
  }

  if (!isAlumni) {
    return <StudentMentorshipPage />;
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {message && <p className="rounded-md bg-[#eaf7ef] px-4 py-3 text-sm font-medium text-[#157347]">{message}</p>}
        {error && <p className="rounded-md bg-red-50 px-4 py-3 text-sm font-medium text-destructive">{error}</p>}

        {!mentorExists && !started && <MentorPromotion onStart={() => setStarted(true)} userName={userName} />}

        {(!mentorExists && started) || editing ? (
          <MentorForm
            form={form}
            mentorExists={mentorExists}
            onCancel={handleCancel}
            onChange={handleChange}
            onServiceChange={handleServiceChange}
            onSubmit={handleSubmit}
            saving={saving}
          />
        ) : null}

        {mentorExists && !editing && mentor && (
          <MentorDetails
            mentor={mentor}
            onEdit={() => {
              setForm(formFromMentor(mentor, user));
              setEditing(true);
            }}
            onStatusToggle={handleStatusToggle}
            onToggleSessions={handleToggleSessions}
            reviews={reviews}
            savingStatus={saving}
            sessions={conductedSessions}
            sessionsError={sessionsError}
            sessionsLoading={sessionsLoading}
            sessionsVisible={sessionsVisible}
          />
        )}
      </div>
    </AppLayout>
  );
}
