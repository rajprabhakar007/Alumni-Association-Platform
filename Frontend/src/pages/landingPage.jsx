import {
  Award,
  Briefcase,
  Calendar,
  HandCoins,
  Handshake,
  Users,
} from "lucide-react";
import { createElement } from "react";
import { Link } from "react-router-dom";
import LandingHeader from "../components/landing_header";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { platformStats } from "../lib/platformData";

const features = [
  {
    icon: Users,
    title: "Alumni Directory",
    description: "Search alumni by batch, branch, location, industry, and skills.",
  },
  {
    icon: Handshake,
    title: "Student-Alumni Mentorship",
    description: "Help students find alumni for career advice, internships, and guidance.",
  },
  {
    icon: Briefcase,
    title: "Job Portal",
    description: "Post and discover trusted career opportunities from the alumni network.",
  },
  {
    icon: Calendar,
    title: "Events and Reunions",
    description: "Announce, manage, and register for workshops, reunions, and meetups.",
  },
  {
    icon: HandCoins,
    title: "Donation Portal",
    description: "Support scholarships, innovation funds, and campus development campaigns.",
  },
  {
    icon: Award,
    title: "Success Stories",
    description: "Showcase alumni achievements that build pride and inspire students.",
  },
  {
    icon: Handshake,
    title: "Mentorship Marketplace",
    description: "Discover alumni mentors and book guidance across professions and locations.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <LandingHeader />
      <main>
        <section className="bg-primary text-primary-foreground">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 md:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-24">
            <div>
              <p className="text-sm font-semibold text-primary-foreground/80">Engineering College Alumni Association</p>
              <h1 className="mt-4 text-4xl font-bold tracking-tight md:text-5xl">
                EchoAlma brings alumni, students, careers, events, and giving into one platform.
              </h1>
              <p className="mt-5 max-w-2xl text-base text-primary-foreground/80 md:text-lg">
                Build lifelong connections with a web application for registration, jobs, mentorship,
                donations, success stories, events, and mentorship.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild variant="secondary" size="lg">
                  <Link to="/register">Join the network</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground hover:text-primary"
                >
                  <Link to="/login">Login</Link>
                </Button>
              </div>
            </div>

            <div className="grid gap-4 rounded-lg bg-primary-foreground/10 p-5">
              {platformStats.map((stat) => (
                <div key={stat.label} className="rounded-md bg-primary-foreground/10 p-4">
                  <p className="text-3xl font-bold">{stat.value}</p>
                  <p className="text-sm text-primary-foreground/75">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-14 md:px-6">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-primary">Complete platform</p>
            <h2 className="mt-2 text-3xl font-bold">Everything from the project brief is represented.</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              The app is designed for alumni engagement, philanthropic support, career advancement, knowledge sharing,
              pride, community building, and student empowerment.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon, title, description }) => (
              <Card key={title}>
                <CardHeader>
                  {createElement(icon, { className: "h-7 w-7 text-primary" })}
                  <CardTitle className="text-lg">{title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t bg-card px-4 py-6 md:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} EchoAlma. All rights reserved.</p>
          <nav className="flex gap-4">
            <Link to="/login" className="hover:text-primary">
              Login
            </Link>
            <Link to="/register" className="hover:text-primary">
              Register
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
