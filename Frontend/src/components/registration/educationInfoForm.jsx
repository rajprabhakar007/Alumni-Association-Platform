import { BookOpen, Building2, Calendar, GraduationCap, UserRound } from "lucide-react";
import { Button } from "../ui/button";
import { ThemeToggle } from "../theme_toggle";

export default function EducationInfoForm({
  error,
  prevStep,
  handleChange,
  formData,
  handleSubmit,
  submitting,
}) {
  const years = Array.from({ length: 35 }, (_, index) => 2000 + index);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="fixed right-4 top-4 z-20">
        <ThemeToggle />
      </div>
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl rounded-lg border bg-card p-6 shadow-lg sm:p-8"
      >
        <p className="mb-2 text-sm font-medium text-primary">Almost there</p>
        <h1 className="text-3xl font-bold text-foreground">Complete your academic profile</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This information powers alumni directory filters, mentorship matching, and job discovery.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <label className="space-y-2 sm:col-span-2">
            <span className="text-sm font-medium">School or college</span>
            <div className="flex items-center rounded-md border bg-background px-3">
              <Building2 className="mr-3 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                name="school"
                value={formData.school}
                onChange={handleChange}
                placeholder="Engineering College"
                required
                className="h-11 w-full bg-transparent outline-none"
              />
            </div>
          </label>

          <label className="space-y-2">
            <span className="text-sm font-medium">Degree</span>
            <div className="flex items-center rounded-md border bg-background px-3">
              <GraduationCap className="mr-3 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                name="degree"
                value={formData.degree}
                onChange={handleChange}
                placeholder="B.Tech"
                className="h-11 w-full bg-transparent outline-none"
              />
            </div>
          </label>

          <label className="space-y-2">
            <span className="text-sm font-medium">Field of study</span>
            <div className="flex items-center rounded-md border bg-background px-3">
              <BookOpen className="mr-3 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                name="fieldOfStudy"
                value={formData.fieldOfStudy}
                onChange={handleChange}
                placeholder="Computer Science"
                className="h-11 w-full bg-transparent outline-none"
              />
            </div>
          </label>

          <label className="space-y-2">
            <span className="text-sm font-medium">Start year</span>
            <div className="flex items-center rounded-md border bg-background px-3">
              <Calendar className="mr-3 h-4 w-4 text-muted-foreground" />
              <select
                name="startYear"
                value={formData.startYear}
                onChange={handleChange}
                required
                className="h-11 w-full bg-transparent outline-none"
              >
                <option value="">Select year</option>
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </label>

          <label className="space-y-2">
            <span className="text-sm font-medium">End year</span>
            <div className="flex items-center rounded-md border bg-background px-3">
              <Calendar className="mr-3 h-4 w-4 text-muted-foreground" />
              <select
                name="endYear"
                value={formData.endYear}
                onChange={handleChange}
                required
                className="h-11 w-full bg-transparent outline-none"
              >
                <option value="">Select year</option>
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </label>

          <label className="space-y-2 sm:col-span-2">
            <span className="text-sm font-medium">I am joining as</span>
            <div className="flex items-center rounded-md border bg-background px-3">
              <UserRound className="mr-3 h-4 w-4 text-muted-foreground" />
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                required
                className="h-11 w-full bg-transparent outline-none"
              >
                <option value="student">Current student</option>
                <option value="alumni">Alumni</option>
              </select>
            </div>
          </label>
        </div>

        {error && <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <Button type="button" variant="outline" onClick={prevStep}>
            Back
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Creating account..." : "Create account"}
          </Button>
        </div>
      </form>
    </div>
  );
}
