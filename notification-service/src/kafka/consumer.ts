import { Kafka } from "kafkajs"

const kafka = new Kafka({
  clientId: "notification-service",
  brokers: ["localhost:9092"]
})

const consumer = kafka.consumer({ groupId: "notification-group" })

export async function startConsumer() {
  await consumer.connect()
  console.log("Kafka Consumer Connected")

  await consumer.subscribe({
    topic: "ticket_payment_success",
    fromBeginning: false
  })

  await consumer.subscribe({
    topic: "penalty_charged",
    fromBeginning: false
  })

  await consumer.subscribe({
    topic: "sos_alert",
    fromBeginning: false
  })

  console.log("Subscribed to Kafka topics")

  await consumer.run({
    eachMessage: async ({ topic, message }) => {
      const data = JSON.parse(message.value?.toString() || "{}")

      if (topic === "ticket_payment_success") {
        console.log("Payment Success Notification")
        console.log(data)
      }

      if (topic === "penalty_charged") {
        console.log("Penalty Notification")
        console.log(data)
      }

      if (topic === "sos_alert") {
        console.log("SOS Alert")
        console.log(data)
      }
    }
  })
}