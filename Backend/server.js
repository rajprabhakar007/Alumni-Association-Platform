import express from 'express';
import cors from 'cors';
import userRoutes from './routes/userRoutes.js'
import dummyRoutes from './routes/dummyRoute.js'
const app = express();

import mongoose from 'mongoose';
import cookieParser from 'cookie-parser';
const url = 'mongodb://127.0.0.1:27017/almaconnect';
const connectDb = async ()=>{
    await mongoose.connect(url);
}
connectDb()
.then(()=>{
    console.log("db connected");
}).catch((err)=>{
    console.log(err.message);
})

app.use(cors({
    origin: "http://localhost:5173",
    credentials: true // this allows cookies
}));
app.use(express.json());
app.use(cookieParser());

// defining routes
app.use("/api/users",userRoutes);
app.use("/api/dummy",dummyRoutes)

app.listen(8080,()=>{
    console.log("app is running");
})