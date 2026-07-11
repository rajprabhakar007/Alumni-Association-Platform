import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  MapPin,
  MessageSquare,
  Send,
  Star,
  Video,
  X,
} from "lucide-react";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import {
  createMentorSessionReview,
  createMentorServiceOrder,
  getMentorBySlug,
  getMyMentorshipSessions,
  verifyMentorServicePayment,
} from "../api/mentorApi";
import AppLayout from "../app_layout";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { cn } from "../lib/utils";

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const mentorName = (mentor) => `${mentor?.firstName || ""} ${mentor?.lastName || ""}`.trim() || "Mentor";

const formatRating = (value) => {
  const rating = Number(value || 0);
  if (!rating) return "New";
  return Number.isInteger(rating) ? rating : rating.toFixed(1);
};

const formatPrice = (price) => (Number(price || 0) > 0 ? `Rs ${Number(price)}` : "Free");

const serviceVisualUrl =
  "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80";

const getDateOptions = () =>
  Array.from({ length: 14 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() + index + 1);
    date.setHours(0, 0, 0, 0);
    return date;
  });

const timeSlots = [
  "11:00 AM",
  "11:30 AM",
  "12:00 PM",
  "12:30 PM",
  "01:00 PM",
  "01:30 PM",
  "02:00 PM",
  "02:30 PM",
  "03:00 PM",
];

const toScheduledAt = (dateValue, timeValue) => {
  const date = new Date(dateValue);
  const [time, meridiem] = timeValue.split(" ");
  const [rawHour, minute] = time.split(":").map(Number);
  const hour = meridiem === "PM" && rawHour !== 12 ? rawHour + 12 : meridiem === "AM" && rawHour === 12 ? 0 : rawHour;

  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
};

const getServiceGroups = (services) => [
  { key: "all", label: "All", services },
  { key: "1:1 Call", label: "1:1 Call", services: services.filter((service) => service.type === "1:1 Call") },
  {
    key: "Query",
    label: "Query",
    services: services.filter((service) => ["Career Guidance", "Resume Review", "Mock Interview", "Portfolio Review"].includes(service.type)),
  },
  { key: "Resource", label: "Resources", services: services.filter((service) => service.type === "Resource") },
].filter((group) => group.services.length || group.key === "all");

const canReviewSession = (session) =>
  session.status === "completed" && session.attendanceStatus !== "missed" && !session.review;

const RatingInput = ({ value, onChange }) => (
  <div className="flex items-center gap-1">
    {[1, 2, 3, 4, 5].map((rating) => (
      <button
        key={rating}
        type="button"
        onClick={() => onChange(rating)}
        className="rounded-sm p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Star
          className={cn(
            "h-5 w-5",
            rating <= value ? "fill-[#f5b400] text-[#f5b400]" : "fill-secondary text-secondary",
          )}
        />
        <span className="sr-only">{rating} star</span>
      </button>
    ))}
  </div>
);

