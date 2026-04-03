import User from '../models/user.js';
import jwt from 'jsonwebtoken';
const secretKey = "raj1234";

const createUser = async(req,res)=>{
    try{
    const user = new User(req.body);
    let existing_user = await User.findOne({email:user.email});
    if(existing_user){
        return res.status(400).json({message:"Email already exists"});
    }
    console.log(user);
    await user.save();
    const accessToken = jwt.sign({id: user._id},secretKey,{expiresIn:'5m'});
    const refreshToken = jwt.sign({id:user._id},secretKey,{expiresIn:'7d'});
    res.cookie("accessToken",accessToken,{
      httpOnly: true,
      secure: false, // true in production (HTTPS)
      sameSite: "strict",
      maxAge: 24 * 60 * 60 * 1000 // expires after 1 day
    })
    res.cookie("refreshToken",refreshToken,{
      httpOnly: true,
      secure: false, // true in production (HTTPS)
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000 // expires after 1 day
    })
    res.status(201).json({ message: "User created successfully", user: user._id });
    }catch(err){
        res.status(400).json({error:"user already exists"});
    }
}

// login
const loginUser = async(req,res)=>{
    try{
    const{email,password}=req.body;
    const user = await User.findOne({email});
    if(user.password !== password){
        return res.status(401).json({message:"Invalid credentials"});
    }
    const accessToken = jwt.sign({id:user._id},secretKey,{expiresIn:'5m'});
    const refreshToken = jwt.sign({id:user._id},secretKey,{expiresIn:'7d'});
    res.cookie("accessToken",accessToken,{
      httpOnly: true,
      secure: false, // true in production (HTTPS)
      sameSite: "strict",
      maxAge: 24 * 60 * 60 * 1000 // expires after 1 day
    })
    res.cookie("refreshToken",refreshToken,{
      httpOnly: true,
      secure: false, // true in production (HTTPS)
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000 // expires after 1 day
    })
    res.status(201).json({message:"User login successfull"});
    }catch(err){
        res.status(401).json({message:"login unsuccessfull"});
    }
    
}
//refresh token
const refreshToken = (req,res)=>{
  const token = req.cookies.refreshToken;
  if (!token) {
    return res.status(401).json({ message: "No refresh token" });
  }

  try {
    const decoded = jwt.verify(token, secretKey);
    const accessToken = jwt.sign({ id: decoded.id }, secretKey, { expiresIn: '5m' });

    res.cookie("accessToken", accessToken, {
      httpOnly: true,
      secure: false,
      sameSite: "strict",
      maxAge: 24 * 60 * 60 * 1000
    });

    res.status(200).json({ message: "Access token refreshed" });
  } catch (err) {
    res.status(403).json({ message: "Refresh token expired" });
  }  
}

const fetchUserDetails = async (req,res)=>{
  const user = await User.findById(req.user.id).select("-password");
  console.log(user);
  res.json(user);
}

export default {createUser,refreshToken,loginUser,fetchUserDetails};
