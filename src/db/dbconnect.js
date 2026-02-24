
import mongoose from 'mongoose'
import {DB_name} from '../constants.js'
async function connectDB() {
    try {
        await mongoose.connect(`${process.env.MONGO_URL}/${DB_name}`)
        console.log("Database connected")
    } catch (error) {
        console.log("error:",error);
        
    }
    
}
export default connectDB