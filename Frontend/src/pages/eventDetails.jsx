import { createElement, useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, Clock, Layers, MapPin, Pencil, Trash2, User, Users } from "lucide-react";
import { useSelector } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  deleteEvent,
  getEventById,
  getEventRegistrations,
  registerForEvent,
  updateEvent,
} from "../api/platformApi";
import AppLayout from "../app_layout";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";

const formatDate = (value) => {
  if (!value) return "Not specified";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not specified" : date.toLocaleDateString();
};

const toDateInputValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

const getUserId = (value) => {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value._id || value.id || "";
};

const hasRegistration = (registrations = [], userId) =>
  Boolean(userId) && registrations.some((registration) => getUserId(registration.user) === userId);

export default function EventDetailsPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.user);
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showEditForm, setShowEditForm] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [editImageFile, setEditImageFile] = useState(null);
  const [editFileInputKey, setEditFileInputKey] = useState(0);
  const [actionMessage, setActionMessage] = useState("");
  const [actionMessageType, setActionMessageType] = useState("success");
  const [processingAction, setProcessingAction] = useState("");
  const [registrations, setRegistrations] = useState([]);
  const [loadingRegistrations, setLoadingRegistrations] = useState(false);
  const userRole = user?.role?.toLowerCase();
  const canManageEvent = userRole === "admin";

  useEffect(() => {
    let isMounted = true;

    const loadEvent = async () => {
      try {
        const data = await getEventById(eventId);

        if (isMounted) {
          setEvent(data);
          setError("");
        }
      } catch {
        if (isMounted) {
          setError("Event not found.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadEvent();

    return () => {
      isMounted = false;
    };
  }, [eventId]);

  useEffect(() => {
    if (!canManageEvent || !eventId) return;

    let isMounted = true;

    const loadRegistrations = async () => {
      setLoadingRegistrations(true);

      try {
        const data = await getEventRegistrations(eventId);

        if (isMounted) {
          setRegistrations(data);
        }
      } catch {
        if (isMounted) {
          setRegistrations([]);
        }
      } finally {
        if (isMounted) {
          setLoadingRegistrations(false);
        }
      }
    };

    loadRegistrations();

    return () => {
      isMounted = false;
    };
  }, [canManageEvent, eventId]);

  if (loading) {
    return (
      <AppLayout>
        <div className="rounded-md border bg-card px-6 py-5 text-sm text-muted-foreground">
          Loading event details...
        </div>
      </AppLayout>
    );
  }

  if (error || !event) {
    return (
      <AppLayout>
        <div className="space-y-4">
          <Button asChild variant="outline">
            <Link to="/events">
              <ArrowLeft className="h-4 w-4" />
              Back to events
            </Link>
          </Button>
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">
              {error || "Event not found."}
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  const currentUserId = getUserId(user);
  const canRegister = ["alumni", "student"].includes(userRole);
  const registered = hasRegistration(event.registrations, currentUserId);
  const registrationCount = event.registrations?.length || 0;
  const isFull = registrationCount >= Number(event.seats || 0);
  const isPast = event.type === "past";
  const detailItems = [
    { icon: CalendarDays, label: "Date", value: formatDate(event.date) },
    { icon: Clock, label: "Time", value: event.time },
    { icon: MapPin, label: "Location", value: event.location },
    { icon: Layers, label: "Format", value: event.format },
    { icon: Users, label: "Registered", value: `${registrationCount}/${event.seats}` },
    { icon: User, label: "Created by", value: event.createdBy?.name || "Admin" },
  ];

  const openEditForm = () => {
    setEditForm({
      title: event.title || "",
      date: toDateInputValue(event.date),
      time: event.time || "",
      location: event.location || "",
      format: event.format || "On campus",
      type: event.type || "upcoming",
      category: event.category || "",
      seats: event.seats || "",
      description: event.description || "",
    });
    setEditImageFile(null);
    setEditFileInputKey((current) => current + 1);
    setShowEditForm(true);
    setActionMessage("");
  };

  const handleEditFormChange = (event) => {
    const { name, value } = event.target;
    setEditForm((current) => ({ ...current, [name]: value }));
  };

  const handleEditImageChange = (event) => {
    setEditImageFile(event.target.files?.[0] || null);
  };

  const handleRegister = async () => {
    setProcessingAction("register");
    setActionMessage("");

    try {
      const response = await registerForEvent(event.id);
      setEvent(response.event);
      if (canManageEvent) {
        setRegistrations(response.event.registrations || []);
      }
      setActionMessageType("success");
      setActionMessage(response.message || "Event registration saved.");
    } catch (err) {
      setActionMessageType("error");
      setActionMessage(err.response?.data?.message || "Unable to register for this event.");
    } finally {
      setProcessingAction("");
    }
  };

  const handleUpdateEvent = async (event) => {
    event.preventDefault();
    setProcessingAction("update");
    setActionMessage("");

    const payload = new FormData();
    Object.entries(editForm).forEach(([key, value]) => {
      payload.append(key, value ?? "");
    });

    if (editImageFile) {
      payload.append("image", editImageFile);
    }

    try {
      const response = await updateEvent(eventId, payload);
      setEvent(response.event);
      if (canManageEvent) {
        setRegistrations(response.event.registrations || []);
      }
      setShowEditForm(false);
      setEditImageFile(null);
      setActionMessageType("success");
      setActionMessage(response.message || "Event updated successfully.");
    } catch (err) {
      setActionMessageType("error");
      setActionMessage(err.response?.data?.message || "Unable to update this event.");
    } finally {
      setProcessingAction("");
    }
  };

  const handleDeleteEvent = async () => {
    if (!window.confirm("Delete this event?")) return;

    setProcessingAction("delete");
    setActionMessage("");

    try {
      await deleteEvent(event.id);
      navigate("/events", { replace: true });
    } catch (err) {
      setActionMessageType("error");
      setActionMessage(err.response?.data?.message || "Unable to delete this event.");
      setProcessingAction("");
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <Button asChild variant="outline">
          <Link to="/events">
            <ArrowLeft className="h-4 w-4" />
            Back to events
          </Link>
        </Button>

        {canManageEvent && showEditForm && (
          <Card>
            <CardHeader>
              <CardTitle>Edit event</CardTitle>
              <CardDescription>Update the schedule, capacity, details, or event image.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateEvent} className="grid gap-4 md:grid-cols-2">
                <Input name="title" value={editForm.title || ""} onChange={handleEditFormChange} required />
                <Input name="location" value={editForm.location || ""} onChange={handleEditFormChange} required />
                <Input name="date" type="date" value={editForm.date || ""} onChange={handleEditFormChange} required />
                <Input name="time" type="time" value={editForm.time || ""} onChange={handleEditFormChange} required />
                <select
                  name="format"
                  value={editForm.format || "On campus"}
                  onChange={handleEditFormChange}
                  className="h-10 rounded-md border bg-background px-3 text-sm"
                >
                  <option>On campus</option>
                  <option>Virtual</option>
                  <option>Hybrid</option>
                  <option>Chapter meetup</option>
                </select>
                <select
                  name="type"
                  value={editForm.type || "upcoming"}
                  onChange={handleEditFormChange}
                  className="h-10 rounded-md border bg-background px-3 text-sm"
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="past">Past</option>
                </select>
                <Input name="category" value={editForm.category || ""} onChange={handleEditFormChange} />
                <Input
                  name="seats"
                  type="number"
                  min="1"
                  value={editForm.seats || ""}
                  onChange={handleEditFormChange}
                  required
                />
                <Input
                  key={editFileInputKey}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleEditImageChange}
                  className="cursor-pointer md:col-span-2"
                />
                <textarea
                  name="description"
                  value={editForm.description || ""}
                  onChange={handleEditFormChange}
                  required
                  className="min-h-24 rounded-md border bg-background px-3 py-2 text-sm outline-none md:col-span-2"
                />
                <div className="flex flex-col gap-2 md:col-span-2 sm:flex-row">
                  <Button type="submit" disabled={processingAction === "update"}>
                    {processingAction === "update" ? "Saving..." : "Save changes"}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setShowEditForm(false)}>
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <Card className="overflow-hidden">
            <div className="h-72 bg-secondary">
              {event.imageUrl ? (
                <img src={event.imageUrl} alt={event.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-primary">
                  <CalendarDays className="h-16 w-16" />
                </div>
              )}
            </div>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-primary">{event.category || event.format}</p>
                  <CardTitle className="mt-2 text-3xl leading-tight">{event.title}</CardTitle>
                  <CardDescription className="mt-2">{event.location}</CardDescription>
                </div>
                <span className="w-fit rounded-full bg-secondary px-3 py-1 text-xs font-medium text-primary">
                  {event.type}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <h2 className="font-semibold">Description</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                  {event.description}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="h-fit">
            <CardHeader>
              <CardTitle className="text-xl">Event Details</CardTitle>
              <CardDescription>Schedule, location, and registration status.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {actionMessage && (
                <p
                  className={`rounded-md px-3 py-2 text-sm ${
                    actionMessageType === "error" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
                  }`}
                >
                  {actionMessage}
                </p>
              )}
              {detailItems.map(({ icon, label, value }) => (
                <div key={label} className="flex gap-3 rounded-md border p-3">
                  {createElement(icon, { className: "mt-0.5 h-4 w-4 shrink-0 text-primary" })}
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase text-muted-foreground">{label}</p>
                    <p className="mt-1 break-words text-sm font-medium">{value}</p>
                  </div>
                </div>
              ))}
              {canManageEvent && (
                <div className="grid gap-2 border-t pt-4">
                  <Button type="button" variant="outline" onClick={openEditForm}>
                    <Pencil className="h-4 w-4" />
                    Edit event
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleDeleteEvent}
                    disabled={processingAction === "delete"}
                  >
                    <Trash2 className="h-4 w-4" />
                    {processingAction === "delete" ? "Deleting..." : "Delete event"}
                  </Button>
                </div>
              )}
              <div className="grid gap-2 pt-2">
                {canRegister ? (
                  <Button onClick={handleRegister} disabled={registered || isFull || isPast || processingAction === "register"}>
                    {processingAction === "register"
                      ? "Registering..."
                      : registered
                        ? "Registered"
                        : isFull
                          ? "Event full"
                          : isPast
                            ? "Registration closed"
                            : "Register for event"}
                  </Button>
                ) : (
                  <div className="rounded-md border bg-secondary px-3 py-2 text-sm font-medium text-primary">
                    Event registration is available for students and alumni.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </section>

        {canManageEvent && (
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Registered Users</CardTitle>
              <CardDescription>
                {loadingRegistrations
                  ? "Loading registrations..."
                  : `${registrations.length} user${registrations.length === 1 ? "" : "s"} registered for this event.`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {registrations.length === 0 ? (
                <p className="rounded-md border p-4 text-sm text-muted-foreground">
                  No users have registered for this event yet.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-md border">
                  <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                    <thead className="bg-secondary text-primary">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Name</th>
                        <th className="px-4 py-3 font-semibold">Email</th>
                        <th className="px-4 py-3 font-semibold">Role</th>
                        <th className="px-4 py-3 font-semibold">Registered On</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {registrations.map((registration) => {
                        const registeredUser = registration.user || {};
                        const userName = registeredUser.name || registration.name || "Registered user";
                        const userRoleLabel = registeredUser.role || "member";

                        return (
                          <tr key={registration._id || getUserId(registeredUser)} className="bg-card">
                            <td className="px-4 py-3 font-medium">{userName}</td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {registeredUser.email || "Email not available"}
                            </td>
                            <td className="px-4 py-3">
                              <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-primary">
                                {userRoleLabel}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {formatDate(registration.registeredAt)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
