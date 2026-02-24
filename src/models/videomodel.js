import mongoose from "mongoose";

videoSchema= new mongoose.Schema({
   videofile:{
    type: String,                     //cloudinary url
    required: true
   },
   thumbnail:{
    type: String,
    required: true
   },
   title:{
    type:String,
    required:true
   },
   description:{
    type:String,
    required:true
   },
   duration:{                         //cloudinary send duration when video is uploaded 
         type: Number,
         required:true
   },
   views:{
    type: Number,
    default:0
   },
   ispublished:{
    type: Boolean,
    required:true,
    default:true
   },
   owner:{
    type: mongoose.Schema.Types.ObjectId,
    ref:"User"
   }
   
},{timestamps: true})
export const Video = mongoose.model("Video",videoSchema)