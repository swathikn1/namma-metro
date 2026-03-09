import { Request, Response } from "express"
import axios from "axios"
import redisClient from "../utils/redis"
import { producer } from "../kafka/producer"
import { AppDataSource } from "../utils/metro-database"
import { Station } from "../entity/stationEntity"
import { CheckIn } from "../entity/checkInEntity"
import logger from "../utils/logger"

const stationRepo = AppDataSource.getRepository(Station)
const checkInRepo = AppDataSource.getRepository(CheckIn)

const USER_SERVICE_URL = "http://localhost:3001/api/v1/users"
const PAYMENT_SERVICE_URL = "http://localhost:3003/api/v1/payment"

export class MetroController {

  static async addStation(req:Request,res:Response){
    logger.info("Add station request received", { body: req.body })
    const station = stationRepo.create(req.body)
    const result = await stationRepo.save(station)
    logger.info("Station added successfully", { station: result })
    await redisClient.del("metro:stations")
    logger.info("Station cache invalidated")
    res.status(201).json(result)
  }


 static async getStations(req: Request, res: Response) {
  logger.info("Fetching stations")
  const cache = await redisClient.get("metro:stations")
  if (cache !== null) {
    logger.info("Stations served from cache")
    const stations = JSON.parse(cache.toString())
    return res.json(stations)
  }
  logger.info("Cache miss, fetching stations from DB")
  const stations = await stationRepo.find()
  await redisClient.set("metro:stations", JSON.stringify(stations), {
    EX: 300
  })
  logger.info("Stations cached in Redis")
  res.json(stations)
}

  
  static async checkIn(req: Request, res: Response) {
    const { userId, passId, stationFrom } = req.body
    logger.info("Check-in attempt", { userId, passId })
    if (!userId || !stationFrom) {
      return res.status(400).json({
        message: "userId and stationFrom required"
      })
    }

    const station = await stationRepo.findOne({
      where: { name: stationFrom }
    })

    if (!station) {
      return res.status(400).json({ message: "Invalid station" })
    }

    const userValidation = await axios.get(`${USER_SERVICE_URL}/validate/${userId}`)

    if (!userValidation.data.valid) {
      return res.status(400).json({ message: "Invalid user" })
    }

    if (passId) {

      const passValidation = await axios.post(
        `${USER_SERVICE_URL}/validate-pass`,
        { passId }
      )

      if (!passValidation.data.valid) {
        return res.status(400).json({
          message: "Invalid or used pass"
        })
      }
    }

    const existingTrip = await checkInRepo.findOne({
      where: { userId, checkOutTime: null }
    })

    if (existingTrip) {
      return res.status(400).json({
        message: "User already checked in"
      })
    }

    const trip = checkInRepo.create({
      userId,
      stationFrom,
      checkInTime: new Date()
    })

    const result = await checkInRepo.save(trip)

    await redisClient.sAdd("active_users", userId.toString())

    res.status(201).json({
      message: "Check-in successful",
      trip: result
    })
  }


  static async checkOut(req: Request, res: Response) {
    const { userId, stationTo } = req.body
    logger.info("Checkout attempt", { userId, stationTo })
    try {
      const trip=await checkInRepo.findOne({
        where: { userId, checkOutTime: null }
      })

      if (!trip){
        return res.status(400).json({ message: "No active trip" })
      }

      const stationFrom=await stationRepo.findOne({
        where:{name:trip.stationFrom}
      })

      const stationDest=await stationRepo.findOne({
        where:{name:stationTo }
      })

      if (!stationFrom||!stationDest){
        return res.status(400).json({ message: "Invalid station" })
      }

      const distance=Math.abs(stationFrom.id-stationDest.id)
      const checkoutTime = new Date()
      const durationMinutes =(checkoutTime.getTime() -new Date(trip.checkInTime).getTime()) / (1000 * 60)
      let fare = distance * 10
      if (durationMinutes > 90) {
        fare += 20
        
        logger.warn("Overstay penalty applied", {
          userId,
          penalty: 20
        })

        await producer.send({
          topic: "penalty_charged",
          messages: [
            {
              value: JSON.stringify({
                userId,
                penalty: 20,
                reason: "Overstay beyond 90 minutes"
              })
            }
          ]
        })
      }

      fare = Math.round(fare)
      trip.stationTo = stationTo
      trip.checkOutTime = checkoutTime
      trip.fare = fare
      await checkInRepo.save(trip)
      await redisClient.sRem("active_users", userId.toString())
      logger.info("Trip completed", {
        userId,
        source: trip.stationFrom,
        destination: stationTo,
        fare
      })

      const paymentResponse = await axios.post(
        `${PAYMENT_SERVICE_URL}/pay`,
        {
          userId,
          source: trip.stationFrom,
          destination: stationTo,
          amount: fare,
          method: "METRO_CARD"
        }
      )

      logger.info("Payment processed", { userId, fare })
      res.json({
        message: "Checkout successful",
        fare,
        payment: paymentResponse.data
      })

    } catch (error: any) {

      logger.error("Checkout failed", {
        userId,
        error: error.message
      })
      res.status(500).json({
        message: "Checkout failed"
      })
    }
  }


  static async activeUsers(req: Request, res: Response) {
    const users = await redisClient.sMembers("active_users")
    res.json({activeUsers: users})
  }

  static async sos(req: Request, res: Response) {
    const {userId, stationId}=req.body
    logger.warn("SOS triggered", { userId, stationId })
    await producer.send({
      topic: "sos_alert",
      messages: [
        {
          value: JSON.stringify({
            userId,
            stationId,
            time: new Date()
          })
        }
      ]
    })
    res.json({
      message: "SOS alert sent"
    })
  }
}