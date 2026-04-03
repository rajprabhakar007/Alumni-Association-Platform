import { Link } from "react-router-dom";
import { Briefcase, Calendar, Handshake, ArrowRight } from "lucide-react";
import { currentUser, events, jobs } from "../lib/data";
import { Avatar, AvatarImage } from "../components/ui/avatar";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "../components/ui/card";
import AppLayout from "../app_layout";
import '../index.css';
import { useEffect, useState } from "react";
import axiosInstance from "../api/axiosInstance";
import axios from 'axios';

export default function DashboardPage() {

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchUserDetails = async () => {
    try {
      const response = await axiosInstance.get("/api/users/fetchUserDetails");
      setUser(response.data);
    } catch (error) {
      console.error("Error fetching user:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserDetails();
  }, []);

  if (loading) return <h2>Loading...</h2>;

  const upcomingEvents = events.filter(e => e.type === "upcoming").slice(0, 2);
  const recentJobs = jobs.slice(0, 2);

  return (
    <AppLayout>
      <div className="flex flex-col gap-8">
      <Card className="bg-primary text-primary-foreground border-0 shadow-xl">
        <CardHeader>
          <CardTitle className="text-3xl">
            Welcome back, {user.firstName}!
          </CardTitle>
          <CardDescription className="text-primary-foreground/80">
            Ready to connect, grow, and give back? Here's what's happening in the AlmaConnect community.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link to="/profile">
            <Button variant="secondary" className="bg-primary-foreground text-primary hover:bg-primary-foreground/90">
              Complete Your Profile
            </Button>
          </Link>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-2">
        {/* Events */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-lg font-medium">Upcoming Events</CardTitle>
            <Calendar className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent className="space-y-4">
            {upcomingEvents.map(event => (
              <div key={event.id} className="flex items-center gap-4">
                <div className="flex flex-col items-center justify-center bg-muted text-muted-foreground p-2 rounded-md h-14 w-14">
                  <span className="text-sm font-bold">
                    {new Date(event.date).toLocaleString("default", { month: "short" })}
                  </span>
                  <span className="text-xl font-bold">{new Date(event.date).getDate()}</span>
                </div>
                <div>
                  <h4 className="font-semibold">{event.title}</h4>
                  <p className="text-sm text-muted-foreground">{event.location}</p>
                </div>
              </div>
            ))}
          </CardContent>
          <CardFooter>
            <Link to="/events" className="w-full">
              <Button size="sm" variant="outline" className="w-full" >
                View All Events <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardFooter>
        </Card>

        {/* Jobs */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-lg font-medium">Recent Job Postings</CardTitle>
            <Briefcase className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent className="space-y-4">
            {recentJobs.map(job => (
              <div key={job.id} className="flex items-start gap-4">
                <div className="bg-muted rounded-lg p-3">
                  <Briefcase className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <h4 className="font-semibold">{job.title}</h4>
                  <p className="text-sm text-muted-foreground">
                    {job.company} &middot; {job.location}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
          <CardFooter>
            <Link to="/jobs" className="w-full">
              <Button size="sm" variant="outline" className="w-full">
                Browse All Jobs <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardFooter>
        </Card>
      </div>

      {/* Mentorship & AI Networking */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Find Your Mentor</CardTitle>
            <CardDescription>Connect with experienced alumni for guidance.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex -space-x-2 overflow-hidden">
              <Avatar className="inline-block h-10 w-10 rounded-full ring-2 ring-background">
                <AvatarImage src="https://picsum.photos/100/100?random=1" />
              </Avatar>
              <Avatar className="inline-block h-10 w-10 rounded-full ring-2 ring-background">
                <AvatarImage src="https://picsum.photos/100/100?random=2" />
              </Avatar>
              <Avatar className="inline-block h-10 w-10 rounded-full ring-2 ring-background">
                <AvatarImage src="https://picsum.photos/100/100?random=3" />
              </Avatar>
            </div>
          </CardContent>
          <CardFooter>
            <Link to="/directory">
              <Button>
                Browse Alumni <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>AI-Powered Networking</CardTitle>
            <CardDescription>Let our AI suggest relevant connections for you.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center bg-muted rounded-lg h-24">
              <Handshake className="h-10 w-10 text-muted-foreground" />
            </div>
          </CardContent>
          <CardFooter>
            <Link to="/networking">
              <Button>
                Find Connections <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
    </AppLayout>
  );
}
