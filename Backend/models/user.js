import mongoose from 'mongoose';

const Schema = mongoose.Schema;
const userSchema = new Schema({
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
      
    },
    email : {
        type: String,
        required: true
    },
    password : {
        type: String,
        required: true
    },
    role: {
        type: String,
        // required: true
    },
    bio: String,
    education: [
    {
        institution: {type: String, required: true},
        degree: { type: String, required: true },
        field: { type: String, required: true },
        startYear: { type: Number, required: true },
        endYear: { type: Number, required: true },
    }
    ],
    isStudent :{
        type: Boolean,
        required: true,
    },
    avatar:String,
});

export default mongoose.model("User",userSchema);