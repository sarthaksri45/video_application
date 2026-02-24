import 'dotenv/config'
import dns from 'dns'
import app from './app.js'
dns.setServers(["1.1.1.1", "8.8.8.8"]);
import connectDB from "./db/dbconnect.js";
await connectDB().
then(()=>{
    console.log("success")
    app.listen(process.env.PORT,()=>{
        console.log(`listening at ${process.env.PORT}`);
        
    })
}
).catch((err)=>{ 
    console.log("db connection failed");
})