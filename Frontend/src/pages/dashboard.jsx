import { createElement, useEffect, useState } from "react";
import { ArrowRight, Award, Briefcase, Calendar, HandCoins, Handshake, MessageCircle, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { getUnreadMessageCount } from "../api/chatApi";
import { getMyConnections } from "../api/connectionApi";
import { getMyMentorProfile, getMyMentorshipSessions } from "../api/mentorApi";
import {
  getAppliedJobs,
  getDonations,
  getEvents,
  getJobs,
  getSuccessStories,
} from "../api/platformApi";
import AppLayout from "../app_layout";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";

const quickActions = [
  { href: "/directory", label: "Find alumni", icon: Users },
  { href: "/mentorship", label: "Explore mentors", icon: Handshake },
  { href: "/jobs", label: "Browse jobs", icon: Briefcase },
  { href: "/donations", label: "Donate", icon: HandCoins },
];

export default function DashboardPage() {
  const { user } = useSelector((state) => state.user);
  const userRole = user?.role?.toLowerCase();
  const [dashboardData, setDashboardData] = useState({
    events: [],
    jobs: [],
    stories: [],
    campaigns: [],
  });
  const [userStats, setUserStats] = useState({
    connections: 0,
    unreadMessages: 0,
    appliedJobs: 0,
    sessionsBooked: 0,
  });

  const statCards = [
    { label: "Connections", value: userStats.connections, icon: Users },
    { label: "Unread messages", value: userStats.unreadMessages, icon: MessageCircle },
    { label: "Applied jobs", value: userStats.appliedJobs, icon: Briefcase },
    { label: "Sessions booked", value: userStats.sessionsBooked, icon: Handshake },
  ];

  useEffect(() => {
    const loadDashboard = async () => {
      const [eventList, jobList, storyList, campaignList, connections, unreadMessages, appliedJobs] = await Promise.all([
        getEvents(),
        getJobs(),
        getSuccessStories(),
        getDonations(),
        getMyConnections().catch(() => []),
        getUnreadMessageCount().catch(() => 0),
        getAppliedJobs().catch(() => []),
      ]);
      let sessionsBooked = 0;

      if (userRole === "student") {
        const sessions = await getMyMentorshipSessions().catch(() => []);
        sessionsBooked = sessions.length;
      } else if (userRole === "alumni") {
        const mentorData = await getMyMentorProfile().catch(() => null);
        sessionsBooked = Number(mentorData?.mentor?.stats?.sessionsBooked || 0);
      }

      setDashboardData({
        events: eventList.filter((event) => event.type === "upcoming").slice(0, 3),
        jobs: jobList.slice(0, 3),
        stories: storyList.slice(0, 2),
        campaigns: campaignList.slice(0, 2),
      });
      setUserStats({
        connections: connections.length,
        unreadMessages,
        appliedJobs: appliedJobs.length,
        sessionsBooked,
      });
    };

    loadDashboard();
  }, [userRole]);

  return (
    <AppLayout>
      <div className="space-y-6">
        <section className="rounded-lg bg-primary p-6 text-primary-foreground shadow-lg">
          <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="text-sm font-medium text-primary-foreground/80">Alumni Association Platform</p>
              <h1 className="mt-2 text-3xl font-bold">Welcome back, {user?.name || "member"}.</h1>
              <p className="mt-2 max-w-2xl text-sm text-primary-foreground/80">
                Stay connected with alumni, discover jobs, attend events, support initiatives, and help students
                bridge college life with real careers.
              </p>
            </div>
            <Button asChild variant="secondary">
              <Link to="/profile">Complete profile</Link>
            </Button>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((stat) => (
            <Card key={stat.label}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="mt-2 text-2xl font-bold text-primary">{stat.value}</p>
                  </div>
                  <span className="rounded-md bg-secondary p-2 text-primary">
                    {createElement(stat.icon, { className: "h-5 w-5" })}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </section>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map(({ href, label, icon }) => (
            <Link
              key={href}
              to={href}
              className="flex items-center justify-between rounded-md border bg-card p-4 shadow-sm transition-colors hover:bg-secondary"
            >
              <span className="flex items-center gap-3 font-medium">
                {createElement(icon, { className: "h-5 w-5 text-primary" })}
                {label}
              </span>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          ))}
        </section>

        <section className="grid gap-6 xl:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Upcoming Events</CardTitle>
                <CardDescription>Register for reunions, workshops, and chapter meetups.</CardDescription>
              </div>
              <Calendar className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent className="space-y-4">
              {dashboardData.events.map((event) => (
                <div key={event.id} className="flex gap-4 rounded-md border p-3">
                  <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-md bg-secondary text-primary">
                    <span className="text-xs font-semibold">
                      {new Date(event.date).toLocaleString("default", { month: "short" })}
                    </span>
                    <span className="text-lg font-bold">{new Date(event.date).getDate()}</span>
                  </div>
                  <div>
                    <h3 className="font-semibold">{event.title}</h3>
                    <p className="text-sm text-muted-foreground">
                      {event.location} - {event.time}
                    </p>
                  </div>
                </div>
              ))}
              <Button asChild variant="outline" className="w-full">
                <Link to="/events">View all events</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent Jobs</CardTitle>
                <CardDescription>Career openings shared by alumni and trusted partners.</CardDescription>
              </div>
              <Briefcase className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent className="space-y-4">
              {dashboardData.jobs.map((job) => (
                <div key={job.id} className="rounded-md border p-3">
                  <h3 className="font-semibold">{job.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    {job.company} - {job.location} - {job.type}
                  </p>
                </div>
              ))}
              <Button asChild variant="outline" className="w-full">
                <Link to="/jobs">Browse job portal</Link>
              </Button>
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-6 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5 text-primary" />
                Success Stories
              </CardTitle>
              <CardDescription>Achievements that inspire current students and alumni.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {dashboardData.stories.map((story) => {
                const storyMeta =
                  story.storyType === "college"
                    ? story.achievementName || story.category || "College achievement"
                    : [story.name, story.batch ? `Batch ${story.batch}` : null].filter(Boolean).join(", ");

                return (
                  <div key={story.id} className="rounded-md border p-3">
                    <h3 className="font-semibold">{story.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{storyMeta}</p>
                  </div>
                );
              })}
              <Button asChild variant="outline" className="w-full">
                <Link to="/stories">Read stories</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HandCoins className="h-5 w-5 text-primary" />
                Donation Campaigns
              </CardTitle>
              <CardDescription>Support scholarships, innovation, and campus development.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {dashboardData.campaigns.map((campaign) => {
                const goalAmount = Number(campaign.goalAmount || 0);
                const raisedAmount = Number(campaign.raisedAmount || 0);
                const progress = goalAmount ? Math.min(100, Math.round((raisedAmount / goalAmount) * 100)) : 0;

                return (
                  <div key={campaign.id} className="rounded-md border p-3">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-semibold">{campaign.title}</h3>
                      <span className="text-sm text-muted-foreground">{progress}%</span>
                    </div>
                    <div className="mt-3 h-2 rounded-full bg-secondary">
                      <div className="h-2 rounded-full bg-primary" style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                );
              })}
              <Button asChild variant="outline" className="w-full">
                <Link to="/donations">Support a campaign</Link>
              </Button>
            </CardContent>
          </Card>
        </section>
      </div>
    </AppLayout>
  );
}