const BookingModal = ({
  dateOptions,
  onBook,
  onClose,
  processing,
  selectedDate,
  selectedService,
  selectedTime,
  setSelectedDate,
  setSelectedTime,
}) => {
  if (!selectedService) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !processing) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-5xl overflow-auto rounded-lg border bg-card shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-card px-5 py-4">
          <div>
            <p className="text-sm text-muted-foreground">Book mentorship service</p>
            <h2 className="text-xl font-semibold">{selectedService.title}</h2>
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={onClose} disabled={processing}>
            <X className="h-4 w-4" />
            <span className="sr-only">Close</span>
          </Button>
        </div>

        <div className="grid gap-6 p-5 lg:grid-cols-[1fr_360px]">
          <div className="space-y-5">
            <div className="h-56 overflow-hidden rounded-lg bg-secondary">
              <img src={serviceVisualUrl} alt="" className="h-full w-full object-cover" />
            </div>
            <div>
              <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary">
                {selectedService.type}
              </span>
              <h3 className="mt-4 text-2xl font-bold">{selectedService.title}</h3>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">
                {selectedService.description || "A focused mentorship service designed to help you move forward with clarity."}
              </p>
            </div>
            <div className="grid gap-3 text-sm text-muted-foreground sm:grid-cols-3">
              <span className="flex items-center gap-2 rounded-md border bg-background px-3 py-2">
                <Video className="h-4 w-4 text-primary" />
                {selectedService.type === "Resource" ? "Email delivery" : "Video call"}
              </span>
              <span className="flex items-center gap-2 rounded-md border bg-background px-3 py-2">
                <Clock className="h-4 w-4 text-primary" />
                {selectedService.durationMinutes} min
              </span>
              <span className="flex items-center gap-2 rounded-md border bg-background px-3 py-2">
                <CreditCard className="h-4 w-4 text-primary" />
                {formatPrice(selectedService.price)}
              </span>
            </div>
          </div>

          <div className="rounded-lg border bg-background p-4">
            <p className="text-xs font-medium uppercase text-muted-foreground">Step 1/2</p>
            <h3 className="mt-1 font-semibold">Select date and time</h3>
            <div className="mt-5">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <CalendarDays className="h-4 w-4 text-primary" />
                Date
              </p>
              <div className="grid grid-cols-3 gap-2">
                {dateOptions.slice(0, 9).map((date) => {
                  const value = date.toISOString();
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setSelectedDate(value)}
                      className={cn(
                        "rounded-md border bg-card px-3 py-2 text-sm",
                        selectedDate === value && "border-primary bg-secondary text-primary",
                      )}
                    >
                      {date.toLocaleDateString("default", { day: "2-digit", month: "short" })}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5">
              <p className="mb-3 text-sm font-semibold">Now select time</p>
              <div className="grid grid-cols-2 gap-2">
                {timeSlots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedTime(slot)}
                    className={cn(
                      "rounded-md border bg-card px-3 py-2 text-sm",
                      selectedTime === slot && "border-primary bg-secondary text-primary",
                    )}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <Button
              type="button"
              className="mt-6 w-full"
              disabled={!selectedDate || !selectedTime || processing}
              onClick={onBook}
            >
              <CreditCard className="h-4 w-4" />
              {processing ? "Opening Razorpay..." : `Book Now - ${formatPrice(selectedService.price)}`}
            </Button>
            <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
              Paid bookings are verified after Razorpay signature confirmation.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function MentorStudentProfilePage() {
  const { profileSlug } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.user);
  const canBookMentorship = user?.role?.toLowerCase() === "student";
  const [mentor, setMentor] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [selectedService, setSelectedService] = useState(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [studentSessions, setStudentSessions] = useState([]);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewDraft, setReviewDraft] = useState({
    sessionId: "",
    rating: 5,
    comment: "",
  });

  useEffect(() => {
    const loadMentor = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getMentorBySlug(profileSlug);
        const activeServices = (data.mentor?.services || []).filter((service) => service.isActive);
        setMentor({ ...data.mentor, services: activeServices });
        setReviews(data.reviews || []);
        setSelectedService(activeServices[0] || null);
        setSelectedDate(getDateOptions()[0]?.toISOString() || "");
        setSelectedTime(timeSlots[0]);
      } catch {
        setError("Mentor profile not found.");
      } finally {
        setLoading(false);
      }
    };

    loadMentor();
  }, [profileSlug]);

  useEffect(() => {
    const loadStudentSessions = async () => {
      if (!canBookMentorship || !mentor?.id) return;

      setReviewLoading(true);

      try {
        const sessions = await getMyMentorshipSessions();
        setStudentSessions(
          sessions.filter(
            (session) =>
              session.mentorProfileSlug === profileSlug ||
              session.mentor?.id === mentor.id ||
              session.mentor?._id === mentor.id,
          ),
        );
      } catch {
        setStudentSessions([]);
      } finally {
        setReviewLoading(false);
      }
    };

    loadStudentSessions();
  }, [canBookMentorship, mentor?.id, profileSlug]);

  const name = mentorName(mentor);
  const stats = mentor?.stats || {};
  const serviceGroups = useMemo(() => getServiceGroups(mentor?.services || []), [mentor?.services]);
  const visibleServices = serviceGroups.find((group) => group.key === activeTab)?.services || mentor?.services || [];
  const dateOptions = useMemo(() => getDateOptions(), []);
  const reviewableSessions = useMemo(() => studentSessions.filter(canReviewSession), [studentSessions]);

  const handleBookService = async () => {
    if (!canBookMentorship || !mentor || !selectedService || !selectedDate || !selectedTime) return;

    setProcessing(true);
    setMessage("");
    setError("");

    try {
      const scheduledAt = toScheduledAt(selectedDate, selectedTime);
      const orderResponse = await createMentorServiceOrder(mentor.profileSlug, {
        serviceTitle: selectedService.title,
        scheduledAt,
        meetingMode: selectedService.type === "Resource" ? "Email" : "Video call",
      });

      if (!orderResponse.order) {
        setMessage(orderResponse.message || "Mentorship service booked successfully.");
        setBookingOpen(false);
        setProcessing(false);
        return;
      }

      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        throw new Error("Unable to load Razorpay checkout.");
      }

      const checkout = new window.Razorpay({
        key: orderResponse.keyId,
        amount: orderResponse.order.amount,
        currency: orderResponse.order.currency,
        name: "EchoAlma Mentorship",
        description: selectedService.title,
        order_id: orderResponse.order.id,
        notes: {
          mentorId: mentor.id,
          serviceTitle: selectedService.title,
          sessionId: orderResponse.session?.id,
        },
        theme: {
          color: "#1f2a7a",
        },
        handler: async (paymentResponse) => {
          try {
            const response = await verifyMentorServicePayment(mentor.profileSlug, {
              sessionId: orderResponse.session?.id,
              ...paymentResponse,
            });
            setMessage(response.message || "Mentorship session booked successfully.");
            setBookingOpen(false);
          } catch (verifyError) {
            setError(verifyError.response?.data?.message || "Payment verification failed.");
          } finally {
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
          },
        },
      });

      checkout.open();
    } catch (bookingError) {
      setError(bookingError.response?.data?.message || bookingError.message || "Unable to start mentorship payment.");
      setProcessing(false);
    }
  };

  const openBookingModal = (service) => {
    if (!canBookMentorship) return;

    setSelectedService(service);
    setBookingOpen(true);
    setMessage("");
    setError("");
  };

  const handleStartReview = () => {
    const nextSession = reviewableSessions[0];

    if (!nextSession) return;

    setReviewDraft({
      sessionId: nextSession.id,
      rating: 5,
      comment: "",
    });
    setMessage("");
    setError("");
  };

  const handleSubmitReview = async (event) => {
    event.preventDefault();

    const sessionId = reviewDraft.sessionId || reviewableSessions[0]?.id;

    if (!sessionId || !reviewDraft.comment.trim()) return;

    setReviewSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await createMentorSessionReview(sessionId, {
        rating: reviewDraft.rating,
        comment: reviewDraft.comment,
      });
      const nextReview = response.review;

      setStudentSessions((current) =>
        current.map((session) => (session.id === sessionId ? { ...session, review: nextReview } : session)),
      );
      setReviews((current) => [nextReview, ...current]);
      setMentor((current) => {
        if (!current) return current;

        const stats = current.stats || {};
        const previousCount = Number(stats.totalReviews || 0);
        const previousAverage = Number(stats.averageRating || 0);
        const nextCount = previousCount + 1;
        const nextAverage = Math.round(((previousAverage * previousCount + nextReview.rating) / nextCount) * 10) / 10;

        return {
          ...current,
          stats: {
            ...stats,
            totalReviews: nextCount,
            averageRating: nextAverage,
          },
        };
      });
      setReviewDraft({ sessionId: "", rating: 5, comment: "" });
      setMessage(response.message || "Review submitted successfully.");
    } catch (reviewError) {
      setError(reviewError.response?.data?.message || "Unable to submit review.");
    } finally {
      setReviewSaving(false);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="rounded-md border bg-card px-5 py-4 text-sm text-muted-foreground">
          Loading mentor profile...
        </div>
      </AppLayout>
    );
  }

  if (error && !mentor) {
    return (
      <AppLayout>
        <div className="space-y-4">
          <Button variant="outline" onClick={() => navigate("/mentorship")}>
            <ArrowLeft className="h-4 w-4" />
            Back to mentors
          </Button>
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">{error}</CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <Button variant="outline" onClick={() => navigate("/mentorship")}>
          <ArrowLeft className="h-4 w-4" />
          Back to mentors
        </Button>

        {message && <p className="rounded-md bg-[#eaf7ef] px-4 py-3 text-sm font-medium text-[#157347]">{message}</p>}
        {error && <p className="rounded-md bg-red-50 px-4 py-3 text-sm font-medium text-destructive">{error}</p>}

        {bookingOpen && canBookMentorship && (
          <BookingModal
            dateOptions={dateOptions}
            onBook={handleBookService}
            onClose={() => setBookingOpen(false)}
            processing={processing}
            selectedDate={selectedDate}
            selectedService={selectedService}
            selectedTime={selectedTime}
            setSelectedDate={setSelectedDate}
            setSelectedTime={setSelectedTime}
          />
        )}

        <section className="grid gap-6 xl:grid-cols-[360px_1fr]">
          <Card className="overflow-hidden">
            <div className="h-28 bg-secondary">
              {mentor.coverImageUrl && <img src={mentor.coverImageUrl} alt="" className="h-full w-full object-cover" />}
            </div>
            <CardContent className="p-6 text-center">
              <Avatar className="-mt-20 mx-auto h-32 w-32 border-4 border-card bg-card">
                <AvatarImage src={mentor.profileImageUrl || mentor.user?.profilePicture} alt={name} />
                <AvatarFallback className="text-3xl">{name.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="mx-auto mt-3 inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
                <BadgeCheck className="h-3 w-3" />
                Available
              </span>
              <h1 className="mt-4 text-2xl font-bold">{name}</h1>
              <div className="mt-2 flex items-center justify-center gap-2 text-sm">
                <Star className="h-4 w-4 fill-[#f5b400] text-[#f5b400]" />
                <span>{formatRating(stats.averageRating)}</span>
                <span className="text-muted-foreground">({stats.totalReviews || 0} Reviews)</span>
              </div>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">{mentor.headline}</p>
              <div className="mt-5 space-y-3 border-t pt-5 text-left text-sm text-muted-foreground">
                <span className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-primary" />
                  {mentor.currentRole} at {mentor.company}
                </span>
                <span className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  {mentor.experienceYears || 0} years of experience
                </span>
                {mentor.location && (
                  <span className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    {mentor.location}
                  </span>
                )}
              </div>
              <div className="mt-5 flex justify-center gap-2">
                {mentor.socialLinks?.linkedin && (
                  <Button asChild variant="outline" size="icon">
                    <a href={mentor.socialLinks.linkedin} target="_blank" rel="noreferrer">
                      <ExternalLink className="h-4 w-4" />
                      <span className="sr-only">LinkedIn</span>
                    </a>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <section className="rounded-lg border bg-card p-6">
              <div className="grid gap-4 lg:grid-cols-[1fr_auto_auto] lg:items-center">
                <div>
                  <h2 className="text-xl font-bold">Available Services</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Choose a service and complete booking securely.</p>
                </div>
                <div className="rounded-md border bg-background px-4 py-3">
                  <p className="text-xl font-bold">{stats.menteeEngagements || 0}</p>
                  <p className="text-xs text-muted-foreground">Mentee Engagements</p>
                </div>
                <div className="rounded-md border bg-background px-4 py-3">
                  <p className="text-xl font-bold">{stats.attendanceRate || 0}%</p>
                  <p className="text-xs text-muted-foreground">Average Attendance</p>
                </div>
              </div>

              <div className="mt-5 flex w-fit flex-wrap rounded-full border bg-background p-1">
                {serviceGroups.map((group) => (
                  <button
                    key={group.key}
                    type="button"
                    onClick={() => setActiveTab(group.key)}
                    className={cn(
                      "rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors",
                      activeTab === group.key && "bg-primary text-primary-foreground",
                    )}
                  >
                    {group.label}
                  </button>
                ))}
              </div>

              <div className="mt-5 grid gap-4 lg:grid-cols-2">
                {visibleServices.map((service) => (
                  <div
                    key={service.title}
                    className={cn(
                      "rounded-lg border bg-secondary/40 p-5 transition-colors hover:border-primary",
                      selectedService?.title === service.title && bookingOpen && "border-primary bg-secondary",
                    )}
                  >
                    <span className="rounded-full bg-card px-2.5 py-1 text-xs font-semibold text-primary">
                      {service.type}
                    </span>
                    <h3 className="mt-4 text-lg font-semibold">{service.title}</h3>
                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{service.description}</p>
                    <div
                      className={cn(
                        "mt-4 grid items-center gap-3 rounded-full bg-card px-4 py-2 text-sm",
                        canBookMentorship ? "grid-cols-[1fr_auto_1fr]" : "grid-cols-2",
                      )}
                    >
                      <span className="inline-flex items-center gap-2 text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        {service.durationMinutes} min
                      </span>
                      {canBookMentorship && (
                        <Button type="button" size="sm" onClick={() => openBookingModal(service)}>
                          Book Now
                        </Button>
                      )}
                      <span className="text-right font-bold">{formatPrice(service.price)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <Card>
              <CardHeader>
                <CardTitle>About</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="whitespace-pre-line text-sm leading-7 text-muted-foreground">{mentor.about}</p>
                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <h3 className="font-semibold">Topics</h3>
                    <p className="mt-2 text-sm text-muted-foreground">{mentor.topics?.join(" | ") || "Not added"}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold">Skills</h3>
                    <p className="mt-2 text-sm text-muted-foreground">{mentor.skills?.join(" | ") || "Not added"}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold">Education</h3>
                    <p className="mt-2 text-sm text-muted-foreground">{mentor.education || "Not added"}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        <Card>
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle>Reviews</CardTitle>
                <CardDescription>Reviews from students who completed mentorship sessions.</CardDescription>
              </div>
              {canBookMentorship && reviewableSessions.length > 0 && !reviewDraft.sessionId && (
                <Button type="button" variant="outline" onClick={handleStartReview}>
                  <MessageSquare className="h-4 w-4" />
                  Write review
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {canBookMentorship && (
              <div className="md:col-span-2">
                {reviewLoading ? (
                  <p className="rounded-md border bg-background px-4 py-3 text-sm text-muted-foreground">
                    Checking your completed sessions...
                  </p>
                ) : reviewDraft.sessionId ? (
                  <form onSubmit={handleSubmitReview} className="space-y-3 rounded-md border bg-secondary/30 p-4">
                    <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
                      <label className="grid gap-2 text-sm font-medium">
                        Completed session
                        <select
                          value={reviewDraft.sessionId}
                          onChange={(event) =>
                            setReviewDraft((current) => ({ ...current, sessionId: event.target.value }))
                          }
                          className="h-10 rounded-md border bg-background px-3 text-sm font-normal"
                        >
                          {reviewableSessions.map((session) => (
                            <option key={session.id} value={session.id}>
                              {session.serviceTitle}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div>
                        <p className="mb-2 text-sm font-medium">Rating</p>
                        <RatingInput
                          value={reviewDraft.rating}
                          onChange={(rating) => setReviewDraft((current) => ({ ...current, rating }))}
                        />
                      </div>
                    </div>
                    <textarea
                      value={reviewDraft.comment}
                      onChange={(event) => setReviewDraft((current) => ({ ...current, comment: event.target.value }))}
                      placeholder="Share how this mentor helped you."
                      className="min-h-24 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      required
                    />
                    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setReviewDraft({ sessionId: "", rating: 5, comment: "" })}
                        disabled={reviewSaving}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" disabled={reviewSaving || !reviewDraft.comment.trim()}>
                        <Send className="h-4 w-4" />
                        {reviewSaving ? "Submitting..." : "Submit review"}
                      </Button>
                    </div>
                  </form>
                ) : reviewableSessions.length === 0 ? (
                  <p className="rounded-md border bg-background px-4 py-3 text-sm text-muted-foreground">
                    Complete a booked session with this mentor to write a review.
                  </p>
                ) : null}
              </div>
            )}
            {reviews.length === 0 && <p className="text-sm text-muted-foreground md:col-span-2">No reviews yet.</p>}
            {reviews.slice(0, 4).map((review) => (
              <div key={review.id} className="rounded-md border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={review.reviewerAvatarUrl} alt={review.reviewerName} />
                      <AvatarFallback>{review.reviewerName.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-semibold">{review.reviewerName}</h3>
                      <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        {formatRating(review.rating)}
                        <Star className="h-3 w-3 fill-[#f5b400] text-[#f5b400]" />
                        rating
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#087a45] px-2 py-1 text-xs font-bold text-white">
                    {formatRating(review.rating)}
                    <Star className="h-3 w-3 fill-white text-white" />
                  </span>
                </div>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{review.comment}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
