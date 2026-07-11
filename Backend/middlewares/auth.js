import jwt from 'jsonwebtoken'
import { jwtSecret } from "../config/jwt.js";
const authenticateJWT = (req,res,next)=>{
    const token = req.cookies.accessToken;
    if(!token){
        return res.status(401).json({message:"Unauthorized Access"});
    }
    try{
        const decoded = jwt.verify(token, jwtSecret);
        req.user = decoded;
        next();
    }catch(err){
        if (err.name === "TokenExpiredError") {
            return res.status(401).json({ message: "Token expired" });
        }

        return res.status(403).json({ message: "Invalid token" });
    }
}

export default authenticateJWT;
