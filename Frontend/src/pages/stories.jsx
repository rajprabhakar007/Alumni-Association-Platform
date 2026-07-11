import { createElement, useEffect, useState } from "react";
import { Award, Building2, Calendar, ImagePlus, Plus, Trophy, UserRound, X } from "lucide-react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { createSuccessStory, getSuccessStories } from "../api/platformApi";
import AppLayout from "../app_layout";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { cn } from "../lib/utils";

const emptyStory = {
  storyType: "alumni",
  name: "",
  batch: "",
  branch: "",
  currentRole: "",
  company: "",
  achievementName: "",
  category: "",
  organizer: "",
  achievementDate: "",
  title: "",
  impact: "",
  description: "",
  image: null,
};

const storyTypeOptions = [
  { value: "alumni", label: "Alumni success", icon: UserRound },
  { value: "college", label: "College achievement", icon: Building2 },
];

const formatDate = (date) => {
  if (!date) return "Recently published";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Recently published";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const buildStoryFormData = (storyForm) => {
  const formData = new FormData();

  Object.entries(storyForm).forEach(([key, value]) => {
    if (key === "image") {
      if (value) formData.append("image", value);
      return;
    }

    if (value !== undefined && value !== null && value !== "") {
      formData.append(key, value);
    }
  });

  return formData;
};

