import mongoose from "mongoose";

const educationSchema = new mongoose.Schema(
    {
        institution: {
            type: String,
            required: true,
            trim: true,
        },
        degree: {
            type: String,
            required: true,
            trim: true,
        },
        fieldOfStudy: {
            type: String,
            required: true,
            trim: true,
        },
        startYear: {
            type: Number,
            required: true,
        },
        endYear: {
            type: Number,
        },
    },
);

const experienceSchema = new mongoose.Schema(
    {
        company: {
            type: String,
            required: true,
            trim: true,
        },
        title: {
            type: String,
            required: true,
            trim: true,
        },
        startDate: {
            type: Date,
            required: true,
        },
        endDate: {
            type: Date,
        },
        description: {
            type: String,
            trim: true,
        },
        location: {
            type: String,
            trim: true,
        },
    },
);

const projectSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },
        description: {
            type: String,
            trim: true,
        },
        technologies: [
            {
                type: String,
                trim: true,
            },
        ],
        projectUrl: {
            type: String,
            trim: true,
        },
        githubUrl: {
            type: String,
            trim: true,
        },
        startDate: {
            type: Date,
        },
        endDate: {
            type: Date,
        },
    },
);

const profileSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
        },

        bio: {
            type: String,
            trim: true,
            maxlength: 500,
        },

        location: {
            type: String,
            trim: true,
        },

        skills: [
            {
                type: String,
                trim: true,
            },
        ],

        education: [educationSchema],

        experience: [experienceSchema],

        projects: [projectSchema],

        socialLinks: {
            linkedin: {
                type: String,
                trim: true,
            },
            github: {
                type: String,
                trim: true,
            },
            portfolio: {
                type: String,
                trim: true,
            },
        },
        media: {
            coverPhoto: {
                type: String,
                default: "",
            },
            resume: {
                type: String,
                default: "",
            },
        },
    },
    {
        timestamps: true,
    }
);

const Profile = mongoose.model("Profile", profileSchema);

export default Profile;