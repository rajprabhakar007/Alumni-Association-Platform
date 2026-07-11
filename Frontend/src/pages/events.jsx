import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock, MapPin, Plus, Search, Users } from "lucide-react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { createEvent, getEvents, getRegisteredEvents } from "../api/platformApi";
import AppLayout from "../app_layout";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";

const emptyEvent = {
  title: "",
  date: "",
  time: "",
  location: "",
  format: "On campus",
  type: "upcoming",
  category: "",
  seats: "",
  description: "",
};

const formatDate = (value) => {
  if (!value) return "Date not set";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date not set" : date.toLocaleDateString();
};

const formatMonth = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "TBD" : date.toLocaleString("default", { month: "short" });
};

const formatDay = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "--" : date.getDate();
};

export default function EventsPage() {
  const { user } = useSelector((state) => state.user);
  const [events, setEvents] = useState([]);
  const [registeredEvents, setRegisteredEvents] = useState([]);
  const [activeType, setActiveType] = useState("upcoming");
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showRegisteredEvents, setShowRegisteredEvents] = useState(false);
  const [eventForm, setEventForm] = useState(emptyEvent);
  const [imageFile, setImageFile] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [loadingRegisteredEvents, setLoadingRegisteredEvents] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const userRole = user?.role?.toLowerCase();
  const canCreateEvent = userRole === "admin";
  const canViewRegisteredEvents = ["alumni", "student"].includes(userRole);

  useEffect(() => {
    const loadEvents = async () => {
      const data = await getEvents();
      setEvents(data);
    };

    loadEvents();
  }, []);

  const visibleEvents = useMemo(() => {
    const normalizedQuery = query.toLowerCase();
    const sourceEvents = showRegisteredEvents ? registeredEvents : events;

    return sourceEvents.filter((event) => {
      const matchesType = event.type === activeType;
      const matchesQuery =
        !normalizedQuery ||
        [event.title, event.location, event.format, event.category, event.description]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(normalizedQuery));

      return matchesType && matchesQuery;
    });
  }, [activeType, events, query, registeredEvents, showRegisteredEvents]);

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setEventForm((current) => ({ ...current, [name]: value }));
  };

  const handleImageChange = (event) => {
    setImageFile(event.target.files?.[0] || null);
  };

  const handleToggleRegisteredEvents = async () => {
    const shouldShowRegistered = !showRegisteredEvents;
    setShowRegisteredEvents(shouldShowRegistered);
    setMessage("");

    if (shouldShowRegistered) {
      setLoadingRegisteredEvents(true);

      try {
        const data = await getRegisteredEvents();
        setRegisteredEvents(data);
      } catch (error) {
        setMessageType("error");
        setMessage(error.response?.data?.message || "Unable to load registered events.");
      } finally {
        setLoadingRegisteredEvents(false);
      }
    }
  };

  const handleCreateEvent = async (event) => {
    event.preventDefault();

    if (!canCreateEvent) {
      setShowForm(false);
      return;
    }

    const payload = new FormData();
    Object.entries(eventForm).forEach(([key, value]) => {
      if (value) {
        payload.append(key, value);
      }
    });

    if (imageFile) {
      payload.append("image", imageFile);
    }

    setSubmitting(true);
    setMessage("");

    try {
      const savedEvent = await createEvent(payload);

      setEvents((current) => [savedEvent, ...current]);
      setEventForm(emptyEvent);
      setImageFile(null);
      setFileInputKey((current) => current + 1);
      setShowForm(false);
      setMessageType("success");
      setMessage("Event created successfully.");
    } catch (error) {
      setMessageType("error");
      setMessage(error.response?.data?.message || "Unable to create event. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-primary">Events and Reunions</p>
            <h1 className="mt-2 text-3xl font-bold">Keep alumni engaged through events, workshops, and reunions.</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Announce, discover, and register for campus events, chapter meetups, webinars, and batch reunions.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            {canViewRegisteredEvents && (
              <Button variant="outline" onClick={handleToggleRegisteredEvents}>
                <CalendarDays className="h-4 w-4" />
                {showRegisteredEvents ? "All events" : "Registered events"}
              </Button>
            )}
            {canCreateEvent && (
              <Button onClick={() => setShowForm((current) => !current)}>
                <Plus className="h-4 w-4" />
                {showForm ? "Close form" : "Create event"}
              </Button>
            )}
          </div>
        </section>

        {message && (
          <p
            className={`rounded-md px-3 py-2 text-sm ${
              messageType === "error" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
            }`}
          >
            {message}
          </p>
        )}

        {canCreateEvent && showForm && (
          <Card>
            <CardHeader>
              <CardTitle>Create event</CardTitle>
              <CardDescription>Add the schedule, venue, capacity, and event image.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateEvent} className="grid gap-4 md:grid-cols-2">
                <Input
                  name="title"
                  value={eventForm.title}
                  onChange={handleFormChange}
                  placeholder="Event title"
                  required
                />
                <Input
                  name="location"
                  value={eventForm.location}
                  onChange={handleFormChange}
                  placeholder="Location or meeting link"
                  required
                />
                <Input name="date" type="date" value={eventForm.date} onChange={handleFormChange} required />
                <Input name="time" type="time" value={eventForm.time} onChange={handleFormChange} required />
                <select
                  name="format"
                  value={eventForm.format}
                  onChange={handleFormChange}
                  className="h-10 rounded-md border bg-background px-3 text-sm"
                >
                  <option>On campus</option>
                  <option>Virtual</option>
                  <option>Hybrid</option>
                  <option>Chapter meetup</option>
                </select>
                <select
                  name="type"
                  value={eventForm.type}
                  onChange={handleFormChange}
                  className="h-10 rounded-md border bg-background px-3 text-sm"
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="past">Past</option>
                </select>
                <Input
                  name="category"
                  value={eventForm.category}
                  onChange={handleFormChange}
                  placeholder="Category"
                />
                <Input
                  name="seats"
                  type="number"
                  min="1"
                  value={eventForm.seats}
                  onChange={handleFormChange}
                  placeholder="Seats"
                  required
                />
                <Input
                  key={fileInputKey}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageChange}
                  className="cursor-pointer md:col-span-2"
                />
                <textarea
                  name="description"
                  value={eventForm.description}
                  onChange={handleFormChange}
                  placeholder="Event description"
                  required
                  className="min-h-24 rounded-md border bg-background px-3 py-2 text-sm outline-none md:col-span-2"
                />
                <Button type="submit" className="md:col-span-2" disabled={submitting}>
                  {submitting ? "Creating..." : "Publish event"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {["upcoming", "past"].map((type) => (
              <Button
                key={type}
                variant={activeType === type ? "default" : "outline"}
                onClick={() => setActiveType(type)}
              >
                {type === "upcoming" ? "Upcoming events" : "Past events"}
              </Button>
            ))}
          </div>
          <div className="relative w-full lg:max-w-sm">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search events..."
              className="pl-9"
            />
          </div>
        </div>

        {showRegisteredEvents && (
          <div className="rounded-md border bg-card px-4 py-3 text-sm text-muted-foreground">
            {loadingRegisteredEvents
              ? "Loading registered events..."
              : "Showing events you have registered for."}
          </div>
        )}

        <section className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleEvents.map((event) => (
            <Link key={event.id} to={`/events/${event.id}`} className="block h-full">
              <Card className="flex h-full min-h-[520px] flex-col overflow-hidden transition-colors hover:border-primary">
                <div className="relative h-44 bg-secondary">
                  {event.imageUrl ? (
                    <img src={event.imageUrl} alt={event.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-primary">
                      <CalendarDays className="h-12 w-12" />
                    </div>
                  )}
                  <div className="absolute left-3 top-3 flex h-16 w-16 flex-col items-center justify-center rounded-md bg-card text-primary shadow-sm">
                    <span className="text-xs font-semibold">{formatMonth(event.date)}</span>
                    <span className="text-xl font-bold">{formatDay(event.date)}</span>
                  </div>
                </div>
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <CardTitle
                        className="text-lg leading-6"
                        style={{
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {event.title}
                      </CardTitle>
                      <CardDescription className="mt-2 truncate">{event.category || event.format}</CardDescription>
                    </div>
                    <span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-primary">
                      {event.type}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col gap-4">
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4 shrink-0" />
                      <span>{formatDate(event.date)}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <Clock className="h-4 w-4 shrink-0" />
                      <span>{event.time}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 shrink-0" />
                      <span className="truncate">{event.location}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <Users className="h-4 w-4 shrink-0" />
                      <span>
                        {event.registrations?.length || 0}/{event.seats} registered
                      </span>
                    </span>
                  </div>
                  <p
                    className="text-sm text-muted-foreground"
                    style={{
                      display: "-webkit-box",
                      WebkitLineClamp: 4,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {event.description}
                  </p>
                  <div className="mt-auto flex min-h-8 flex-wrap gap-2">
                    <span className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground">
                      {event.format}
                    </span>
                    {event.category && (
                      <span className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground">
                        {event.category}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </section>

        {visibleEvents.length === 0 && (
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">
              {showRegisteredEvents
                ? "You have not registered for any events yet."
                : "No events found. Admins can create the first event."}
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
