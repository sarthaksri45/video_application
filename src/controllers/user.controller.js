import asynchandler from "../utils/asynchandler.js"
import {User} from "../models/usermodel.js"
import upload_to_cloudinary from "../utils/cloudinary.js"
import jwt from "jsonwebtoken"

 const registeruser= asynchandler(async(req,res)=>{
    //access data
    const{fullname,email,username,password}=req.body
    if(!fullname || fullname.trim()===""){
        const error = new Error("Fullname is required");
        error.statusCode=400
        error.success=false
        throw error
    }
    if(!email || email.trim()===""){
        const error = new Error("Email is required");
        error.statusCode=400
        error.success=false
        throw error
    }
    if(!username || username.trim()===""){
        const error = new Error("username is required");
        error.statusCode=400
        error.success=false
        throw error
    }
    if(!password || password.trim()===""){
        const error = new Error("password is required");
        error.statusCode=400
        error.success=false
        throw error
    }
    
    const userexist= await User.findOne(
        {
            $or :[{email}, {username}]
        }
    )
    if(userexist){
        const error = new Error("User with this email or username already exists");
        error.statusCode=400
        error.success=false
        throw error
        
    }
    //checking multer file upload to server  

    const avatarlocalpath= req.files?.avatar[0]?.path
    const coverimagelocalpath= req.files?.coverimage[0]?.path

    if(!avatarlocalpath){
      const error = new Error("Avatar is required");
        error.statusCode=400
        error.success=false
        throw error
    }
    
    //checking file upload from multer to cloudinary
    const avatarcloudinary= await upload_to_cloudinary(avatarlocalpath)
    const coverimagecloudinary= await upload_to_cloudinary(coverimagelocalpath)

    if(!avatarcloudinary){
        const error = new Error("Error occured while uploading avatar file to cloudinary");
        error.statusCode=500
        error.success=false
        throw error
    }
    if(!coverimagecloudinary){
        const error = new Error("Error occured while uploading coverimage file to cloudinary");
        error.statusCode=500
        error.success=false
        throw error
    }

    const newuser= await User.create({
        fullname,
        avatar: avatarcloudinary.url,
        coverimage: coverimagecloudinary?.url || "",
        email,
        username:username.toLowerCase(), 
        password
    })
    
    const createduser=  await User.findById(newuser._id).select(
       " -password -refreshtoken"
    ) 

    if(!createduser){
        const error = new Error("something went wrong while registering user");
        error.statusCode=500
        error.success=false
        throw error
    }
    //if everything is okay
    res.status(201).json({
        success: true,
        message : "user registered",
        data : createduser
      });
 })  

 const userlogin= asynchandler(async(req,res)=>{
        
     // extracting values form request body 
       const{username,password,email}= req.body

    // check for empty fields 
        if(!username && !email){
            const error= new Error("username or email required")
            error.statusCode=401
            error.success=false
            throw error
        }
        const userExist = await User.findOne({
            $or :[{username},{email}]
        })
        
    //checking whether user exist or not 
        if(!userExist){
            const error= new Error("No user found with this email or username")
            error.statusCode=403
            error.success= false
            throw error
        }
    
    //checking if password field is empty 
    if(!password){
        const error= new Error("password is required")
        error.statusCode= 405
        error.success=false
        throw error
    }

    // password check with database password
    
    const passwordcorrect=await userExist.passwordcheck(password)
    
    if(!passwordcorrect){
        const error= new Error("Incorrect Password")
        error.statusCode=410
        error.success=false
        throw error
    }

    // if password correct generate tokens 
    const access_token= await userExist.genaccesstoken()
    const refresh_token= await userExist.genrefreshtoken()

    //save refresh token in database 
    userExist.refreshtoken= refresh_token
    await userExist.save({validateBeforeSave: false})

    const loggedinuser= await User.findById(userExist._id).select("-password -refreshtoken")

    // sending cookies 
     const options={
        httpOnly: true,
        secure : true
     }

     return res.status(200).cookie("accessToken",access_token,options)
            .cookie("refreshToken",refresh_token,options)
            .json({
                success: true,
                message: "login success",
                data : loggedinuser
            })


 })
 const userlogout= asynchandler(async(req,res)=>{
     await User.findByIdAndUpdate(req.user._id,{
    $set :{
        refreshtoken : undefined
    }})
     const options={
        httpOnly: true,
        secure : true
     }
    return res.status(200).clearCookie("accessToken",options).clearCookie("refreshToken",options)
    .json({
        success: true,
        message: "Logout successful"
    })
 })
 const accessTokenrefresh= asynchandler(async(req,res)=>{
    try {
        const token= req.cookies?.refreshToken || req.body.refreshToken
        if(!token){
                const error= new Error("Not logged In")
                error.statusCode=401
                error.success= false
                throw error
            }
        const decoded= jwt.verify(token,process.env.REFRESH_TOKEN_SECRET)  
        
        
        const user= await User.findById(decoded._id)
        if(!user){
            const error= new Error("User not found")
            error.statusCode=404
            error.success= false
            throw error
        }
        if(token !== user.refreshtoken){
            const error = new Error("Refresh Token invalid or not latest")
            error.statusCode=401
            error.success=false
            throw error
        }
        
        const new_access_token= await user.genaccesstoken()
        const new_refresh_token= await user.genrefreshtoken()
        await user.save({ validateBeforeSave: false });
        
        const options={
        httpOnly: true,
            secure : true
         }
        return res.status(200).cookie("accessToken",new_access_token,options)
        .cookie("refreshToken",new_refresh_token,options).json({
            success: true,
            message: "accesstoken and refreshtoken updated",
        })
    } catch (error) {
        console.log(error);
        
    }

        
 })
 const changePassword= asynchandler(async(req,res)=>{
     const {oldpassword, newpassword}= req.body
     const user= await User.findById(req.user._id)
     if(!user){
        const error= new Error("User not found")
        error.success=false
        error.statusCode=401
        throw error
     }
    
     const result= await user.passwordcheck(oldpassword)
    if(!result){
        const error= new Error("old password is incorrect")
        error.success=false
        error.statusCode=401
        throw error
    }

    user.password=newpassword
    await user.save({validateBeforeSave : false})

    return res.status(200).json({
        success : true,
        message: "password changed successfully"
    })
 })
 const currentuser= asynchandler(async(req,res)=>{
        res.status(200).json({
            success:true,
            data: req.user
        })
 })
 const updateuser= asynchandler(async(req,res)=>{
    const {fullname,email,username}=req.body
    if(!fullname){
       const error= new Error("fullname is empty")
       error.statusCode= 400
       error.success=false
       throw error
    }
    if(!email){
       const error= new Error("email is empty")
       error.statusCode= 400
       error.success=false
       throw error
    }
    if(!username){
       const error= new Error("username is empty")
       error.statusCode= 400
       error.success=false
       throw error
    }
    const updated_user = await User.findByIdAndUpdate(req.user._id,{
        $set:{
            fullname,
            username,
            email
        },
    },{
        new:true
    }).select("-password")
    
    if(!updated_user){
       const error= new Error("Error occured while updating")
       error.statusCode= 500
       error.success=false
       throw error
    }
    return res.status(200).json({
        success: true,
        message:"account details updated successfully"
    })
 })
 const updateAvatar= asynchandler(async(req,res)=>{
    const avatarlocalpath=req.file?.path
    if(!avatarlocalpath){
        const error= new Error("Avatar is required")
        error.statusCode=400
        error.success=false
        throw error
    }
    const newavatarcloudinarylink=await upload_to_cloudinary(avatarlocalpath)
    if(!newavatarcloudinarylink){
        const error= new Error("issue while uploading file to cloudinary")
        error.statusCode=501
        error.success=false
        throw error
    }
     const user =await User.findById(req.user._id)
     if(!user){
        const error = new Error("User not found")
        error.statusCode=500
        error.success=false
        throw error
     }
     user.avatar=newavatarcloudinarylink.url
     await user.save({validateBeforeSave:false})
     
     return res.status(200).json({
        success:true,
        message: "avatar uploaded succesfully"
     })
 })
 const updateCoverimage= asynchandler(async(req,res)=>{
    const Coverimagelocalpath=req.file?.path
    if(!Coverimagelocalpath){
        const error= new Error("Cover image is required")
        error.statusCode=400
        error.success=false
        throw error
    }
    const Coverimagecloudinarylink=await upload_to_cloudinary(Coverimagelocalpath)
    if(!Coverimagecloudinarylink){
        const error= new Error("issue while uploading file to cloudinary")
        error.statusCode=501
        error.success=false
        throw error
    }
     const user =await User.findById(req.user._id)
     if(!user){
        const error = new Error("User not found")
        error.statusCode=500
        error.success=false
        throw error
     }
     user.coverimage=Coverimagecloudinarylink.url
     await user.save({validateBeforeSave:false})
     
     return res.status(200).json({
        success:true,
        message: "cover image uploaded succesfully"
     })
 })
 const channelinfo= asynchandler(async(req,res)=>{
      const{username}=req.params
      if(!username?.trim()){
        const error= new Error("username not found")
        error.success=false
        error.statusCode=404
        throw error
      }
     const channels= await User.aggregate([{
        $match:{
            username:username
        }
      },
      {
          $lookup:{
             from: subscriptions,
             localField: _id,
             foreignField: channel,
             as: "subscribers"
          }
      },
      {
        $lookup:{
            from: subscriptions,
            localField: _id,
            foreignField: subscribers,
            as: "subsribedTo"
        }
      },
      {
        $addFields:{
            subscribercount:{
              $size: subscriber
            },
            subscribeTocount:{
              $size: subsribedTo
            },
            isSubsribed :{
                $cond:{
                    if: {$in:[req?.user?._id,"$subscribers.subscriber"]},
                    then: true,
                    else: false
                }
            }
        }
      },{
        $project:{
            fullname:1,
            username:1,
            email:1,
            avatar:1,
            coverimage:1,
            subscribercount:1,
            subscribeTocount:1
        }
      }])
      if(!channels.length){
        const error= new Error("channel not found")
        error.success=false
        error.statusCode=404
        throw error
      }
    res.status(200).json({
        success:true,
        message:"channel profile fetched successfully",
        data: channels[0]
    })

 })
 export  {
    registeruser,
    userlogin,
    userlogout,
    accessTokenrefresh,
    changePassword,
    currentuser,
    updateuser,
    updateAvatar,
    updateCoverimage,
    channelinfo
};
