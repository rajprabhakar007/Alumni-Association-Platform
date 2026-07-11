import { useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../api/axiosInstance";
import { fetchUser } from "../app/userSlice";
import EducationInfoForm from "../components/registration/educationInfoForm";
import PersonalInfoForm from "../components/registration/personalInfoForm";

export default function Register() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    school: "",
    degree: "",
    fieldOfStudy: "",
    startYear: "",
    endYear: "",
    role: "student",
  });

  const nextStep = () => setStep((prev) => prev + 1);
  const prevStep = () => setStep((prev) => prev - 1);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      setStep(1);
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const name = `${formData.firstName} ${formData.lastName}`.trim();

      await axiosInstance.post("/api/auth/register", {
        name,
        email: formData.email,
        password: formData.password,
        role: formData.role,
      });

      await axiosInstance.put("/api/profiles", {
        education: [
          {
            institution: formData.school,
            degree: formData.degree || "Bachelor of Technology",
            fieldOfStudy: formData.fieldOfStudy || "Engineering",
            startYear: Number(formData.startYear),
            endYear: Number(formData.endYear),
          },
        ],
      });

      await dispatch(fetchUser());
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (step === 1) {
    return (
      <PersonalInfoForm
        error={error}
        formData={formData}
        handleChange={handleChange}
        nextStep={nextStep}
      />
    );
  }

  return (
    <EducationInfoForm
      error={error}
      formData={formData}
      handleChange={handleChange}
      handleSubmit={handleSubmit}
      prevStep={prevStep}
      submitting={submitting}
    />
  );
}
