import { useState } from "react";
import axios from 'axios';
export default function dummy(){
    const [email,setEmail]=useState("");
    const handleChange = (e)=>{
        setEmail(e.target.value);
    }
    const handleSubmit = async (e)=>{
        try{
            const user = await axios.post("http://localhost:8080/api/dummy",{email},{ withCredentials: true });
            console.log(user.data);
        }catch(err){
            if (err.response?.status === 403) {
      // access token expired → try refresh
      try {
        await axios.post("http://localhost:8080/api/users/refresh",{},{ withCredentials: true });
        // retry the request
        const res = await axios.post("http://localhost:8080/api/dummy",{email},{ withCredentials: true });
        console.log("Protected data after refresh:", res.data);
      } catch (refreshErr) {
        console.error("Session expired. Please login again.");
      }
    }
        }
    }
    return(
        <>
            <h1>this is a dummy page</h1>
            <input
                type="text"
                value={email} 
                required
                onChange={handleChange}
            />
            <button onClick={handleSubmit}>Submit</button>
        </>
        
    );
};