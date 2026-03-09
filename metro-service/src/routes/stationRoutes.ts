import { Router } from "express";
import { MetroController } from "../controllers/metroController";

const router = Router();

router.post("/station", MetroController.addStation);
router.get("/stations", MetroController.getStations);
router.post("/checkin", MetroController.checkIn);
router.post("/checkout", MetroController.checkOut);
router.get("/active-users", MetroController.activeUsers);
router.post('/sos',MetroController.sos)

export default router;