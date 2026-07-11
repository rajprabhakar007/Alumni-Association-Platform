import { useEffect, useMemo, useState } from "react";
import { Briefcase, CalendarDays, MapPin, Plus, Search } from "lucide-react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { createJob, getAppliedJobs, getJobs } from "../api/platformApi";
import AppLayout from "../app_layout";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";

const emptyJob = {
  title: "",
  company: "",
  location: "",
  type: "Full-time",
  industry: "",
  skills: "",
  deadline: "",
  description: "",
};

export default function JobsPage() {
  const { user } = useSelector((state) => state.user);
  const [jobs, setJobs] = useState([]);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showAppliedJobs, setShowAppliedJobs] = useState(false);
  const [jobForm, setJobForm] = useState(emptyJob);
  const [imageFile, setImageFile] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [appliedJobs, setAppliedJobs] = useState([]);
  const [loadingAppliedJobs, setLoadingAppliedJobs] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const userRole = user?.role?.toLowerCase();
  const canPostJob = ["alumni", "admin"].includes(userRole);

  useEffect(() => {
    const loadJobs = async () => {
      const data = await getJobs();
      setJobs(data);
    };

    loadJobs();
  }, []);

  const filteredJobs = useMemo(() => {
    const normalizedQuery = query.toLowerCase();

    const sourceJobs = showAppliedJobs ? appliedJobs : jobs;

    return sourceJobs.filter((job) => {
      const matchesQuery =
        !normalizedQuery ||
        [job.title, job.company, job.location, job.industry, job.description]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(normalizedQuery));
      const matchesType = !type || job.type === type;

      return matchesQuery && matchesType;
    });
  }, [appliedJobs, jobs, query, showAppliedJobs, type]);

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setJobForm((current) => ({ ...current, [name]: value }));
  };

  const handleImageChange = (event) => {
    setImageFile(event.target.files?.[0] || null);
  };

  const handleToggleAppliedJobs = async () => {
    const shouldShowApplied = !showAppliedJobs;
    setShowAppliedJobs(shouldShowApplied);
    setMessage("");

    if (shouldShowApplied) {
      setLoadingAppliedJobs(true);

      try {
        const data = await getAppliedJobs();
        setAppliedJobs(data);
      } catch (error) {
        setMessageType("error");
        setMessage(error.response?.data?.message || "Unable to load applied jobs.");
      } finally {
        setLoadingAppliedJobs(false);
      }
    }
  };

  const handlePostJob = async (event) => {
    event.preventDefault();

    if (!canPostJob) {
      setShowForm(false);
      return;
    }

    const payload = new FormData();
    Object.entries(jobForm).forEach(([key, value]) => {
      if (value) {
        payload.append(key, value);
      }
    });

    if (imageFile) {
      payload.append("image", imageFile);
    }

    setIsSubmitting(true);
    setMessage("");

    try {
      const savedJob = await createJob(payload);

      setJobs((current) => [savedJob, ...current]);
      setJobForm(emptyJob);
      setImageFile(null);
      setFileInputKey((current) => current + 1);
      setShowForm(false);
      setMessageType("success");
      setMessage("Job posted successfully.");
    } catch (error) {
      setMessageType("error");
      setMessage(error.response?.data?.message || "Unable to post job. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-primary">Job Portal</p>
            <h1 className="mt-2 text-3xl font-bold">Explore jobs and internships shared by alumni.</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Alumni can post openings, and students can discover trusted opportunities from the college network.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" onClick={handleToggleAppliedJobs}>
              <Briefcase className="h-4 w-4" />
              {showAppliedJobs ? "All jobs" : "Applied jobs"}
            </Button>
            {canPostJob && (
              <Button onClick={() => setShowForm((current) => !current)}>
                <Plus className="h-4 w-4" />
                {showForm ? "Close form" : "Post job"}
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

        {canPostJob && showForm && (
          <Card>
            <CardHeader>
              <CardTitle>Post an opportunity</CardTitle>
              <CardDescription>Share job openings, internships, freelance work, or referrals.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePostJob} className="grid gap-4 md:grid-cols-2">
                <Input
                  name="title"
                  value={jobForm.title}
                  onChange={handleFormChange}
                  placeholder="Role title"
                  required
                />
                <Input
                  name="company"
                  value={jobForm.company}
                  onChange={handleFormChange}
                  placeholder="Company"
                  required
                />
                <Input
                  name="location"
                  value={jobForm.location}
                  onChange={handleFormChange}
                  placeholder="Location"
                  required
                />
                <select
                  name="type"
                  value={jobForm.type}
                  onChange={handleFormChange}
                  className="h-10 rounded-md border bg-background px-3 text-sm"
                >
                  <option>Full-time</option>
                  <option>Internship</option>
                  <option>Part-time</option>
                  <option>Contract</option>
                </select>
                <Input
                  name="industry"
                  value={jobForm.industry}
                  onChange={handleFormChange}
                  placeholder="Industry"
                />
                <Input
                  name="skills"
                  value={jobForm.skills}
                  onChange={handleFormChange}
                  placeholder="Skills, comma separated"
                />
                <Input
                  name="deadline"
                  type="date"
                  value={jobForm.deadline}
                  onChange={handleFormChange}
                />
                <Input
                  key={fileInputKey}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageChange}
                  className="cursor-pointer"
                />
                <textarea
                  name="description"
                  value={jobForm.description}
                  onChange={handleFormChange}
                  placeholder="Short description"
                  required
                  className="min-h-24 rounded-md border bg-background px-3 py-2 text-sm outline-none md:col-span-2"
                />
                <Button type="submit" className="md:col-span-2" disabled={isSubmitting}>
                  {isSubmitting ? "Publishing..." : "Publish job"}
                </Button>
              </form>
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
                placeholder="Search by role, company, location..."
                className="pl-9"
              />
            </div>
            <select
              value={type}
              onChange={(event) => setType(event.target.value)}
              className="h-10 rounded-md border bg-background px-3 text-sm"
            >
              <option value="">All job types</option>
              <option value="Full-time">Full-time</option>
              <option value="Internship">Internship</option>
              <option value="Part-time">Part-time</option>
              <option value="Contract">Contract</option>
            </select>
          </CardContent>
        </Card>

        {showAppliedJobs && (
          <div className="rounded-md border bg-card px-4 py-3 text-sm text-muted-foreground">
            {loadingAppliedJobs
              ? "Loading applied jobs..."
              : "Showing jobs you have applied for."}
          </div>
        )}

        <section className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredJobs.map((job) => (
            <Link key={job.id} to={`/jobs/${job.id}`} className="block h-full">
              <Card className="flex h-full min-h-[520px] flex-col overflow-hidden transition-colors hover:border-primary">
                <div className="h-44 bg-secondary">
                  {job.imageUrl ? (
                    <img src={job.imageUrl} alt={job.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-primary">
                      <Briefcase className="h-12 w-12" />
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
                        {job.title}
                      </CardTitle>
                      <CardDescription className="mt-2 truncate">{job.company}</CardDescription>
                    </div>
                    <span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-primary">
                      {job.type}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col gap-4">
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 shrink-0" />
                      <span className="truncate">{job.location}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <Briefcase className="h-4 w-4 shrink-0" />
                      <span className="truncate">{job.industry || "General"}</span>
                    </span>
                    {job.deadline && (
                      <span className="flex items-center gap-2">
                        <CalendarDays className="h-4 w-4 shrink-0" />
                        <span>{new Date(job.deadline).toLocaleDateString()}</span>
                      </span>
                    )}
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
                    {job.description}
                  </p>
                  <div className="mt-auto flex min-h-8 flex-wrap gap-2">
                    {job.skills?.slice(0, 3).map((skill) => (
                      <span key={skill} className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground">
                        {skill}
                      </span>
                    ))}
                    {job.skills?.length > 3 && (
                      <span className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground">
                        +{job.skills.length - 3}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </section>

        {filteredJobs.length === 0 && (
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">
              {showAppliedJobs
                ? "You have not applied for any jobs yet."
                : "No jobs found. Alumni and admins can post the first opportunity."}
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
