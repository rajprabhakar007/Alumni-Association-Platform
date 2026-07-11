import {
  Award,
  Bell,
  Briefcase,
  Calendar,
  GraduationCap,
  HandCoins,
  Handshake,
  LayoutDashboard,
  MessageCircle,
  User,
  Users,
} from "lucide-react";
import { createElement } from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "../lib/utils";

const navItems = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/profile", icon: User, label: "Profile" },
  { href: "/directory", icon: Users, label: "Campus Directory" },
  { href: "/jobs", icon: Briefcase, label: "Job Portal" },
  { href: "/events", icon: Calendar, label: "Events" },
  { href: "/mentorship", icon: Handshake, label: "Mentorship" },
  { href: "/messages", icon: MessageCircle, label: "Messages" },
  { href: "/notifications", icon: Bell, label: "Notifications" },
  { href: "/donations", icon: HandCoins, label: "Donations" },
  { href: "/stories", icon: Award, label: "Success Stories" },
];

export function AppSidebar({ isMobile = false }) {
  const location = useLocation();
  const pathname = location.pathname;

  const navContent = (
    <>
      <div className="flex h-16 shrink-0 items-center border-b px-4 lg:px-6">
        <Link to="/dashboard" className="flex items-center gap-2 font-semibold text-primary">
          <GraduationCap className="h-6 w-6" />
          <span>EchoAlma</span>
        </Link>
      </div>

      <div className="flex-1 overflow-auto py-3">
        <nav className="grid items-start gap-1 px-2 text-sm font-medium lg:px-4">
          {navItems.map(({ href, icon, label }) => {
            const isActive = pathname === href;

            return (
              <Link
                key={href}
                to={href}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-primary",
                  isActive && "bg-secondary text-primary",
                )}
              >
                {createElement(icon, { className: "h-4 w-4" })}
                {label}
              </Link>
            );
          })}
        </nav>
      </div>

    </>
  );

  if (isMobile) {
    return <div className="flex h-full flex-col bg-card">{navContent}</div>;
  }

  return (
    <aside className="hidden w-64 border-r bg-card md:block">
      <div className="sticky top-0 flex h-screen flex-col gap-2">{navContent}</div>
    </aside>
  );
}
