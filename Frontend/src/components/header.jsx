import { useEffect, useState } from "react";
import { Bell, LogOut, Menu, Search, User } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { logout } from "../app/userSlice";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown_menu";
import { Input } from "./ui/input";
import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet";
import { AppSidebar } from "./sidebar";
import { getUnreadNotificationCount } from "../api/notificationApi";
import { disconnectSocket, getSocket } from "../api/socket";
import { ThemeToggle } from "./theme_toggle";
import axiosInstance from "../api/axiosInstance";

export function AppHeader() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.user);
  const [query, setQuery] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);
  const displayName = user?.name || "Member";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const handleSearch = (event) => {
    event.preventDefault();
    const trimmedQuery = query.trim();

    if (trimmedQuery) {
      navigate(`/directory?search=${encodeURIComponent(trimmedQuery)}`);
    }
  };

  const handleLogout = async () => {
    disconnectSocket();
    try {
      await axiosInstance.post("/api/auth/logout", null, { skipAuthRefresh: true });
    } finally {
      dispatch(logout());
      navigate("/login", { replace: true });
    }
  };

  useEffect(() => {
    if (!user) return undefined;

    const loadCount = async () => {
      const count = await getUnreadNotificationCount().catch(() => 0);
      setUnreadCount(count);
    };
    const handleNotification = () => {
      setUnreadCount((count) => count + 1);
    };

    loadCount();
    const socket = getSocket();
    socket.on("notification:new", handleNotification);

    return () => {
      socket.off("notification:new", handleNotification);
    };
  }, [user]);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-card px-4 md:px-6">
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" className="shrink-0 md:hidden">
            <Menu className="h-5 w-5" />
            <span className="sr-only">Toggle navigation menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="flex flex-col p-0">
          <AppSidebar isMobile />
        </SheetContent>
      </Sheet>

      <form onSubmit={handleSearch} className="ml-auto flex-1 sm:max-w-sm">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search alumni..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="bg-background pl-8"
          />
        </div>
      </form>

      <ThemeToggle />

      <Button
        variant="ghost"
        size="icon"
        className="relative rounded-full"
        onClick={() => navigate("/notifications")}
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
        <span className="sr-only">Notifications</span>
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="rounded-full">
            <Avatar className="h-8 w-8">
              <AvatarImage src={user?.profilePicture} alt={displayName} />
              <AvatarFallback>{initials || "M"}</AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>{displayName}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link to="/profile">
              <User className="h-4 w-4" />
              Profile
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Logout
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
