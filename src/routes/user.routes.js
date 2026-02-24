import { Router } from "express"
import {upload} from "../middlewares/multer.js"
import { verifyjwt } from "../middlewares/auth.js"
import {registeruser,userlogin,userlogout,accessTokenrefresh} from "../controllers/user.controller.js"
const router = Router()

router.route("/register").post(
    upload.fields([{
        name : "avatar",
        maxCount: 1
    },
    {
        name: "coverimage",
        maxCount: 1
    }])
    ,registeruser)

router.route("/login").post(userlogin)

router.route("/logout").post(verifyjwt,userlogout)

router.route("/refresh").post(accessTokenrefresh)
export default router 