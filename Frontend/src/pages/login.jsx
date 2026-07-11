import { useEffect, useState } from "react";
import { GraduationCap, Lock, Mail } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import axiosInstance from "../api/axiosInstance";
import { fetchUser } from "../app/userSlice";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { ThemeToggle } from "../components/theme_toggle";

export default function Login() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user, loading, isInitialized } = useSelector((state) => state.user);
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isInitialized && !user) {
      dispatch(fetchUser());
    }
  }, [dispatch, isInitialized, user]);

  useEffect(() => {
    if (user) {
      navigate("/dashboard", { replace: true });
    }
  }, [navigate, user]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      await axiosInstance.post("/api/auth/login", formData);
      await dispatch(fetchUser());
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || (!isInitialized && !user)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="rounded-md border bg-card px-6 py-4 text-sm text-muted-foreground shadow-sm">
          Checking your session...
        </div>
      </div>
    );
  }

  if (user) return null;

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1fr_0.85fr]">
      <div className="fixed right-4 top-4 z-20">
        <ThemeToggle />
      </div>
      <section className="flex items-center justify-center p-6">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <GraduationCap className="h-6 w-6" />
            </div>
            <CardTitle className="text-2xl">Welcome back</CardTitle>
            <CardDescription>Login to access your alumni community.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <label className="space-y-2">
                <span className="text-sm font-medium">Email address</span>
                <div className="flex items-center rounded-md border bg-background px-3">
                  <Mail className="mr-3 h-4 w-4 text-muted-foreground" />
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="h-11 w-full bg-transparent outline-none"
                  />
                </div>
              </label>

              <label className="space-y-2">
                <span className="text-sm font-medium">Password</span>
                <div className="flex items-center rounded-md border bg-background px-3">
                  <Lock className="mr-3 h-4 w-4 text-muted-foreground" />
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    className="h-11 w-full bg-transparent outline-none"
                  />
                </div>
              </label>

              {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? "Logging in..." : "Login"}
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-muted-foreground">
              New to EchoAlma?{" "}
              <Link to="/register" className="font-medium text-primary hover:underline">
                Register
              </Link>
            </p>
          </CardContent>
        </Card>
      </section>

      <section className="hidden bg-primary p-10 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <div>
          <p className="text-sm font-medium text-primary-foreground/80">Alumni Association Platform</p>
          <h1 className="mt-3 text-4xl font-bold">
            Connect with mentors, careers, events, and the people who shaped your college.
          </h1>
        </div>
        <div className="grid gap-3 text-sm text-primary-foreground/85">
          <p>Directory search by batch, branch, industry, and location.</p>
          <p>Job postings, event registration, donations, stories, and mentorship.</p>
          <p>Student-alumni interaction for mentorship, internships, and career advice.</p>
        </div>
      </section>
    </div>
  );
}
