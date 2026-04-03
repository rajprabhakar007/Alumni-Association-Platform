import User from '../models/user.js';


const dummy = async(req,res)=>{
    try{const {email} = req.body;
    const user = await User.findOne({email});
    res.json(user);
    }catch(err){
        res.status(400).json({message:"User not found"});
    }
}
export default dummy;