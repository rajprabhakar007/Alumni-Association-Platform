import Profile from "../models/profile.js";
import User from "../models/user.js";

const normalizeText = (value) => String(value || "").trim().toLowerCase();

const getLatestEducation = (profile) => profile?.education?.[0] || {};
const getLatestExperience = (profile) => profile?.experience?.[0] || {};

const toDirectoryUser = (user, profile) => {
  const education = getLatestEducation(profile);
  const experience = getLatestExperience(profile);

  return {
    id: user._id,
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    profilePicture: user.profilePicture,
    createdAt: user.createdAt,
    profile: profile || null,
    bio: profile?.bio || "",
    location: profile?.location || "",
    skills: profile?.skills || [],
    branch: education.fieldOfStudy || "",
    batch: education.endYear || education.startYear || "",
    company: experience.company || "",
    title: experience.title || "",
    industry: experience.company || "",
  };
};

export const getUsers = async (req, res) => {
  try {
    const { search, branch, location, batch } = req.query;

    const users = await User.find({})
      .select("-password")
      .sort({ createdAt: -1 });

    const profiles = await Profile.find({
      user: { $in: users.map((user) => user._id) },
    });

    const profileByUserId = new Map(
      profiles.map((profile) => [profile.user.toString(), profile])
    );

    let result = users.map((user) =>
      toDirectoryUser(user, profileByUserId.get(user._id.toString()))
    );

    if (search) {
      const query = normalizeText(search);
      result = result.filter((user) =>
        [
          user.name,
          user.email,
          user.role,
          user.bio,
          user.location,
          user.branch,
          user.batch,
          user.company,
          user.title,
          ...(user.skills || []),
        ]
          .filter(Boolean)
          .some((value) => normalizeText(value).includes(query))
      );
    }

    if (branch) {
      result = result.filter(
        (user) => normalizeText(user.branch) === normalizeText(branch)
      );
    }

    if (location) {
      result = result.filter(
        (user) => normalizeText(user.location) === normalizeText(location)
      );
    }

    if (batch) {
      result = result.filter((user) => String(user.batch || "") === String(batch));
    }

    res.status(200).json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export default {
  getUsers,
};
