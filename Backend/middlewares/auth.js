import jwt from 'jsonwebtoken'
const secretKey = "raj1234";
const authenticateJWT = (req,res,next)=>{
    const token = req.cookies.accessToken;
    console.log(token);
    if(!token){
        console.log("access token not present");
        return res.status(401).json({message:"Unauthorized Access"});
    }
    try{
        const decoded = jwt.verify(token, secretKey);
        console.log("Decoded:", decoded);
        req.user = decoded;
        next();
    }catch(err){
        console.log("JWT ERROR:", err.message);
        if (err.name === "TokenExpiredError") {
            return res.status(401).json({ message: "Token expired" });
        }

        return res.status(403).json({ message: "Invalid token" });
    }
}

export default authenticateJWT;