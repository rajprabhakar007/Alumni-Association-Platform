import { useState } from "react";
import { User, Mail, Lock, Key, Eye, EyeOff } from "lucide-react";
export default function PersonalInfoForm({ nextStep, handleChange, formData }) {
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const handleFormChange = (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match!");
      return;
    }
    nextStep();
  }
  const handleRemoveError = (e)=>{
    e.preventDefault();
    handleChange(e);
    setError("");
  }
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-6">
      <form onSubmit={handleFormChange}
        className="bg-white rounded-2xl shadow-lg flex flex-col md:flex-row overflow-hidden w-full max-w-4xl"
      >
        {/* Left Section - Form */}
        <div className="w-full md:w-1/2 p-8 flex flex-col justify-center">
          <h2 className="text-3xl font-bold text-center mb-6 text-gray-800">
            Sign Up
          </h2>

          {/* First Name */}
          <div className="flex items-center border rounded-lg px-3 py-2 mb-4">
            <User className="text-gray-500 mr-3" size={20} />
            <input
              type="text"
              name="firstName"
              placeholder="First Name"
              value={formData.username}
              onChange={handleChange}
              required
              className="w-full outline-none text-gray-700"
            />
          </div>

          {/* Last Name */}
          <div className="flex items-center border rounded-lg px-3 py-2 mb-4">
            <User className="text-gray-500 mr-3" size={20} />
            <input
              type="text"
              name="lastName"
              placeholder="Last Name"
              value={formData.username}
              onChange={handleChange}
              required
              className="w-full outline-none text-gray-700"
            />
          </div>

          {/* Email */}
          <div className="flex items-center border rounded-lg px-3 py-2 mb-4">
            <Mail className="text-gray-500 mr-3" size={20} />
            <input
              type="email"
              name="email"
              placeholder="Your Email"
              value={formData.email}
              onChange={handleChange}
              required
              className="w-full outline-none text-gray-700"
            />
          </div>

          {/* Password */}
          <div className="flex items-center border rounded-lg px-3 py-2 mb-4">
            <Lock className="text-gray-500 mr-3" size={20} />
            <input
              type="password"
              name="password"
              placeholder="Password"
              value={formData.password}
              onChange={handleChange}
              required
              className="w-full outline-none text-gray-700"
            />
          </div>

          {
            error && (
              <p className="text-red-500 text-sm mb-2 font-medium ">
                {error}
              </p>
            )
          }

          {/* Confirm Password */}
          <div className="flex items-center border rounded-lg px-3 py-2 mb-4">
            <Key className="text-gray-500 mr-3" size={20} />
            <input
              type={showPassword ? "text" : "password"}
              name="confirmPassword"
              placeholder="Confirm password"
              value={formData.confirmPassword}
              onChange={handleRemoveError}
              required
              className="w-full outline-none text-gray-700"
            />
            <div
              onClick={() => setShowPassword(!showPassword)}
              className=" cursor-pointer text-gray-500 hover:text-gray-700"
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </div>
          </div>

          {/* Button */}
          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg font-semibold transition duration-200"
          >
            Continue
          </button>
        </div>

        {/* Right Section - Image */}
        <div className="hidden md:flex md:w-1/2 items-center justify-center bg-gray-50">
          <img
            src="https://mdbcdn.b-cdn.net/img/Photos/new-templates/bootstrap-registration/draw1.webp"
            alt="Registration Illustration"
            className="w-3/4"
          />
        </div>
      </form>
    </div>
  );
}
