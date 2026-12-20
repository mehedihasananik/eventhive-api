import { Router } from "express";
import { USER_ROLE } from "../../types/index.js";
import { eventController } from "./event.controller.js";
import auth from "../../middleware/auth.js";

const router = Router();

router.get("/", eventController.getAllEvents);
router.get("/:id", eventController.getSingleEvent);
router.post("/", auth(USER_ROLE.organizer), eventController.createEvent);
router.patch("/:id", auth(USER_ROLE.organizer), eventController.updateEvent);
router.delete("/:id", auth(USER_ROLE.organizer), eventController.deleteEvent);

export const eventRoute = router;