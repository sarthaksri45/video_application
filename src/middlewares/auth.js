import { User } from "../models/usermodel.js";
import asynchandler from "../utils/asynchandler.js";
import jwt from "jsonwebtoken"

export const verifyjwt= asynchandler(async(req, _,next)=>{
    //pulling out token from req 
    try {
        const token= req.cookies?.accessToken || req.header("Authorization")?.replace("Bearer ","")
        if(!token){
            const error= new Error("Not logged In")
            error.statusCode=401
            error.success= false
            throw error
        }
        //decoded values will have all the data 
        const Decoded_values= jwt.verify(token,process.env.ACCESS_TOKEN_SECRET)
        
        // if no decoded values it means access token is not valid now 
        if(!Decoded_values){
            const error= new Error("Access Token is not valid or expired")
            error.statusCode=402
            error.success= false
            throw error
        }
    
        const user= await User.findById(Decoded_values._id).select("-password -refreshtoken")
    
        if(!user){
            const error= new Error("User not found")
            error.statusCode=402
            error.success= false
            throw error
        }
    
        req.user=user;
        next()
    } catch (error) {
        console.log(error);
        
    }
})