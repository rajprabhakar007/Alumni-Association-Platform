import Profile from "../models/profile.js";
import Connection from "../models/connection.js";
import User from "../models/user.js";

const getConnectionCount = (userId) =>
  Connection.countDocuments({
    status: "accepted",
    $or: [{ requester: userId }, { recipient: userId }],
  });

export const createOrUpdateProfile = async (req, res) => {
  try {
    const { name, ...profileFields } = req.body;

    let updatedUser = null;

    if (typeof name === "string" && name.trim()) {
      updatedUser = await User.findByIdAndUpdate(
        req.user.id,
        { name: name.trim() },
        { new: true, runValidators: true },
      ).select("-password");
    }

    const profile = await Profile.findOneAndUpdate(
      { user: req.user.id },
      {
        $set: profileFields,
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    ).populate("user", "name email profilePicture");

    res.status(200).json({
      success: true,
      message: "Profile saved successfully.",
      profile,
      user: updatedUser,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getMyProfile = async (req, res) => {
  try {
    const [profile, connectionCount] = await Promise.all([
      Profile.findOne({
        user: req.user.id,
      }).populate("user", "name email profilePicture"),
      getConnectionCount(req.user.id),
    ]);

    if (!profile) {
      return res.status(200).json({
        success: true,
        profileExists: false,
        profile: null,
        connectionCount,
      });
    }

    res.status(200).json({
      success: true,
      profileExists: true,
      profile,
      connectionCount,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getProfileByUserId = async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).select(
      "name email role profilePicture"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const [profile, connectionCount] = await Promise.all([
      Profile.findOne({
        user: req.params.userId,
      }).populate("user", "name email profilePicture"),
      getConnectionCount(req.params.userId),
    ]);

    if (!profile) {
      return res.status(200).json({
        success: true,
        profileExists: false,
        user,
        profile: null,
        connectionCount,
      });
    }

    res.status(200).json({
      success: true,
      profileExists: true,
      profile,
      connectionCount,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const addEducation = async (req, res) => {
  try {

    const profile = await Profile.findOne({
      user: req.user.id,
    });

    if (!profile) {
      return res.status(404).json({
        message: "Profile not found.",
      });
    }

    profile.education.push(req.body);

    await profile.save();

    res.status(201).json({
      success: true,
      message: "Education added successfully.",
      education: profile.education,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};

export const updateEducation = async (req, res) => {
  try {

    const profile = await Profile.findOne({
      user: req.user.id,
    });

    if (!profile) {
      return res.status(404).json({
        message: "Profile not found.",
      });
    }

    const education = profile.education.id(
      req.params.educationId
    );

    if (!education) {
      return res.status(404).json({
        message: "Education not found.",
      });
    }

    Object.assign(education, req.body);

    await profile.save();

    res.status(200).json({
      success: true,
      message: "Education updated successfully.",
      education,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};

export const deleteEducation = async (req, res) => {
  try {

    const profile = await Profile.findOne({
      user: req.user.id,
    });

    if (!profile) {
      return res.status(404).json({
        message: "Profile not found.",
      });
    }

    const education = profile.education.id(
      req.params.educationId
    );

    if (!education) {
      return res.status(404).json({
        message: "Education not found.",
      });
    }

    education.deleteOne();

    await profile.save();

    res.status(200).json({
      success: true,
      message: "Education deleted successfully.",
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};


export const addExperience = async (req, res) => {
  try {

    const profile = await Profile.findOne({
      user: req.user.id,
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Profile not found.",
      });
    }

    profile.experience.push(req.body);

    await profile.save();

    res.status(201).json({
      success: true,
      message: "Experience added successfully.",
      experience: profile.experience,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};

export const updateExperience = async (req, res) => {
  try {

    const profile = await Profile.findOne({
      user: req.user.id,
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Profile not found.",
      });
    }

    const experience = profile.experience.id(
      req.params.experienceId
    );

    if (!experience) {
      return res.status(404).json({
        success: false,
        message: "Experience not found.",
      });
    }

    Object.assign(experience, req.body);

    await profile.save();

    res.status(200).json({
      success: true,
      message: "Experience updated successfully.",
      experience,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};


export const deleteExperience = async (req, res) => {
  try {

    const profile = await Profile.findOne({
      user: req.user.id,
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Profile not found.",
      });
    }

    const experience = profile.experience.id(
      req.params.experienceId
    );

    if (!experience) {
      return res.status(404).json({
        success: false,
        message: "Experience not found.",
      });
    }

    experience.deleteOne();

    await profile.save();

    res.status(200).json({
      success: true,
      message: "Experience deleted successfully.",
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};

export const addProject = async (req, res) => {
    try {

        const profile = await Profile.findOne({
            user: req.user.id,
        });

        if (!profile) {
            return res.status(404).json({
                message: "Profile not found.",
            });
        }

        profile.projects.push(req.body);

        await profile.save();

        res.status(201).json({
            success: true,
            message: "Project added successfully.",
            projects: profile.projects,
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: error.message,
        });

    }
};

export const updateProject = async (req, res) => {
    try {

        const profile = await Profile.findOne({
            user: req.user.id,
        });

        if (!profile) {
            return res.status(404).json({
                message: "Profile not found.",
            });
        }

        const project = profile.projects.id(
            req.params.projectId
        );

        if (!project) {
            return res.status(404).json({
                message: "Project not found.",
            });
        }

        Object.assign(project, req.body);

        await profile.save();

        res.json({
            success: true,
            message: "Project updated successfully.",
            project,
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: error.message,
        });

    }
};

export const deleteProject = async (req, res) => {
    try {

        const profile = await Profile.findOne({
            user: req.user.id,
        });

        if (!profile) {
            return res.status(404).json({
                message: "Profile not found.",
            });
        }

        const project = profile.projects.id(
            req.params.projectId
        );

        if (!project) {
            return res.status(404).json({
                message: "Project not found.",
            });
        }

        project.deleteOne();

        await profile.save();

        res.json({
            success: true,
            message: "Project deleted successfully.",
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: error.message,
        });

    }
};

export const uploadProfilePicture = async (req, res) => {
  try {

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    user.profilePicture = req.file.path;

    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile picture uploaded successfully.",
      profilePicture: user.profilePicture,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};

export const deleteProfilePicture = async (req, res) => {
  try {

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    user.profilePicture = "";

    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile picture removed successfully.",
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};

export const uploadCoverPhoto = async (req, res) => {

    try {

        const profile = await Profile.findOne({
            user: req.user.id,
        });

        profile.media.coverPhoto = req.file.path;

        await profile.save();

        res.json({
            success: true,
            message: "Cover photo uploaded.",
            coverPhoto: profile.media.coverPhoto,
        });

    } catch (error) {

        res.status(500).json({
            message: error.message,
        });

    }

};

export const deleteCoverPhoto = async (req, res) => {

    try {

        const profile = await Profile.findOne({
            user: req.user.id,
        });

        profile.media.coverPhoto = "";

        await profile.save();

        res.json({
            success: true,
            message: "Cover photo removed.",
        });

    } catch (error) {

        res.status(500).json({
            message: error.message,
        });

    }

};

export const uploadResume = async (req, res) => {

    try {

        const profile = await Profile.findOne({
            user: req.user.id,
        });

        profile.media.resume = req.file.path;

        await profile.save();

        res.json({
            success: true,
            message: "Resume uploaded.",
            resume: profile.media.resume,
        });

    } catch (error) {

        res.status(500).json({
            message: error.message,
        });

    }

};

export const deleteResume = async (req, res) => {

    try {

        const profile = await Profile.findOne({
            user: req.user.id,
        });

        profile.media.resume = "";

        await profile.save();

        res.json({
            success: true,
            message: "Resume deleted.",
        });

    } catch (error) {

        res.status(500).json({
            message: error.message,
        });

    }

};
