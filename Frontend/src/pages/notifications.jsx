import { useEffect, useState } from "react";
import { Bell, Briefcase, Check, Clock, MessageCircle, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  acceptConnectionRequest,
  rejectConnectionRequest,
} from "../api/connectionApi";
import {
  getNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../api/notificationApi";
import { getSocket } from "../api/socket";
import AppLayout from "../app_layout";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";

const getSender = (notification) =>
  notification.sender || notification.connection?.requester || {};

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState("");
  const [message, setMessage] = useState("");

  const loadNotifications = async () => {
    setLoading(true);
    const data = await getNotifications().catch(() => ({ notifications: [] }));
    setNotifications(data.notifications);
    setLoading(false);
  };

  useEffect(() => {
    loadNotifications();

    const socket = getSocket();
    const handleNotification = (notification) => {
      setNotifications((current) => [notification, ...current]);
    };

    socket.on("notification:new", handleNotification);

    return () => {
      socket.off("notification:new", handleNotification);
    };
  }, []);

  const handleMarkAllRead = async () => {
    await markAllNotificationsAsRead();
    setNotifications((current) =>
      current.map((notification) => ({ ...notification, read: true })),
    );
  };

  const handleOpenMessage = async (notification) => {
    if (!notification.read) {
      await markNotificationAsRead(notification._id);
      setNotifications((current) =>
        current.map((item) =>
          item._id === notification._id ? { ...item, read: true } : item,
        ),
      );
    }

    const senderId = notification.sender?._id || notification.sender;
    navigate(senderId ? `/messages?user=${senderId}` : "/messages");
  };

  const handleOpenJob = async (notification) => {
    if (!notification.read) {
      await markNotificationAsRead(notification._id);
      setNotifications((current) =>
        current.map((item) =>
          item._id === notification._id ? { ...item, read: true } : item,
        ),
      );
    }

    const jobId = notification.job?._id || notification.job;
    navigate(jobId ? `/jobs/${jobId}` : "/jobs");
  };

  const handleConnectionResponse = async (notification, action) => {
    const connectionId = notification.connection?._id || notification.connection;

    if (!connectionId) return;

    setProcessingId(notification._id);

    try {
      if (action === "accept") {
        await acceptConnectionRequest(connectionId);
        setMessage("Connection request accepted.");
      } else {
        await rejectConnectionRequest(connectionId);
        setMessage("Connection request rejected.");
      }

      await markNotificationAsRead(notification._id);
      await loadNotifications();
    } finally {
      setProcessingId("");
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-primary">Notifications</p>
            <h1 className="mt-2 text-3xl font-bold">Connection requests and updates</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Accept or reject incoming connection requests from your alumni network.
            </p>
          </div>
          <Button variant="outline" onClick={handleMarkAllRead}>
            Mark all as read
          </Button>
        </section>

        {message && <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>}

        <section className="space-y-4">
          {loading ? (
            <Card>
              <CardContent className="p-6 text-sm text-muted-foreground">Loading notifications...</CardContent>
            </Card>
          ) : notifications.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center p-10 text-center">
                <Bell className="h-10 w-10 text-muted-foreground" />
                <h2 className="mt-4 font-semibold">No notifications yet</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  New connection requests and chat messages will appear here in real time.
                </p>
              </CardContent>
            </Card>
          ) : (
            notifications.map((notification) => {
              const sender = getSender(notification);
              const isPendingConnection =
                notification.type === "connection_request" &&
                notification.connection?.status === "pending";
              const isMessage = notification.type === "message";
              const isJobReferral = notification.type === "job_referral_request";

              return (
                <Card key={notification._id} className={!notification.read ? "border-primary/40" : ""}>
                  <CardHeader>
                    <div className="flex items-start gap-4">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={sender.profilePicture} alt={sender.name} />
                        <AvatarFallback>{sender.name?.charAt(0) || "U"}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <CardTitle className="text-lg">{notification.title}</CardTitle>
                          {!notification.read && (
                            <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                              New
                            </span>
                          )}
                        </div>
                        <CardDescription>{notification.message}</CardDescription>
                        <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {new Date(notification.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                    {isPendingConnection ? (
                      <>
                        <Button
                          disabled={processingId === notification._id}
                          onClick={() => handleConnectionResponse(notification, "accept")}
                        >
                          <Check className="h-4 w-4" />
                          Accept
                        </Button>
                        <Button
                          variant="outline"
                          disabled={processingId === notification._id}
                          onClick={() => handleConnectionResponse(notification, "reject")}
                        >
                          <X className="h-4 w-4" />
                          Reject
                        </Button>
                      </>
                    ) : isMessage ? (
                      <Button variant="outline" onClick={() => handleOpenMessage(notification)}>
                        <MessageCircle className="h-4 w-4" />
                        Open chat
                      </Button>
                    ) : isJobReferral ? (
                      <Button variant="outline" onClick={() => handleOpenJob(notification)}>
                        <Briefcase className="h-4 w-4" />
                        View job
                      </Button>
                    ) : (
                      !notification.read && (
                        <Button
                          variant="outline"
                          onClick={async () => {
                            await markNotificationAsRead(notification._id);
                            setNotifications((current) =>
                              current.map((item) =>
                                item._id === notification._id ? { ...item, read: true } : item,
                              ),
                            );
                          }}
                        >
                          Mark as read
                        </Button>
                      )
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </section>
      </div>
    </AppLayout>
  );
}