export default function StoriesPage() {
  const { user } = useSelector((state) => state.user);
  const isAdmin = user?.role?.toLowerCase() === "admin";
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [storyForm, setStoryForm] = useState(emptyStory);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const loadStories = async () => {
      setLoading(true);
      const data = await getSuccessStories();
      setStories(data);
      setLoading(false);
    };

    loadStories();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setStoryForm((current) => ({ ...current, [name]: value }));
  };

  const handleTypeChange = (storyType) => {
    setStoryForm((current) => ({ ...current, storyType }));
  };

  const handleImageChange = (event) => {
    setStoryForm((current) => ({ ...current, image: event.target.files?.[0] || null }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    if (!storyForm.image) {
      setError("Please upload an image for this story.");
      setSaving(false);
      return;
    }

    try {
      const savedStory = await createSuccessStory(buildStoryFormData(storyForm));
      setStories((current) => [savedStory, ...current]);
      setStoryForm(emptyStory);
      setShowForm(false);
      setMessage("Success story published.");
    } catch (submitError) {
      setError(submitError.response?.data?.message || "Unable to publish success story.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-primary">Success Story Tracking</p>
            <h1 className="mt-2 text-3xl font-bold">Celebrate alumni and college achievements.</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Publish verified alumni milestones, campus wins, awards, research outcomes, competitions, and institutional
              achievements from one place.
            </p>
          </div>
          {isAdmin && (
            <Button onClick={() => setShowForm((current) => !current)}>
              {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {showForm ? "Close form" : "Share story"}
            </Button>
          )}
        </section>

        {message && <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>}
        {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-destructive">{error}</p>}

        {isAdmin && showForm && (
          <Card>
            <CardHeader>
              <CardTitle>Publish a success story</CardTitle>
              <CardDescription>Add either an alumni milestone or a college achievement. Images upload to Cloudinary.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  {storyTypeOptions.map(({ value, label, icon }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => handleTypeChange(value)}
                      className={cn(
                        "flex items-center gap-3 rounded-md border px-4 py-3 text-left text-sm font-medium transition-colors",
                        storyForm.storyType === value
                          ? "border-primary bg-primary text-primary-foreground"
                          : "bg-card hover:bg-secondary",
                      )}
                    >
                      {createElement(icon, { className: "h-5 w-5" })}
                      {label}
                    </button>
                  ))}
                </div>

                {storyForm.storyType === "alumni" ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    <Input name="name" value={storyForm.name} onChange={handleChange} placeholder="Alumni name" required />
                    <Input name="batch" value={storyForm.batch} onChange={handleChange} placeholder="Batch" required />
                    <Input name="branch" value={storyForm.branch} onChange={handleChange} placeholder="Branch" required />
                    <Input
                      name="currentRole"
                      value={storyForm.currentRole}
                      onChange={handleChange}
                      placeholder="Current role"
                    />
                    <Input name="company" value={storyForm.company} onChange={handleChange} placeholder="Company" />
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    <Input
                      name="achievementName"
                      value={storyForm.achievementName}
                      onChange={handleChange}
                      placeholder="Achievement or award name"
                      required
                    />
                    <Input
                      name="category"
                      value={storyForm.category}
                      onChange={handleChange}
                      placeholder="Category"
                    />
                    <Input
                      name="organizer"
                      value={storyForm.organizer}
                      onChange={handleChange}
                      placeholder="Organizer or awarding body"
                    />
                    <Input
                      name="achievementDate"
                      type="date"
                      value={storyForm.achievementDate}
                      onChange={handleChange}
                    />
                  </div>
                )}

                <div className="grid gap-4 md:grid-cols-2">
                  <Input
                    name="title"
                    value={storyForm.title}
                    onChange={handleChange}
                    placeholder="Story headline"
                    className="md:col-span-2"
                    required
                  />
                  <textarea
                    name="impact"
                    value={storyForm.impact}
                    onChange={handleChange}
                    placeholder="Short impact summary"
                    className="min-h-24 rounded-md border bg-background px-3 py-2 text-sm outline-none md:col-span-2"
                    required
                  />
                  <textarea
                    name="description"
                    value={storyForm.description}
                    onChange={handleChange}
                    placeholder="Full story details"
                    className="min-h-28 rounded-md border bg-background px-3 py-2 text-sm outline-none md:col-span-2"
                  />
                  <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed bg-secondary/40 px-4 py-5 text-center text-sm text-muted-foreground md:col-span-2">
                    <ImagePlus className="h-6 w-6 text-primary" />
                    <span>{storyForm.image?.name || "Upload story image"}</span>
                    <Input type="file" accept="image/png,image/jpeg,image/jpg,image/webp" onChange={handleImageChange} className="hidden" />
                  </label>
                </div>

                <Button type="submit" disabled={saving}>
                  {saving ? "Publishing..." : "Publish story"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <div className="rounded-md border bg-card px-5 py-4 text-sm text-muted-foreground">Loading stories...</div>
        ) : stories.length ? (
          <section className="grid gap-4 xl:grid-cols-3">
            {stories.map((story) => {
              const isCollegeStory = story.storyType === "college";

              return (
                <Link key={story.id} to={`/stories/${story.id}`} className="group block">
                  <Card className="h-full overflow-hidden transition-colors group-hover:border-primary">
                    {story.imageUrl ? (
                      <img src={story.imageUrl} alt={story.title} className="h-48 w-full object-cover" />
                    ) : (
                      <div className="flex h-48 w-full items-center justify-center bg-secondary text-muted-foreground">
                        <ImagePlus className="h-8 w-8" />
                      </div>
                    )}
                    <CardHeader>
                      <span className="inline-flex w-fit items-center gap-2 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary">
                        {isCollegeStory ? <Building2 className="h-3.5 w-3.5" /> : <UserRound className="h-3.5 w-3.5" />}
                        {isCollegeStory ? "College achievement" : "Alumni success"}
                      </span>
                      <CardTitle className="text-xl leading-7 transition-colors group-hover:text-primary">{story.title}</CardTitle>
                      <CardDescription>{story.impact}</CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-2 text-sm text-muted-foreground">
                      {story.description && <p className="mb-2 line-clamp-3 leading-6">{story.description}</p>}
                      {isCollegeStory ? (
                        <>
                          <span className="flex items-center gap-2">
                            <Trophy className="h-4 w-4" />
                            {story.achievementName || "College achievement"}
                          </span>
                          <span className="flex items-center gap-2">
                            <Award className="h-4 w-4" />
                            {story.category || story.organizer || "Institutional win"}
                          </span>
                          <span className="flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            {formatDate(story.achievementDate || story.publishedAt)}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="flex items-center gap-2">
                            <UserRound className="h-4 w-4" />
                            {story.name}
                            {story.currentRole ? ` - ${story.currentRole}` : ""}
                          </span>
                          <span className="flex items-center gap-2">
                            <Award className="h-4 w-4" />
                            Batch {story.batch} - {story.branch}
                          </span>
                          <span className="flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            {formatDate(story.publishedAt)}
                          </span>
                        </>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </section>
        ) : (
          <div className="rounded-md border bg-card px-5 py-8 text-center text-sm text-muted-foreground">
            No success stories published yet.
          </div>
        )}
      </div>
    </AppLayout>
  );
}
