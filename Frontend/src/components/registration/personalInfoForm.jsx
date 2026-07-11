import { useState } from "react";
import { Eye, EyeOff, Key, Lock, Mail, User } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../ui/button";
import { ThemeToggle } from "../theme_toggle";

export default function PersonalInfoForm({ error, nextStep, handleChange, formData }) {
  const [localError, setLocalError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleFormSubmit = (event) => {
    event.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      setLocalError("Passwords do not match.");
      return;
    }

    setLocalError("");
    nextStep();
  };

  const handleInputChange = (event) => {
    handleChange(event);
    setLocalError("");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="fixed right-4 top-4 z-20">
        <ThemeToggle />
      </div>
      <form
        onSubmit={handleFormSubmit}
        className="grid w-full max-w-5xl overflow-hidden rounded-lg border bg-card shadow-lg md:grid-cols-[1fr_0.9fr]"
      >
        <div className="p-6 sm:p-8">
          <p className="mb-2 text-sm font-medium text-primary">Join EchoAlma</p>
          <h1 className="text-3xl font-bold text-foreground">Create your account</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Alumni and students use one shared community login.
          </p>

          <div className="mt-8 grid gap-4">
            <label className="space-y-2">
              <span className="text-sm font-medium">First name</span>
              <div className="flex items-center rounded-md border bg-background px-3">
                <User className="mr-3 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  required
                  className="h-11 w-full bg-transparent outline-none"
                />
              </div>
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium">Last name</span>
              <div className="flex items-center rounded-md border bg-background px-3">
                <User className="mr-3 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  required
                  className="h-11 w-full bg-transparent outline-none"
                />
              </div>
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium">Email address</span>
              <div className="flex items-center rounded-md border bg-background px-3">
                <Mail className="mr-3 h-4 w-4 text-muted-foreground" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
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
                  onChange={handleInputChange}
                  required
                  minLength={6}
                  className="h-11 w-full bg-transparent outline-none"
                />
              </div>
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium">Confirm password</span>
              <div className="flex items-center rounded-md border bg-background px-3">
                <Key className="mr-3 h-4 w-4 text-muted-foreground" />
                <input
                  type={showPassword ? "text" : "password"}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  required
                  minLength={6}
                  className="h-11 w-full bg-transparent outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className="text-muted-foreground hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>
          </div>

          {(localError || error) && (
            <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {localError || error}
            </p>
          )}

          <Button type="submit" className="mt-6 w-full">
            Continue
          </Button>

          <p className="mt-4 text-center text-sm text-muted-foreground">
            Already registered?{" "}
            <Link to="/login" className="font-medium text-primary hover:underline">
              Login
            </Link>
          </p>
        </div>

        <div className="hidden bg-primary p-8 text-primary-foreground md:flex md:flex-col md:justify-between">
          <div>
            <h2 className="text-2xl font-bold">Build the college network you wish existed.</h2>
            <p className="mt-3 text-sm text-primary-foreground/80">
              Discover alumni, mentorship, jobs, reunions, donations, and success stories from one place.
            </p>
          </div>
          <div className="rounded-md bg-primary-foreground/10 p-4 text-sm">
            Tip: students can request guidance, and alumni can post jobs or mentor juniors.
          </div>
        </div>
      </form>
    </div>
  );
}
