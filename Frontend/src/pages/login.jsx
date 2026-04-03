import {useState} from "react";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "../components/ui/card";
import axios from 'axios';
export default function login(){
    const [formData,setFormData]=useState({
        email:"",
        password:"",
    })

    const handleChange = (e)=>{
        // console.log(e);
        setFormData({...formData,[e.target.name]:e.target.value});
    };

    const handleSubmit = async (e)=>{
        e.preventDefault();
        // console.log(formData);
        const res = await axios.post("http://localhost:8080/api/users/login",formData,{ withCredentials: true });
        alert("User Logged In successfully!");
        console.log(res.data);
    }

    return (
    <div className="min-h-screen flex items-center justify-center ">
    <Card className="max-w-md mx-auto bg-white shadow-lg rounded-2xl">
      <CardHeader>
        <CardTitle className="text-2xl font-bold text-center">Login</CardTitle>
        <CardDescription className="text-center">
          Login to your account
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4 ">
          
          {/* Email */}
          <input
            type="email"
            name="email"
            placeholder="Enter Email Address"
            value={formData.email}
            onChange={handleChange}
            required
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          />

          {/* Password */}
          <input
            type="password"
            name="password"
            placeholder="Enter Your Password"
            value={formData.password}
            onChange={handleChange}
            required
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          />

          
        </CardContent>

        <CardFooter className="flex justify-center">
          <Button type="submit" className="w-full bg-blue-700" >
            Login
          </Button>
        </CardFooter>
      </form>
    </Card>
    </div>
  );
};