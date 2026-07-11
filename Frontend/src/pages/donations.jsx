import { useEffect, useMemo, useState } from "react";
import { CalendarDays, HandCoins, IndianRupee, Plus, Search, Target, Users } from "lucide-react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { createDonationDetail, getDonations, getMyDonations } from "../api/platformApi";
import AppLayout from "../app_layout";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";

const emptyDonation = {
  title: "",
  category: "",
  organizer: "",
  beneficiaries: "",
  impactAreas: "",
  goalAmount: "",
  raisedAmount: "",
  donorCount: "",
  deadline: "",
  status: "active",
  description: "",
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

const formatDate = (value) => {
  if (!value) return "No deadline";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "No deadline" : date.toLocaleDateString();
};

const getProgress = (donation) => {
  const goal = Number(donation.goalAmount || 0);
  const raised = Number(donation.raisedAmount || 0);

  if (!goal) return 0;
  return Math.min(100, Math.round((raised / goal) * 100));
};

export default function DonationsPage() {
  const { user } = useSelector((state) => state.user);
  const [donations, setDonations] = useState([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showMyDonations, setShowMyDonations] = useState(false);
  const [myDonations, setMyDonations] = useState([]);
  const [loadingMyDonations, setLoadingMyDonations] = useState(false);
  const [donationForm, setDonationForm] = useState(emptyDonation);
  const [imageFile, setImageFile] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const userRole = user?.role?.toLowerCase();
  const canCreateDonation = userRole === "admin";
  const canViewMyDonations = ["alumni", "student"].includes(userRole);

  useEffect(() => {
    const loadDonations = async () => {
      const data = await getDonations();
      setDonations(data);
    };

    loadDonations();
  }, []);

  const filteredDonations = useMemo(() => {
    const normalizedQuery = query.toLowerCase();

    return donations.filter((donation) => {
      const matchesQuery =
        !normalizedQuery ||
        [
          donation.title,
          donation.category,
          donation.organizer,
          donation.beneficiaries,
          donation.description,
          ...(donation.impactAreas || []),
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(normalizedQuery));
      const matchesStatus = !status || donation.status === status;

      return matchesQuery && matchesStatus;
    });
  }, [donations, query, status]);

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setDonationForm((current) => ({ ...current, [name]: value }));
  };

  const handleImageChange = (event) => {
    setImageFile(event.target.files?.[0] || null);
  };

  const handleToggleMyDonations = async () => {
    const shouldShowMyDonations = !showMyDonations;
    setShowMyDonations(shouldShowMyDonations);
    setMessage("");

    if (shouldShowMyDonations) {
      setLoadingMyDonations(true);

      try {
        const data = await getMyDonations();
        setMyDonations(data);
      } catch (error) {
        setMessageType("error");
        setMessage(error.response?.data?.message || "Unable to load your donations.");
      } finally {
        setLoadingMyDonations(false);
      }
    }
  };

  const handleCreateDonation = async (event) => {
    event.preventDefault();

    if (!canCreateDonation) {
      setShowForm(false);
      return;
    }

    const payload = new FormData();
    Object.entries(donationForm).forEach(([key, value]) => {
      if (value !== "") {
        payload.append(key, value);
      }
    });

    if (imageFile) {
      payload.append("image", imageFile);
    }

    setIsSubmitting(true);
    setMessage("");

    try {
      const savedDonation = await createDonationDetail(payload);

      setDonations((current) => [savedDonation, ...current]);
      setDonationForm(emptyDonation);
      setImageFile(null);
      setFileInputKey((current) => current + 1);
      setShowForm(false);
      setMessageType("success");
      setMessage("Donation detail created successfully.");
    } catch (error) {
      setMessageType("error");
      setMessage(error.response?.data?.message || "Unable to create donation detail.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-primary">Donation Portal</p>
            <h1 className="mt-2 text-3xl font-bold">Support scholarships, innovation, and campus development.</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Discover active giving campaigns, track progress, and contribute securely through Razorpay.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            {canViewMyDonations && (
              <Button variant="outline" onClick={handleToggleMyDonations}>
                <HandCoins className="h-4 w-4" />
                {showMyDonations ? "Hide my donations" : "My donations"}
              </Button>
            )}
            {canCreateDonation && (
              <Button onClick={() => setShowForm((current) => !current)}>
                <Plus className="h-4 w-4" />
                {showForm ? "Close form" : "Create donation detail"}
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

        {canCreateDonation && showForm && (
          <Card>
            <CardHeader>
              <CardTitle>Create donation detail</CardTitle>
              <CardDescription>Add the campaign story, goal, timeline, image, and impact areas.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateDonation} className="grid gap-4 md:grid-cols-2">
                <Input
                  name="title"
                  value={donationForm.title}
                  onChange={handleFormChange}
                  placeholder="Donation title"
                  required
                />
                <Input
                  name="category"
                  value={donationForm.category}
                  onChange={handleFormChange}
                  placeholder="Category"
                />
                <Input
                  name="organizer"
                  value={donationForm.organizer}
                  onChange={handleFormChange}
                  placeholder="Organizer or department"
                />
                <Input
                  name="beneficiaries"
                  value={donationForm.beneficiaries}
                  onChange={handleFormChange}
                  placeholder="Beneficiaries"
                />
                <Input
                  name="goalAmount"
                  type="number"
                  min="1"
                  value={donationForm.goalAmount}
                  onChange={handleFormChange}
                  placeholder="Goal amount"
                  required
                />
                <Input
                  name="raisedAmount"
                  type="number"
                  min="0"
                  value={donationForm.raisedAmount}
                  onChange={handleFormChange}
                  placeholder="Already raised amount"
                />
                <Input
                  name="donorCount"
                  type="number"
                  min="0"
                  value={donationForm.donorCount}
                  onChange={handleFormChange}
                  placeholder="Existing donor count"
                />
                <Input
                  name="deadline"
                  type="date"
                  value={donationForm.deadline}
                  onChange={handleFormChange}
                />
                <select
                  name="status"
                  value={donationForm.status}
                  onChange={handleFormChange}
                  className="h-10 rounded-md border bg-background px-3 text-sm"
                >
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                  <option value="completed">Completed</option>
                </select>
                <Input
                  key={fileInputKey}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageChange}
                  className="cursor-pointer"
                />
                <Input
                  name="impactAreas"
                  value={donationForm.impactAreas}
                  onChange={handleFormChange}
                  placeholder="Impact areas, comma separated"
                  className="md:col-span-2"
                />
                <textarea
                  name="description"
                  value={donationForm.description}
                  onChange={handleFormChange}
                  placeholder="Donation detail and impact story"
                  required
                  className="min-h-24 rounded-md border bg-background px-3 py-2 text-sm outline-none md:col-span-2"
                />
                <Button type="submit" className="md:col-span-2" disabled={isSubmitting}>
                  {isSubmitting ? "Creating..." : "Publish donation detail"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {canViewMyDonations && showMyDonations && (
          <Card>
            <CardHeader>
              <CardTitle>My donations</CardTitle>
              <CardDescription>
                {loadingMyDonations
                  ? "Loading your donations..."
                  : `${myDonations.length} donation${myDonations.length === 1 ? "" : "s"} completed till date.`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {myDonations.length === 0 ? (
                <p className="rounded-md border p-4 text-sm text-muted-foreground">
                  You have not completed any donations yet.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-md border">
                  <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                    <thead className="bg-secondary text-primary">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Donation</th>
                        <th className="px-4 py-3 font-semibold">Category</th>
                        <th className="px-4 py-3 font-semibold">Amount</th>
                        <th className="px-4 py-3 font-semibold">Date</th>
                        <th className="px-4 py-3 font-semibold">Payment ID</th>
                        <th className="px-4 py-3 font-semibold">Message</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {myDonations.map((entry) => (
                        <tr key={entry._id} className="bg-card">
                          <td className="px-4 py-3 font-medium">
                            <Link to={`/donations/${entry.donation?._id}`} className="text-primary hover:underline">
                              {entry.donation?.title || "Donation"}
                            </Link>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {entry.donation?.category || "General"}
                          </td>
                          <td className="px-4 py-3">{formatCurrency(entry.amount)}</td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {formatDate(entry.donatedAt || entry.createdAt)}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {entry.razorpayPaymentId || "Recorded"}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {entry.message || "No message"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="grid gap-4 p-4 md:grid-cols-[1fr_220px]">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by campaign, category, impact..."
                className="pl-9"
              />
            </div>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="h-10 rounded-md border bg-background px-3 text-sm"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="completed">Completed</option>
            </select>
          </CardContent>
        </Card>

        <section className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredDonations.map((donation) => {
            const progress = getProgress(donation);

            return (
              <Link key={donation.id} to={`/donations/${donation.id}`} className="block h-full">
                <Card className="flex h-full min-h-[520px] flex-col overflow-hidden transition-colors hover:border-primary">
                  <div className="h-44 bg-secondary">
                    {donation.imageUrl ? (
                      <img src={donation.imageUrl} alt={donation.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-primary">
                        <HandCoins className="h-12 w-12" />
                      </div>
                    )}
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
                          {donation.title}
                        </CardTitle>
                        <CardDescription className="mt-2 truncate">
                          {donation.category || donation.organizer || "Donation"}
                        </CardDescription>
                      </div>
                      <span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-primary">
                        {donation.status}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col gap-4">
                    <div className="space-y-2 text-sm text-muted-foreground">
                      <span className="flex items-center gap-2">
                        <IndianRupee className="h-4 w-4 shrink-0" />
                        <span>{formatCurrency(donation.raisedAmount)} raised</span>
                      </span>
                      <span className="flex items-center gap-2">
                        <Target className="h-4 w-4 shrink-0" />
                        <span>Goal {formatCurrency(donation.goalAmount)}</span>
                      </span>
                      <span className="flex items-center gap-2">
                        <Users className="h-4 w-4 shrink-0" />
                        <span>{donation.donorCount || 0} donors</span>
                      </span>
                      <span className="flex items-center gap-2">
                        <CalendarDays className="h-4 w-4 shrink-0" />
                        <span>{formatDate(donation.deadline)}</span>
                      </span>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{progress}% funded</span>
                        <span>{formatCurrency(donation.goalAmount - donation.raisedAmount)} left</span>
                      </div>
                      <div className="mt-2 h-2 rounded-full bg-secondary">
                        <div className="h-2 rounded-full bg-primary" style={{ width: `${progress}%` }} />
                      </div>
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
                      {donation.description}
                    </p>
                    <div className="mt-auto flex min-h-8 flex-wrap gap-2">
                      {(donation.impactAreas || []).slice(0, 2).map((area) => (
                        <span key={area} className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground">
                          {area}
                        </span>
                      ))}
                      {donation.category && (
                        <span className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground">
                          {donation.category}
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </section>

        {filteredDonations.length === 0 && (
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">
              No donation details found. Admins can create the first donation campaign.
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
