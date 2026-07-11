import { useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  CalendarCheck,
  CheckCircle2,
  Clock,
  MessageSquare,
  Search,
  Send,
  Star,
  UserRoundCheck,
  Users,
  X,
} from "lucide-react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  createMentorSessionReview,
  getMentors,
  getMyMentorshipSessions,
} from "../api/mentorApi";
import AppLayout from "../app_layout";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { cn } from "../lib/utils";

const mentorName = (mentor) => `${mentor.firstName || ""} ${mentor.lastName || ""}`.trim() || "Mentor";

const formatRating = (value) => {
  const rating = Number(value || 0);
  if (!rating) return "New";
  return Number.isInteger(rating) ? rating : rating.toFixed(1);
};

const firstActiveService = (mentor) => mentor.services?.find((service) => service.isActive);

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

const canReviewSession = (session) =>
  session.status === "completed" && session.attendanceStatus !== "missed" && !session.review;

const sessionStatusStyles = {
  scheduled: "bg-secondary text-muted-foreground",
  completed: "bg-green-50 text-green-700",
  cancelled: "bg-red-50 text-destructive",
  "no-show": "bg-secondary text-primary",
};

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

export default function StudentMentorshipPage() {
  const { user } = useSelector((state) => state.user);
  const isStudent = user?.role?.toLowerCase() === "student";
  const [mentors, setMentors] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [bookingsOpen, setBookingsOpen] = useState(false);
  const [sessionsLoaded, setSessionsLoaded] = useState(false);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [error, setError] = useState("");
  const [sessionsError, setSessionsError] = useState("");
  const [message, setMessage] = useState("");
  const [reviewDraft, setReviewDraft] = useState({
    sessionId: "",
    rating: 5,
    comment: "",
  });
  const [reviewSaving, setReviewSaving] = useState(false);

  useEffect(() => {
    const loadMentors = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getMentors();
        setMentors(data);
      } catch {
        setError("Unable to load mentors right now.");
      } finally {
        setLoading(false);
      }
    };

    loadMentors();
  }, []);

  const filteredMentors = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) return mentors;

    return mentors.filter((mentor) =>
      [
        mentorName(mentor),
        mentor.headline,
        mentor.currentRole,
        mentor.company,
        mentor.location,
        ...(mentor.topics || []),
        ...(mentor.skills || []),
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(normalizedQuery)),
    );
  }, [mentors, query]);

  const loadSessions = async () => {
    if (!isStudent) return;

    setSessionsLoading(true);
    setSessionsError("");

    try {
      const data = await getMyMentorshipSessions();
      setSessions(data);
      setSessionsLoaded(true);
    } catch {
      setSessionsError("Unable to load your mentorship sessions right now.");
    } finally {
      setSessionsLoading(false);
    }
  };

  const handleOpenBookings = () => {
    if (!isStudent) return;

    setBookingsOpen(true);
    setMessage("");
    if (!sessionsLoaded) {
      loadSessions();
    }
  };

  const handleStartReview = (session) => {
    setMessage("");
    setSessionsError("");
    setReviewDraft({
      sessionId: session.id,
      rating: 5,
      comment: "",
    });
  };

  const handleSubmitReview = async (event) => {
    event.preventDefault();
    setReviewSaving(true);
    setMessage("");
    setSessionsError("");

    try {
      const response = await createMentorSessionReview(reviewDraft.sessionId, {
        rating: reviewDraft.rating,
        comment: reviewDraft.comment,
      });

      setSessions((current) =>
        current.map((session) =>
          session.id === reviewDraft.sessionId ? { ...session, review: response.review } : session,
        ),
      );
      setReviewDraft({ sessionId: "", rating: 5, comment: "" });
      setMessage(response.message || "Review submitted successfully.");
    } catch (reviewError) {
      setSessionsError(reviewError.response?.data?.message || "Unable to submit review.");
    } finally {
      setReviewSaving(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <section className="rounded-lg border bg-card p-6">
          <div className="grid gap-5 lg:grid-cols-[1fr_360px] lg:items-end">
            <div>
              <p className="text-sm font-semibold text-primary">Mentorship</p>
              <h1 className="mt-2 text-3xl font-bold">Find alumni mentors</h1>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                Browse listed mentors, open a profile, choose a service, and complete booking securely through Razorpay.
              </p>
            </div>
            <div className="space-y-3">
              {isStudent && (
                <Button type="button" onClick={handleOpenBookings} className="w-full">
                  <CalendarCheck className="h-4 w-4" />
                  My bookings
                </Button>
              )}
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search mentors, topics, skills..."
                  className="pl-9"
                />
              </div>
            </div>
          </div>
        </section>

        {message && <p className="rounded-md bg-[#eaf7ef] px-4 py-3 text-sm font-medium text-[#157347]">{message}</p>}

        {isStudent && bookingsOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !reviewSaving) setBookingsOpen(false);
            }}
          >
            <div className="max-h-[90vh] w-full max-w-6xl overflow-auto rounded-lg border bg-card shadow-xl">
              <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b bg-card px-5 py-4">
                <div>
                  <h2 className="flex items-center gap-2 text-xl font-bold">
                    <MessageSquare className="h-5 w-5 text-primary" />
                    My mentorship sessions
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Review completed mentorship sessions and keep track of your bookings.
                  </p>
                </div>
                <Button type="button" variant="ghost" size="icon" onClick={() => setBookingsOpen(false)} disabled={reviewSaving}>
                  <X className="h-4 w-4" />
                  <span className="sr-only">Close bookings</span>
                </Button>
              </div>
              <div className="space-y-4 p-5">
            {sessionsLoading && (
              <p className="rounded-md border bg-background px-4 py-3 text-sm text-muted-foreground">
                Loading your mentorship sessions...
              </p>
            )}
            {sessionsError && (
              <p className="rounded-md bg-red-50 px-4 py-3 text-sm font-medium text-destructive">{sessionsError}</p>
            )}
            {!sessionsLoading && !sessionsError && sessions.length === 0 && (
              <p className="rounded-md border bg-background px-4 py-3 text-sm text-muted-foreground">
                You have not booked any mentorship sessions yet.
              </p>
            )}
            {!sessionsLoading &&
              sessions.map((session) => {
                const isWritingReview = reviewDraft.sessionId === session.id;

                return (
                  <div key={session.id} className="rounded-md border bg-background p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold">{session.serviceTitle}</h3>
                          <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary">
                            {session.serviceType}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {session.mentorProfileSlug ? (
                            <Link to={`/mentorship/${session.mentorProfileSlug}`} className="font-medium text-primary">
                              {session.mentorName}
                            </Link>
                          ) : (
                            session.mentorName
                          )}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "w-fit rounded-full px-2.5 py-1 text-xs font-semibold capitalize",
                          sessionStatusStyles[session.status] || "bg-secondary text-muted-foreground",
                        )}
                      >
                        {session.status}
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
                        <CheckCircle2 className="h-4 w-4 text-primary" />
                        {session.paymentStatus || "booking"} payment
                      </span>
                    </div>

                    {session.review && (
                      <div className="mt-4 rounded-md border bg-card px-3 py-2 text-sm">
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-medium">Your review</span>
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#087a45] px-2 py-1 text-xs font-bold text-white">
                            {formatRating(session.review.rating)}
                            <Star className="h-3 w-3 fill-white" />
                          </span>
                        </div>
                        <p className="mt-2 text-muted-foreground">{session.review.comment}</p>
                      </div>
                    )}

                    {canReviewSession(session) && !isWritingReview && (
                      <Button type="button" variant="outline" className="mt-4" onClick={() => handleStartReview(session)}>
                        <MessageSquare className="h-4 w-4" />
                        Write review
                      </Button>
                    )}

                    {isWritingReview && (
                      <form onSubmit={handleSubmitReview} className="mt-4 space-y-3 rounded-md border bg-card p-4">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-sm font-medium">Rate this mentorship session</p>
                          <RatingInput
                            value={reviewDraft.rating}
                            onChange={(rating) => setReviewDraft((current) => ({ ...current, rating }))}
                          />
                        </div>
                        <textarea
                          value={reviewDraft.comment}
                          onChange={(event) =>
                            setReviewDraft((current) => ({ ...current, comment: event.target.value }))
                          }
                          placeholder="Share how this mentor helped you."
                          className="min-h-24 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          required
                        />
                        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setReviewDraft({ sessionId: "", rating: 5, comment: "" })}
                          >
                            Cancel
                          </Button>
                          <Button type="submit" disabled={reviewSaving || !reviewDraft.comment.trim()}>
                            <Send className="h-4 w-4" />
                            {reviewSaving ? "Submitting..." : "Submit review"}
                          </Button>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })}
              </div>
            </div>
          </div>
        )}

        {loading && <p className="rounded-md border bg-card px-4 py-3 text-sm text-muted-foreground">Loading mentors...</p>}
        {error && <p className="rounded-md bg-red-50 px-4 py-3 text-sm font-medium text-destructive">{error}</p>}

        {!loading && !error && (
          <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {filteredMentors.map((mentor) => {
              const name = mentorName(mentor);
              const service = firstActiveService(mentor);
              const stats = mentor.stats || {};

              return (
                <Card key={mentor.id} className="overflow-hidden transition-colors hover:border-primary">
                  <div className="h-16 bg-secondary">
                    {mentor.coverImageUrl && (
                      <img src={mentor.coverImageUrl} alt="" className="h-full w-full object-cover" />
                    )}
                  </div>
                  <CardContent className="p-5">
                    <div className="-mt-12 flex items-end justify-between gap-3">
                      <Avatar className="h-20 w-20 border-4 border-card bg-card">
                        <AvatarImage src={mentor.profileImageUrl || mentor.user?.profilePicture} alt={name} />
                        <AvatarFallback>{name.charAt(0).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <span className="rounded-full bg-secondary p-2 text-primary">
                        <UserRoundCheck className="h-4 w-4" />
                      </span>
                    </div>

                    <CardTitle className="mt-4 text-lg">{name}</CardTitle>
                    <div className="mt-2 flex items-center gap-2 text-sm">
                      <Star className="h-4 w-4 fill-[#f5b400] text-[#f5b400]" />
                      <span>{formatRating(stats.averageRating)}</span>
                      <span className="text-muted-foreground">({stats.totalReviews || 0} Reviews)</span>
                    </div>
                    <p className="mt-3 line-clamp-3 text-sm leading-6 text-muted-foreground">
                      {mentor.headline || `${mentor.currentRole} at ${mentor.company}`}
                    </p>
                    <div className="mt-4 grid gap-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-2">
                        <Briefcase className="h-3.5 w-3.5 text-primary" />
                        {mentor.experienceYears || 0} years experience
                      </span>
                      {service && (
                        <span className="inline-flex items-center gap-2">
                          <Clock className="h-3.5 w-3.5 text-primary" />
                          Starts at {service.price > 0 ? `Rs ${service.price}` : "Free"}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-2">
                        <Users className="h-3.5 w-3.5 text-primary" />
                        {stats.menteeEngagements || 0} mentee engagements
                      </span>
                    </div>
                    <Button asChild variant="outline" className="mt-5 w-full">
                      <Link to={`/mentorship/${mentor.profileSlug}`}>View Profile</Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </section>
        )}

        {!loading && !error && filteredMentors.length === 0 && (
          <p className="rounded-md border bg-card px-4 py-3 text-sm text-muted-foreground">
            No mentors match your search yet.
          </p>
        )}
      </div>
    </AppLayout>
  );
}
