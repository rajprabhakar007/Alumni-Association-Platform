import { createElement, useEffect, useState } from "react";
import { ArrowLeft, Award, Building2, Calendar, ImagePlus, Trophy, UserRound } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { getSuccessStoryById } from "../api/platformApi";
import AppLayout from "../app_layout";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";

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

const DetailItem = ({ icon, label, value }) => {
  if (!value) return null;

  return (
    <div className="rounded-md border bg-background px-4 py-3">
      <span className="flex items-center gap-2 text-xs font-semibold uppercase text-muted-foreground">
        {createElement(icon, { className: "h-4 w-4 text-primary" })}
        {label}
      </span>
      <p className="mt-2 text-sm font-medium">{value}</p>
    </div>
  );
};

export default function StoryDetailsPage() {
  const { storyId } = useParams();
  const navigate = useNavigate();
  const [story, setStory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadStory = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getSuccessStoryById(storyId);
        setStory(data);
      } catch {
        setError("Success story not found.");
      } finally {
        setLoading(false);
      }
    };

    loadStory();
  }, [storyId]);

  if (loading) {
    return (
      <AppLayout>
        <div className="rounded-md border bg-card px-5 py-4 text-sm text-muted-foreground">Loading story...</div>
      </AppLayout>
    );
  }

  if (error || !story) {
    return (
      <AppLayout>
        <div className="space-y-4">
          <Button variant="outline" onClick={() => navigate("/stories")}>
            <ArrowLeft className="h-4 w-4" />
            Back to stories
          </Button>
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">{error || "Success story not found."}</CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  const isCollegeStory = story.storyType === "college";

  return (
    <AppLayout>
      <div className="space-y-6">
        <Button variant="outline" onClick={() => navigate("/stories")}>
          <ArrowLeft className="h-4 w-4" />
          Back to stories
        </Button>

        <section className="overflow-hidden rounded-lg border bg-card">
          <div className="h-72 bg-secondary">
            {story.imageUrl ? (
              <img src={story.imageUrl} alt={story.title} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground">
                <ImagePlus className="h-10 w-10" />
              </div>
            )}
          </div>
          <div className="p-6 lg:p-8">
            <span className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary">
              {isCollegeStory ? <Building2 className="h-3.5 w-3.5" /> : <UserRound className="h-3.5 w-3.5" />}
              {isCollegeStory ? "College achievement" : "Alumni success"}
            </span>
            <h1 className="mt-4 max-w-4xl text-3xl font-bold leading-tight">{story.title}</h1>
            <p className="mt-4 max-w-4xl text-base leading-7 text-muted-foreground">{story.impact}</p>
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
          <Card>
            <CardContent className="grid gap-3 p-5">
              {isCollegeStory ? (
                <>
                  <DetailItem icon={Trophy} label="Achievement" value={story.achievementName} />
                  <DetailItem icon={Award} label="Category" value={story.category} />
                  <DetailItem icon={Building2} label="Organizer" value={story.organizer} />
                  <DetailItem icon={Calendar} label="Achievement Date" value={formatDate(story.achievementDate || story.publishedAt)} />
                </>
              ) : (
                <>
                  <DetailItem icon={UserRound} label="Alumni" value={story.name} />
                  <DetailItem icon={Award} label="Batch and Branch" value={[story.batch && `Batch ${story.batch}`, story.branch].filter(Boolean).join(" - ")} />
                  <DetailItem icon={Building2} label="Role" value={[story.currentRole, story.company].filter(Boolean).join(" at ")} />
                  <DetailItem icon={Calendar} label="Published" value={formatDate(story.publishedAt)} />
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <h2 className="text-xl font-bold">Story Details</h2>
              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-muted-foreground">
                {story.description || story.impact}
              </p>
            </CardContent>
          </Card>
        </section>
      </div>
    </AppLayout>
  );
}
