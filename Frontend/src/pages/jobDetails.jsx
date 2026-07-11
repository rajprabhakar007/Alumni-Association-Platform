import { createElement, useEffect, useState } from "react";
import { ArrowLeft, Briefcase, Building2, CalendarDays, MapPin, Pencil, Trash2, User } from "lucide-react";
import { useSelector } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  applyToJob,
  deleteJob,
  getJobApplicants,
  getJobById,
  requestJobReferral,
  updateJob,
} from "../api/platformApi";
import AppLayout from "../app_layout";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";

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

const getUserId = (value) => {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value._id || value.id || "";
};

const hasUserEntry = (entries = [], userId) =>
  Boolean(userId) && entries.some((entry) => getUserId(entry.user) === userId);

export default function JobDetailsPage() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.user);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showEditForm, setShowEditForm] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [editImageFile, setEditImageFile] = useState(null);
  const [editFileInputKey, setEditFileInputKey] = useState(0);
  const [actionMessage, setActionMessage] = useState("");
  const [actionMessageType, setActionMessageType] = useState("success");
  const [processingAction, setProcessingAction] = useState("");
  const [applicants, setApplicants] = useState([]);
  const [loadingApplicants, setLoadingApplicants] = useState(false);
  const currentUserId = getUserId(user);
  const userRole = user?.role?.toLowerCase();
  const posterId = getUserId(job?.postedByUser);
  const isJobPoster = currentUserId && posterId === currentUserId;
  const canManageJob = userRole === "admin" || isJobPoster;
  const canApplyForJob = userRole !== "admin" && !isJobPoster;
  const hasApplied = hasUserEntry(job?.applicants, currentUserId);
  const hasRequestedReferral = hasUserEntry(job?.referralRequests, currentUserId);
  const isAlumniPostedJob = job?.postedByUser?.role?.toLowerCase() === "alumni";
  const canAskReferral = isAlumniPostedJob && canApplyForJob;

  useEffect(() => {
    let isMounted = true;

    const loadJob = async () => {
      try {
        const data = await getJobById(jobId);

        if (isMounted) {
          setJob(data);
          setError("");
        }
      } catch {
        if (isMounted) {
          setError("Job post not found.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadJob();

    return () => {
      isMounted = false;
    };
  }, [jobId]);

  useEffect(() => {
    if (!canManageJob || !jobId) return;

    let isMounted = true;

    const loadApplicants = async () => {
      setLoadingApplicants(true);

      try {
        const data = await getJobApplicants(jobId);

        if (isMounted) {
          setApplicants(data);
        }
      } catch {
        if (isMounted) {
          setApplicants([]);
        }
      } finally {
        if (isMounted) {
          setLoadingApplicants(false);
        }
      }
    };

    loadApplicants();

    return () => {
      isMounted = false;
    };
  }, [canManageJob, jobId]);

  if (loading) {
    return (
      <AppLayout>
        <div className="rounded-md border bg-card px-6 py-5 text-sm text-muted-foreground">
          Loading job details...
        </div>
      </AppLayout>
    );
  }

  if (error || !job) {
    return (
      <AppLayout>
        <div className="space-y-4">
          <Button asChild variant="outline">
            <Link to="/jobs">
              <ArrowLeft className="h-4 w-4" />
              Back to jobs
            </Link>
          </Button>
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">
              {error || "Job post not found."}
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  const detailItems = [
    { icon: Building2, label: "Company", value: job.company },
    { icon: MapPin, label: "Location", value: job.location },
    { icon: Briefcase, label: "Industry", value: job.industry || "General" },
    { icon: CalendarDays, label: "Deadline", value: formatDate(job.deadline) },
    { icon: User, label: "Posted by", value: job.postedBy || job.postedByUser?.name || "EchoAlma member" },
    { icon: CalendarDays, label: "Posted on", value: formatDate(job.createdAt) },
  ];
  const openEditForm = () => {
    setEditForm({
      title: job.title || "",
      company: job.company || "",
      location: job.location || "",
      type: job.type || "Full-time",
      industry: job.industry || "",
      skills: job.skills?.join(", ") || "",
      deadline: toDateInputValue(job.deadline),
      description: job.description || "",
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

  const handleApply = async () => {
    setProcessingAction("apply");
    setActionMessage("");

    try {
      const response = await applyToJob(job.id);
      setJob(response.job);
      setActionMessageType("success");
      setActionMessage(response.message || "Job application saved.");
    } catch (err) {
      setActionMessageType("error");
      setActionMessage(err.response?.data?.message || "Unable to apply for this job.");
    } finally {
      setProcessingAction("");
    }
  };

  const handleReferralRequest = async () => {
    setProcessingAction("referral");
    setActionMessage("");

    try {
      const response = await requestJobReferral(job.id);
      setJob(response.job);
      setActionMessageType("success");
      setActionMessage(response.message || "Referral request sent.");
    } catch (err) {
      setActionMessageType("error");
      setActionMessage(err.response?.data?.message || "Unable to request a referral.");
    } finally {
      setProcessingAction("");
    }
  };

  const handleUpdateJob = async (event) => {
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
      const response = await updateJob(job.id, payload);
      setJob(response.job);
      if (canManageJob) {
        setApplicants(response.job.applicants || []);
      }
      setShowEditForm(false);
      setEditImageFile(null);
      setActionMessageType("success");
      setActionMessage(response.message || "Job updated successfully.");
    } catch (err) {
      setActionMessageType("error");
      setActionMessage(err.response?.data?.message || "Unable to update this job.");
    } finally {
      setProcessingAction("");
    }
  };

  const handleDeleteJob = async () => {
    if (!window.confirm("Delete this job post?")) return;

    setProcessingAction("delete");
    setActionMessage("");

    try {
      await deleteJob(job.id);
      navigate("/jobs", { replace: true });
    } catch (err) {
      setActionMessageType("error");
      setActionMessage(err.response?.data?.message || "Unable to delete this job.");
      setProcessingAction("");
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <Button asChild variant="outline">
          <Link to="/jobs">
            <ArrowLeft className="h-4 w-4" />
            Back to jobs
          </Link>
        </Button>

        {canManageJob && showEditForm && (
          <Card>
            <CardHeader>
              <CardTitle>Edit job</CardTitle>
              <CardDescription>Update the opportunity details or upload a new image.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateJob} className="grid gap-4 md:grid-cols-2">
                <Input name="title" value={editForm.title || ""} onChange={handleEditFormChange} required />
                <Input name="company" value={editForm.company || ""} onChange={handleEditFormChange} required />
                <Input name="location" value={editForm.location || ""} onChange={handleEditFormChange} required />
                <select
                  name="type"
                  value={editForm.type || "Full-time"}
                  onChange={handleEditFormChange}
                  className="h-10 rounded-md border bg-background px-3 text-sm"
                >
                  <option>Full-time</option>
                  <option>Internship</option>
                  <option>Part-time</option>
                  <option>Contract</option>
                </select>
                <Input name="industry" value={editForm.industry || ""} onChange={handleEditFormChange} />
                <Input name="skills" value={editForm.skills || ""} onChange={handleEditFormChange} />
                <Input name="deadline" type="date" value={editForm.deadline || ""} onChange={handleEditFormChange} />
                <Input
                  key={editFileInputKey}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleEditImageChange}
                  className="cursor-pointer"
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

        <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <Card className="overflow-hidden">
            <div className="h-72 bg-secondary">
              {job.imageUrl ? (
                <img src={job.imageUrl} alt={job.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-primary">
                  <Briefcase className="h-16 w-16" />
                </div>
              )}
            </div>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-primary">{job.type}</p>
                  <CardTitle className="mt-2 text-3xl leading-tight">{job.title}</CardTitle>
                  <CardDescription className="mt-2">{job.company}</CardDescription>
                </div>
                <span className="w-fit rounded-full bg-secondary px-3 py-1 text-xs font-medium text-primary">
                  {job.type}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <h2 className="font-semibold">Description</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                  {job.description}
                </p>
              </div>

              {job.skills?.length > 0 && (
                <div>
                  <h2 className="font-semibold">Skills</h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {job.skills.map((skill) => (
                      <span key={skill} className="rounded-full border px-3 py-1 text-xs text-muted-foreground">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="h-fit">
            <CardHeader>
              <CardTitle className="text-xl">Job Details</CardTitle>
              <CardDescription>A quick summary of the opportunity.</CardDescription>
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
              {canManageJob && (
                <div className="grid gap-2 border-t pt-4">
                  <Button type="button" variant="outline" onClick={openEditForm}>
                    <Pencil className="h-4 w-4" />
                    Edit job
                  </Button>
                  <Button type="button" variant="destructive" onClick={handleDeleteJob} disabled={processingAction === "delete"}>
                    <Trash2 className="h-4 w-4" />
                    {processingAction === "delete" ? "Deleting..." : "Delete job"}
                  </Button>
                </div>
              )}
              <div className="grid gap-2 pt-2">
                {isJobPoster ? (
                  <div className="rounded-md border bg-secondary px-3 py-2 text-sm font-medium text-primary">
                    You posted this job.
                  </div>
                ) : userRole === "admin" ? (
                  <div className="rounded-md border bg-secondary px-3 py-2 text-sm font-medium text-primary">
                    Admins cannot apply for jobs.
                  </div>
                ) : (
                  <Button onClick={handleApply} disabled={hasApplied || processingAction === "apply"}>
                    {processingAction === "apply" ? "Applying..." : hasApplied ? "Applied" : "Apply interest"}
                  </Button>
                )}
                {canAskReferral && (
                  <Button
                    variant="outline"
                    onClick={handleReferralRequest}
                    disabled={hasRequestedReferral || processingAction === "referral"}
                  >
                    {processingAction === "referral"
                      ? "Sending..."
                      : hasRequestedReferral
                        ? "Referral requested"
                        : "Ask referral"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </section>

        {canManageJob && (
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Applied Candidates</CardTitle>
              <CardDescription>
                {loadingApplicants
                  ? "Loading applicants..."
                  : `${applicants.length} candidate${applicants.length === 1 ? "" : "s"} applied for this job.`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {applicants.length === 0 ? (
                <p className="rounded-md border p-4 text-sm text-muted-foreground">
                  No candidates have applied for this job yet.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-md border">
                  <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                    <thead className="bg-secondary text-primary">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Name</th>
                        <th className="px-4 py-3 font-semibold">Email</th>
                        <th className="px-4 py-3 font-semibold">Role</th>
                        <th className="px-4 py-3 font-semibold">Applied On</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {applicants.map((application) => {
                        const applicant = application.user || {};
                        const applicantName = applicant.name || "Applicant";
                        const applicantRole = applicant.role || "member";

                        return (
                          <tr key={application._id || getUserId(applicant)} className="bg-card">
                            <td className="px-4 py-3 font-medium">{applicantName}</td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {applicant.email || "Email not available"}
                            </td>
                            <td className="px-4 py-3">
                              <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-primary">
                                {applicantRole}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {formatDate(application.appliedAt)}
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
