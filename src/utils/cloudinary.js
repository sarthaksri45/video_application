import {v2 as cloudinary} from "cloudinary"
import fs from "fs"
cloudinary.config({
    cloud_name : process.env.CLOUD_NAME,
    api_key : process.env.API_KEY,
    api_secret: process.env.API_SECRET
});

 const upload_to_cloudinary= async(path)=>{
  try {
    if(!path) return null;
    const response= await cloudinary.uploader.upload(path)
    console.log("File uploaded to cloudinary");
    fs.unlinkSync(path)
    return response
    
  } catch (error) {
    console.log("error",error);
    
    fs.unlinkSync(path)
    return null
  }
 }
 export default upload_to_cloudinary