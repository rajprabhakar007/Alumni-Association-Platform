import { GraduationCap, BookOpen, Calendar, Building2 } from "lucide-react";
export default function EducationInfoForm({ prevStep, handleChange, formData, handleSubmit }) {
  const years = Array.from({ length: 30 }, (_, i) => 2000 + i); // 2000–2029
  return (
    <>
      <div className="min-h-screen flex items-center flex-col justify-center bg-white p-6">
        <h2 className="text-2xl font-semibold text-center mb-1 text-gray-800">
          Your profile helps you discover new people and
        </h2>
        <h2 className="text-2xl font-semibold text-center mb-6 text-gray-800">
          opportunities
        </h2>
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md p-8 border rounded-xl shadow-md bg-white"
        >


          {/* School or College */}
          <label className="block text-sm font-medium mb-1 text-gray-700">
            School or College/University <span className="text-red-500">*</span>
          </label>
          <div className="flex items-center border rounded-lg px-3 py-2 mb-4">
            <Building2 className="text-gray-500 mr-3" size={20} />
            <input
              type="text"
              name="school"
              value={formData.school}
              onChange={handleChange}
              placeholder="Enter school or university"
              required
              className="w-full outline-none text-gray-700"
            />
          </div>

          {/* Degree */}
          <label className="block text-sm font-medium mb-1 text-gray-700">
            Degree
          </label>
          <div className="flex items-center border rounded-lg px-3 py-2 mb-4">
            <GraduationCap className="text-gray-500 mr-3" size={20} />
            <input
              type="text"
              name="degree"
              value={formData.degree}
              onChange={handleChange}
              placeholder="Enter your degree"
              className="w-full outline-none text-gray-700"
            />
          </div>

          {/* Field of Study */}
          <label className="block text-sm font-medium mb-1 text-gray-700">
            Field of study
          </label>
          <div className="flex items-center border rounded-lg px-3 py-2 mb-4">
            <BookOpen className="text-gray-500 mr-3" size={20} />
            <input
              type="text"
              name="fieldOfStudy"
              value={formData.fieldOfStudy}
              onChange={handleChange}
              placeholder="Enter field of study"
              className="w-full outline-none text-gray-700"
            />
          </div>

          {/* Start & End Year */}
          <div className="flex justify-between gap-4 mb-4">
            <div className="flex-1">
              <label className="block text-sm font-medium mb-1 text-gray-700">
                Start year <span className="text-red-500">*</span>
              </label>
              <select
                name="startYear"
                value={formData.startYear}
                onChange={handleChange}
                required
                className="w-full border rounded-lg px-3 py-2 text-gray-700 outline-none"
              >
                <option value="">-</option>
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1">
              <label className="block text-sm font-medium mb-1 text-gray-700">
                End year (or expected) <span className="text-red-500">*</span>
              </label>
              <select
                name="endYear"
                value={formData.endYear}
                onChange={handleChange}
                required
                className="w-full border rounded-lg px-3 py-2 text-gray-700 outline-none"
              >
                <option value="">-</option>
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Asking whether student or not */}
          <label className="block text-sm font-medium mb-1 text-gray-700">
            Are you Currently Studying ? <span className="text-red-500">*</span>
          </label>
          <div className="flex items-center border rounded-lg px-3 py-2 mb-4">
            <BookOpen className="text-gray-500 mr-3" size={20} />
            <select
              name="isStudent"
              value={formData.isStudent}
              onChange={handleChange}
              required
              className="w-full outline-none text-gray-700"
            >
              <option value="" disabled hidden>
                Select
              </option>
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full bg-blue-600 text-white py-2 rounded-lg font-semibold cursor-pointer"
          >
            Submit
          </button>
        </form>
      </div>
    </>
  );
}
