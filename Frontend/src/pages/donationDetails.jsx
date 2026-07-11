import { createElement, useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CreditCard,
  HandCoins,
  IndianRupee,
  Layers,
  Pencil,
  Target,
  Trash2,
  User,
  Users,
} from "lucide-react";
import { useSelector } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  createDonationOrder,
  deleteDonationDetail,
  getDonationById,
  getDonationContributions,
  updateDonationDetail,
  verifyDonationPayment,
} from "../api/platformApi";
import AppLayout from "../app_layout";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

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

const getProgress = (donation) => {
  const goal = Number(donation?.goalAmount || 0);
  const raised = Number(donation?.raisedAmount || 0);

  if (!goal) return 0;
  return Math.min(100, Math.round((raised / goal) * 100));
};

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

export default function DonationDetailsPage() {
  const { donationId } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.user);
  const [donation, setDonation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showEditForm, setShowEditForm] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [editImageFile, setEditImageFile] = useState(null);
  const [editFileInputKey, setEditFileInputKey] = useState(0);
  const [donationForm, setDonationForm] = useState({
    amount: "",
    donorName: user?.name || "",
    donorEmail: user?.email || "",
    message: "",
    anonymous: false,
  });
  const [actionMessage, setActionMessage] = useState("");
  const [actionMessageType, setActionMessageType] = useState("success");
  const [processingAction, setProcessingAction] = useState("");
  const [contributions, setContributions] = useState([]);
  const [loadingContributions, setLoadingContributions] = useState(false);
  const userRole = user?.role?.toLowerCase();
  const canManageDonation = userRole === "admin";
  const canDonate = ["alumni", "student"].includes(userRole);

  useEffect(() => {
    let isMounted = true;

    const loadDonation = async () => {
      try {
        const data = await getDonationById(donationId);

        if (isMounted) {
          setDonation(data);
          setError("");
        }
      } catch {
        if (isMounted) {
          setError("Donation detail not found.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadDonation();

    return () => {
      isMounted = false;
    };
  }, [donationId]);

  useEffect(() => {
    if (!canManageDonation || !donationId) return;

    let isMounted = true;

    const loadContributions = async () => {
      setLoadingContributions(true);

      try {
        const data = await getDonationContributions(donationId);

        if (isMounted) {
          setContributions(data);
        }
      } catch {
        if (isMounted) {
          setContributions([]);
        }
      } finally {
        if (isMounted) {
          setLoadingContributions(false);
        }
      }
    };

    loadContributions();

    return () => {
      isMounted = false;
    };
  }, [canManageDonation, donationId]);

  if (loading) {
    return (
      <AppLayout>
        <div className="rounded-md border bg-card px-6 py-5 text-sm text-muted-foreground">
          Loading donation details...
        </div>
      </AppLayout>
    );
  }

  if (error || !donation) {
    return (
      <AppLayout>
        <div className="space-y-4">
          <Button asChild variant="outline">
            <Link to="/donations">
              <ArrowLeft className="h-4 w-4" />
              Back to donations
            </Link>
          </Button>
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">
              {error || "Donation detail not found."}
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  const progress = getProgress(donation);
  const remainingAmount = Math.max(0, Number(donation.goalAmount || 0) - Number(donation.raisedAmount || 0));
  const isAcceptingDonations = donation.status === "active";
  const detailItems = [
    { icon: Target, label: "Goal", value: formatCurrency(donation.goalAmount) },
    { icon: IndianRupee, label: "Raised", value: formatCurrency(donation.raisedAmount) },
    { icon: Users, label: "Donors", value: donation.donorCount || 0 },
    { icon: CalendarDays, label: "Deadline", value: formatDate(donation.deadline) },
    { icon: Layers, label: "Category", value: donation.category || "General" },
    { icon: User, label: "Created by", value: donation.createdBy?.name || "Admin" },
  ];

  const openEditForm = () => {
    setEditForm({
      title: donation.title || "",
      category: donation.category || "",
      organizer: donation.organizer || "",
      beneficiaries: donation.beneficiaries || "",
      impactAreas: donation.impactAreas?.join(", ") || "",
      goalAmount: donation.goalAmount || "",
      raisedAmount: donation.raisedAmount || "",
      donorCount: donation.donorCount || "",
      deadline: toDateInputValue(donation.deadline),
      status: donation.status || "active",
      description: donation.description || "",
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

  const handleDonationFormChange = (event) => {
    const { name, type, checked, value } = event.target;
    setDonationForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleUpdateDonation = async (event) => {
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
      const response = await updateDonationDetail(donation.id, payload);
      setDonation(response.donation);
      setShowEditForm(false);
      setEditImageFile(null);
      setActionMessageType("success");
      setActionMessage(response.message || "Donation detail updated successfully.");
    } catch (err) {
      setActionMessageType("error");
      setActionMessage(err.response?.data?.message || "Unable to update this donation detail.");
    } finally {
      setProcessingAction("");
    }
  };

  const handleDeleteDonation = async () => {
    if (!window.confirm("Delete this donation detail?")) return;

    setProcessingAction("delete");
    setActionMessage("");

    try {
      await deleteDonationDetail(donation.id);
      navigate("/donations", { replace: true });
    } catch (err) {
      setActionMessageType("error");
      setActionMessage(err.response?.data?.message || "Unable to delete this donation detail.");
      setProcessingAction("");
    }
  };

  const refreshContributions = async () => {
    if (!canManageDonation) return;

    try {
      const data = await getDonationContributions(donation.id);
      setContributions(data);
    } catch {
      setContributions([]);
    }
  };

  const handleDonate = async (event) => {
    event.preventDefault();

    if (!canDonate) {
      setActionMessageType("error");
      setActionMessage("Only students and alumni can donate.");
      return;
    }

    setProcessingAction("donate");
    setActionMessage("");

    try {
      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        throw new Error("Unable to load Razorpay checkout.");
      }

      const orderResponse = await createDonationOrder(donation.id, {
        ...donationForm,
        amount: Number(donationForm.amount),
      });

      const checkout = new window.Razorpay({
        key: orderResponse.keyId,
        amount: orderResponse.order.amount,
        currency: orderResponse.order.currency,
        name: "AlmaConnect Donations",
        description: donation.title,
        order_id: orderResponse.order.id,
        prefill: {
          name: donationForm.anonymous ? "" : donationForm.donorName,
          email: donationForm.anonymous ? "" : donationForm.donorEmail,
        },
        notes: {
          donationId: donation.id,
          contributionId: orderResponse.contribution?._id,
        },
        theme: {
          color: "#2563eb",
        },
        handler: async (paymentResponse) => {
          try {
            const response = await verifyDonationPayment(donation.id, {
              contributionId: orderResponse.contribution?._id,
              ...paymentResponse,
            });

            setDonation(response.donation);
            setDonationForm((current) => ({
              ...current,
              amount: "",
              message: "",
              anonymous: false,
            }));
            setActionMessageType("success");
            setActionMessage(response.message || "Donation completed successfully.");
            await refreshContributions();
          } catch (err) {
            setActionMessageType("error");
            setActionMessage(err.response?.data?.message || "Payment verification failed.");
          } finally {
            setProcessingAction("");
          }
        },
        modal: {
          ondismiss: () => {
            setProcessingAction("");
          },
        },
      });

      checkout.open();
    } catch (err) {
      setActionMessageType("error");
      setActionMessage(err.response?.data?.message || err.message || "Unable to start donation payment.");
      setProcessingAction("");
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <Button asChild variant="outline">
          <Link to="/donations">
            <ArrowLeft className="h-4 w-4" />
            Back to donations
          </Link>
        </Button>

        {canManageDonation && showEditForm && (
          <Card>
            <CardHeader>
              <CardTitle>Edit donation detail</CardTitle>
              <CardDescription>Update the campaign story, goal, image, status, or progress numbers.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateDonation} className="grid gap-4 md:grid-cols-2">
                <Input name="title" value={editForm.title || ""} onChange={handleEditFormChange} required />
                <Input name="category" value={editForm.category || ""} onChange={handleEditFormChange} />
                <Input name="organizer" value={editForm.organizer || ""} onChange={handleEditFormChange} />
                <Input name="beneficiaries" value={editForm.beneficiaries || ""} onChange={handleEditFormChange} />
                <Input
                  name="goalAmount"
                  type="number"
                  min="1"
                  value={editForm.goalAmount || ""}
                  onChange={handleEditFormChange}
                  required
                />
                <Input
                  name="raisedAmount"
                  type="number"
                  min="0"
                  value={editForm.raisedAmount || ""}
                  onChange={handleEditFormChange}
                />
                <Input
                  name="donorCount"
                  type="number"
                  min="0"
                  value={editForm.donorCount || ""}
                  onChange={handleEditFormChange}
                />
                <Input name="deadline" type="date" value={editForm.deadline || ""} onChange={handleEditFormChange} />
                <select
                  name="status"
                  value={editForm.status || "active"}
                  onChange={handleEditFormChange}
                  className="h-10 rounded-md border bg-background px-3 text-sm"
                >
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                  <option value="completed">Completed</option>
                </select>
                <Input
                  key={editFileInputKey}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleEditImageChange}
                  className="cursor-pointer"
                />
                <Input
                  name="impactAreas"
                  value={editForm.impactAreas || ""}
                  onChange={handleEditFormChange}
                  className="md:col-span-2"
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

        <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <Card className="overflow-hidden">
            <div className="h-72 bg-secondary">
              {donation.imageUrl ? (
                <img src={donation.imageUrl} alt={donation.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-primary">
                  <HandCoins className="h-16 w-16" />
                </div>
              )}
            </div>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-primary">{donation.category || "Donation"}</p>
                  <CardTitle className="mt-2 text-3xl leading-tight">{donation.title}</CardTitle>
                  <CardDescription className="mt-2">
                    {donation.organizer || donation.beneficiaries || "AlmaConnect giving campaign"}
                  </CardDescription>
                </div>
                <span className="w-fit rounded-full bg-secondary px-3 py-1 text-xs font-medium text-primary">
                  {donation.status}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{formatCurrency(donation.raisedAmount)} raised</span>
                  <span className="text-muted-foreground">Goal {formatCurrency(donation.goalAmount)}</span>
                </div>
                <div className="mt-3 h-2 rounded-full bg-secondary">
                  <div className="h-2 rounded-full bg-primary" style={{ width: `${progress}%` }} />
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {progress}% funded. {formatCurrency(remainingAmount)} remaining.
                </p>
              </div>

              <div>
                <h2 className="font-semibold">Description</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                  {donation.description}
                </p>
              </div>

              {(donation.beneficiaries || donation.impactAreas?.length > 0) && (
                <div className="grid gap-4 md:grid-cols-2">
                  {donation.beneficiaries && (
                    <div>
                      <h2 className="font-semibold">Beneficiaries</h2>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">{donation.beneficiaries}</p>
                    </div>
                  )}
                  {donation.impactAreas?.length > 0 && (
                    <div>
                      <h2 className="font-semibold">Impact Areas</h2>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {donation.impactAreas.map((area) => (
                          <span key={area} className="rounded-full border px-3 py-1 text-xs text-muted-foreground">
                            {area}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="h-fit">
              <CardHeader>
                <CardTitle className="text-xl">Donation Details</CardTitle>
                <CardDescription>Progress, ownership, and secure contribution.</CardDescription>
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
                {canManageDonation && (
                  <div className="grid gap-2 border-t pt-4">
                    <Button type="button" variant="outline" onClick={openEditForm}>
                      <Pencil className="h-4 w-4" />
                      Edit donation detail
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={handleDeleteDonation}
                      disabled={processingAction === "delete"}
                    >
                      <Trash2 className="h-4 w-4" />
                      {processingAction === "delete" ? "Deleting..." : "Delete donation detail"}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {canDonate && (
              <Card className="h-fit">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <CreditCard className="h-5 w-5 text-primary" />
                    Donate
                  </CardTitle>
                  <CardDescription>Enter an amount and continue to Razorpay checkout.</CardDescription>
                </CardHeader>
                <CardContent>
                  {isAcceptingDonations ? (
                    <form onSubmit={handleDonate} className="space-y-4">
                      <div className="relative">
                        <IndianRupee className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          name="amount"
                          type="number"
                          min="1"
                          value={donationForm.amount}
                          onChange={handleDonationFormChange}
                          placeholder="Amount"
                          className="pl-9"
                          required
                        />
                      </div>
                      <Input
                        name="donorName"
                        value={donationForm.donorName}
                        onChange={handleDonationFormChange}
                        placeholder="Donor name"
                        disabled={donationForm.anonymous}
                      />
                      <Input
                        name="donorEmail"
                        type="email"
                        value={donationForm.donorEmail}
                        onChange={handleDonationFormChange}
                        placeholder="Email"
                        disabled={donationForm.anonymous}
                      />
                      <textarea
                        name="message"
                        value={donationForm.message}
                        onChange={handleDonationFormChange}
                        placeholder="Optional message"
                        className="min-h-24 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none"
                      />
                      <label className="flex items-center gap-2 text-sm text-muted-foreground">
                        <input
                          name="anonymous"
                          type="checkbox"
                          checked={donationForm.anonymous}
                          onChange={handleDonationFormChange}
                          className="h-4 w-4 cursor-pointer"
                        />
                        Donate anonymously
                      </label>
                      <Button type="submit" className="w-full" disabled={processingAction === "donate"}>
                        <CreditCard className="h-4 w-4" />
                        {processingAction === "donate" ? "Opening Razorpay..." : "Donate now"}
                      </Button>
                    </form>
                  ) : (
                    <div className="rounded-md border bg-secondary px-3 py-2 text-sm font-medium text-primary">
                      This donation is not accepting payments right now.
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </section>

        {canManageDonation && (
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Donation Contributions</CardTitle>
              <CardDescription>
                {loadingContributions
                  ? "Loading contributions..."
                  : `${contributions.length} contribution${contributions.length === 1 ? "" : "s"} recorded for this donation.`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {contributions.length === 0 ? (
                <p className="rounded-md border p-4 text-sm text-muted-foreground">
                  No contributions have been recorded for this donation yet.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-md border">
                  <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                    <thead className="bg-secondary text-primary">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Donor</th>
                        <th className="px-4 py-3 font-semibold">Email</th>
                        <th className="px-4 py-3 font-semibold">Amount</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Date</th>
                        <th className="px-4 py-3 font-semibold">Message</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {contributions.map((contribution) => {
                        const donor = contribution.user || {};
                        const donorName = contribution.anonymous
                          ? "Anonymous donor"
                          : contribution.donorName || donor.name || "Donor";

                        return (
                          <tr key={contribution._id} className="bg-card">
                            <td className="px-4 py-3 font-medium">{donorName}</td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {contribution.anonymous
                                ? "Hidden"
                                : contribution.donorEmail || donor.email || "Email not available"}
                            </td>
                            <td className="px-4 py-3">{formatCurrency(contribution.amount)}</td>
                            <td className="px-4 py-3">
                              <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-primary">
                                {contribution.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {formatDate(contribution.donatedAt || contribution.createdAt)}
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {contribution.message || "No message"}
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
