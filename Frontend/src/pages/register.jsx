import { useState } from "react";
import axios from 'axios';
import PersonalInfoForm from "../components/registration/personalInfoForm";
import EducationInfoForm from "../components/registration/educationInfoForm";

export default function Register() {
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        confirmPassword: "",
        newsletter: false,
        school: "",
        degree: "",
        fieldOfStudy: "",
        startYear: "",
        endYear: "",
        isStudent: "",
    });

    // handle form switching
    const nextStep = () => {
        setStep((prev) => prev + 1);
    }
    const prevStep = () => setStep((prev) => prev - 1);

    // handle input changes
    const handleChange = (e) => {
        //setFormData({ ...formData, [e.target.name]: e.target.value });
        const { name, value } = e.target;
        setFormData({
            ...formData,
            [name]: name === "isStudent" ? value === "Yes" : value
        });
        return;
    };
    // handle submit
    const handleSubmit = async (e) => {
        e.preventDefault();

        // if (formData.password !== formData.confirmPassword) {
        //     setError("Passwords do not match!");
        //     return;
        // }

        if (!formData.school || !formData.startYear || !formData.endYear) {
            setError("Please fill all required fields.");
            return;
        }

        try {
            const res = await axios.post(
                "http://localhost:8080/api/users/register",
                formData,
                { withCredentials: true }
            );
            alert("Registered successfully!");
            console.log(res.data);
        } catch (err) {
            console.error(err);
            alert("Registration failed!");
        }
    };

    switch (step) {
        case 1:
            return <PersonalInfoForm nextStep={nextStep} handleChange={handleChange} formData={formData} />;
        case 2:
            return <EducationInfoForm prevStep={prevStep} handleChange={handleChange} formData={formData} handleSubmit={handleSubmit} />;
        default:
            return null;
    }
}