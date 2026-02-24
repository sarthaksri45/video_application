import express from 'express'
import cookieParser from 'cookie-parser'
import cors from 'cors'
const app = express()
const PORT =  process.env.PORT|| 3000
app.use(cors({
    origin: process.env.CORS_ORIGIN,
}))
app.use(express.json({limit:"16kb"}))
app.use(express.static("public"))
app.use(express.urlencoded({
    limit:"16kb"
}))
app.use(cookieParser())


//routes
import userrouter from "./routes/user.routes.js"

app.use("/api/v1/users",userrouter)






export default app