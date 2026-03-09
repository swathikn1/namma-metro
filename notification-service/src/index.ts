import express from "express"
import { startConsumer } from "./kafka/consumer"

const app = express()

async function start() {

 await startConsumer()

 app.listen(3004, () => {
  console.log("Notification Service running on port 3004")
 })

}

start()