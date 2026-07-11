import { useEffect, useMemo, useState } from "react";
import { Mail, MapPin, MessageCircle, Search, SlidersHorizontal, UserRound, Users } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  acceptConnectionRequest,
  getConnectionStatuses,
  getMyConnections,
  removeConnection,
  sendConnectionRequest,
} from "../api/connectionApi";
import { getDirectory } from "../api/platformApi";
import AppLayout from "../app_layout";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";

const COMMON_BRANCHES = [
  "Computer Science",
  "Information Technology",
  "Electronics and Communication",
  "Electrical Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Chemical Engineering",
  "Biotechnology",
  "Artificial Intelligence and Data Science",
  "Aerospace Engineering",
  "Automobile Engineering",
  "Production Engineering",
  "Instrumentation Engineering",
];

const batchYears = Array.from(
  { length: new Date().getFullYear() + 6 - 2000 },
  (_, index) => String(2000 + index),
).reverse();

const getUniqueSorted = (items) =>
  [...new Set(items.filter(Boolean).map((item) => String(item).trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  );

const getUserId = (value) => {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value._id || value.id || "";
};

const getOtherUser = (connection, currentUserId) => {
  const requester = connection.requester || {};
  const recipient = connection.recipient || {};
  return getUserId(requester) === currentUserId ? recipient : requester;
};

export default function DirectoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useSelector((state) => state.user);
  const [members, setMembers] = useState([]);
  const [connectionStatuses, setConnectionStatuses] = useState({});
  const [connections, setConnections] = useState([]);
  const [showMyConnections, setShowMyConnections] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [connectingUserId, setConnectingUserId] = useState("");
  const [filters, setFilters] = useState({
    search: searchParams.get("search") || "",
    branch: "",
    location: "",
    batch: "",
  });

  useEffect(() => {
    const loadMembers = async () => {
      setLoading(true);
      setError("");

      try {
        const [data, statuses, connectionList] = await Promise.all([
          getDirectory(),
          getConnectionStatuses().catch(() => ({})),
          getMyConnections().catch(() => []),
        ]);
        setMembers(data);
        setConnectionStatuses(statuses);
        setConnections(connectionList);
      } catch {
        setError("Could not load users from the database.");
      } finally {
        setLoading(false);
      }
    };

    loadMembers();
  }, []);

  const currentUserId = getUserId(user);
  const memberById = useMemo(
    () => new Map(members.map((member) => [getUserId(member), member])),
    [members],
  );
  const connectionMembers = useMemo(
    () =>
      connections
        .map((connection) => {
          const partner = getOtherUser(connection, currentUserId);
          const partnerId = getUserId(partner);
          const directoryMember = memberById.get(partnerId);

          return {
            id: partnerId,
            name: partner.name || "Member",
            role: partner.role || "member",
            email: partner.email || "",
            avatarUrl: partner.profilePicture || "",
            title: partner.role || "Connected member",
            bio: "Connected with you.",
            branch: "",
            batch: "",
            location: "",
            industry: "",
            skills: [],
            ...directoryMember,
          };
        })
        .filter((member) => member.id),
    [connections, currentUserId, memberById],
  );
  const discoverableMembers = useMemo(
    () =>
      members.filter((member) => {
        const memberId = getUserId(member);
        const relation = connectionStatuses[memberId];

        return memberId !== currentUserId && member.role !== "admin" && relation?.status !== "accepted";
      }),
    [connectionStatuses, currentUserId, members],
  );
  const sourceMembers = showMyConnections ? connectionMembers : discoverableMembers;

  const filteredMembers = useMemo(() => {
    const query = filters.search.trim().toLowerCase();

    return sourceMembers.filter((member) => {
      const matchesSearch =
        !query ||
        [
          member.name,
          member.email,
          member.role,
          member.bio,
          member.branch,
          member.batch,
          member.location,
          member.industry,
          member.company,
          member.title,
          ...(member.skills || []),
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));
      const matchesBranch = !filters.branch || member.branch === filters.branch;
      const matchesLocation = !filters.location || member.location === filters.location;
      const matchesBatch = !filters.batch || String(member.batch) === filters.batch;

      return matchesSearch && matchesBranch && matchesLocation && matchesBatch;
    });
  }, [filters, sourceMembers]);

  const branches = getUniqueSorted([...COMMON_BRANCHES, ...sourceMembers.map((member) => member.branch)]);
  const locations = getUniqueSorted(sourceMembers.map((member) => member.location));
  const batches = getUniqueSorted([...batchYears, ...sourceMembers.map((member) => member.batch)]).sort(
    (a, b) => Number(b) - Number(a),
  );

  const updateFilter = (name, value) => {
    const nextFilters = { ...filters, [name]: value };
    setFilters(nextFilters);

    if (name === "search") {
      setSearchParams(value ? { search: value } : {});
    }
  };

  const refreshConnectionStatuses = async () => {
    const statuses = await getConnectionStatuses().catch(() => ({}));
    setConnectionStatuses(statuses);
  };

  const refreshConnections = async () => {
    const connectionList = await getMyConnections().catch(() => []);
    setConnections(connectionList);
  };

  const handleConnectionAction = async (member) => {
    const relation = connectionStatuses[member.id];

    if (!member.id || member.id === user?._id) return;

    setConnectingUserId(member.id);

    try {
      if (!relation || relation.status === "none" || relation.status === "rejected") {
        await sendConnectionRequest(member.id);
      } else if (relation.status === "pending" && relation.direction === "incoming") {
        await acceptConnectionRequest(relation.connectionId);
      } else if (relation.status === "accepted") {
        await removeConnection(member.id);
      }

      await Promise.all([refreshConnectionStatuses(), refreshConnections()]);
    } finally {
      setConnectingUserId("");
    }
  };

  const getConnectionLabel = (member) => {
    if (member.id === currentUserId) return "You";

    const relation = connectionStatuses[member.id];

    if (!relation || relation.status === "none" || relation.status === "rejected") return "Connect";
    if (relation.status === "accepted") return showMyConnections ? "Remove" : "Connected";
    if (relation.direction === "incoming") return "Accept";
    return "Pending";
  };

  const isConnectionDisabled = (member) => {
    const relation = connectionStatuses[member.id];
    return (
      connectingUserId === member.id ||
      member.id === currentUserId ||
      (relation?.status === "pending" && relation.direction === "outgoing")
    );
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-primary">Campus Directory</p>
            <h1 className="mt-2 text-3xl font-bold">Find users by batch, branch, location, or industry.</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              This directory excludes admins, your own profile, and members already connected with you.
            </p>
          </div>
          <Button variant="outline" onClick={() => setShowMyConnections((current) => !current)}>
            <Users className="h-4 w-4" />
            {showMyConnections ? "Discover users" : "My connections"}
          </Button>
        </section>

        <Card>
          <CardContent className="grid gap-4 p-4 lg:grid-cols-[1.5fr_1fr_1fr_0.8fr]">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                value={filters.search}
                onChange={(event) => updateFilter("search", event.target.value)}
                placeholder="Search name, email, branch, company, skill..."
                className="pl-9"
              />
            </div>
            <select
              value={filters.branch}
              onChange={(event) => updateFilter("branch", event.target.value)}
              className="h-10 rounded-md border bg-background px-3 text-sm"
            >
              <option value="">All branches</option>
              {branches.map((branch) => (
                <option key={branch} value={branch}>
                  {branch}
                </option>
              ))}
            </select>
            <select
              value={filters.location}
              onChange={(event) => updateFilter("location", event.target.value)}
              className="h-10 rounded-md border bg-background px-3 text-sm"
            >
              <option value="">All locations</option>
              {locations.map((location) => (
                <option key={location} value={location}>
                  {location}
                </option>
              ))}
            </select>
            <select
              value={filters.batch}
              onChange={(event) => updateFilter("batch", event.target.value)}
              className="h-10 rounded-md border bg-background px-3 text-sm"
            >
              <option value="">All batches</option>
              {batches.map((batch) => (
                <option key={batch} value={batch}>
                  {batch}
                </option>
              ))}
            </select>
          </CardContent>
        </Card>

        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {loading
              ? "Loading users..."
              : `${filteredMembers.length} of ${sourceMembers.length} ${
                  showMyConnections ? "connections" : "users"
                } shown`}
          </p>
          <Button
            variant="outline"
            onClick={() => {
              setFilters({ search: "", branch: "", location: "", batch: "" });
              setSearchParams({});
            }}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Reset filters
          </Button>
        </div>

        {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredMembers.map((member) => (
            <Card key={member.id}>
              <CardHeader>
                <div className="flex items-start gap-4">
                  <Avatar className="h-14 w-14">
                    <AvatarImage src={member.avatarUrl} alt={member.name} />
                    <AvatarFallback>{member.name?.charAt(0) || "A"}</AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-lg">{member.name}</CardTitle>
                    <CardDescription>{member.title}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">{member.bio}</p>
                <div className="grid gap-2 text-sm">
                  <span className="flex items-center gap-2">
                    <UserRound className="h-4 w-4 text-muted-foreground" />
                    Batch {member.batch || "Not added"} - {member.branch || "Branch not added"}
                  </span>
                  <span className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    {member.location || "Location not added"} - {member.industry || "Industry not added"}
                  </span>
                  <span className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    {member.email || "Email hidden"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {member.skills?.slice(0, 4).map((skill) => (
                    <span key={skill} className="rounded-full bg-secondary px-2.5 py-1 text-xs text-primary">
                      {skill}
                    </span>
                  ))}
                  {!member.skills?.length && (
                    <span className="text-xs text-muted-foreground">No skills added yet</span>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    className="flex-1"
                    disabled={isConnectionDisabled(member)}
                    onClick={() => handleConnectionAction(member)}
                  >
                    {connectingUserId === member.id ? "Saving..." : getConnectionLabel(member)}
                  </Button>
                  {showMyConnections && (
                    <Button size="sm" variant="outline" className="flex-1" asChild>
                      <Link to={`/messages?user=${member.id}`}>
                        <MessageCircle className="h-4 w-4" />
                        Message
                      </Link>
                    </Button>
                  )}
                  <Button size="sm" variant="outline" className="flex-1" asChild>
                    <Link to={`/profile/${member.id}`}>View Profile</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {!loading && filteredMembers.length === 0 && (
            <Card className="md:col-span-2 xl:col-span-3">
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                {showMyConnections
                  ? "No connections match the selected filters."
                  : "No users match the selected filters."}
              </CardContent>
            </Card>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
