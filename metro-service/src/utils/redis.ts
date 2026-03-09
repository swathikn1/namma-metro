import { createClient } from "redis";

const redisClient=createClient({
    url:"redis://localhost:6379"
})

redisClient.connect()

redisClient.on("error",(err)=>{
    console.error("Redis error",err)
})

export default redisClient