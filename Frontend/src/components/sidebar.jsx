
// firebase
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  GraduationCap,
  LayoutDashboard,
  User,
  Briefcase,
  Calendar,
  Users,
  Handshake,
  MessageSquare,
} from 'lucide-react';

import { cn } from '../lib/utils';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/profile', icon: User, label: 'Profile' },
  { href: '/directory', icon: Users, label: 'Alumni Directory' },
  { href: '/jobs', icon: Briefcase, label: 'Job Board' },
  { href: '/events', icon: Calendar, label: 'Events' },
  { href: '/networking', icon: Handshake, label: 'Networking AI' },
  { href: '/feedback', icon: MessageSquare, label: 'Feedback' },
];

export function AppSidebar({ isMobile = false }) {
  const location = useLocation();
  const pathname = location.pathname;

  const navContent = (
    <>
      <div className="flex h-16 items-center border-b px-4 lg:px-6 shrink-0">
        <Link
          to="/"
          className="flex items-center gap-2 font-headline font-semibold text-primary"
        >
          <GraduationCap className="h-6 w-6" />
          <span>AlmaConnect</span>
        </Link>
      </div>

      <div className="flex-1 overflow-auto py-2">
        <nav className="grid items-start px-2 text-sm font-medium lg:px-4 ">
          {navItems.map(({ href, icon: Icon, label }) => (
            <Link
              key={href}
              to={href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-blue-900',
                pathname === href && 'bg-gray-300 text-primary '
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="mt-auto p-4">
        <Card>
          <CardHeader className="p-2 pt-0 md:p-4">
            <CardTitle>Need Help?</CardTitle>
          </CardHeader>
          <CardContent className="p-2 pt-0 md:p-4 md:pt-0">
            <p className="text-xs text-muted-foreground mb-2">
              Contact support or visit our help center.
            </p>
            <Button size="sm" className="w-full">
              Support
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  );

  if (isMobile) {
    return <div className="flex flex-col h-full bg-white">{navContent}</div>;
  }

  return (
    <aside className="hidden border-r bg-white md:block w-64">
      <div className="flex h-full max-h-screen flex-col gap-2 sticky top-0">
        {navContent}
      </div>
    </aside>
  );
}
