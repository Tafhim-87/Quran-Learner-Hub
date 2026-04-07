import { Router, type IRouter } from "express";
import healthRouter from "./health";
import lessonsRouter from "./lessons";
import progressRouter from "./progress";
import quizzesRouter from "./quizzes";
import usersRouter from "./users";

const router: IRouter = Router();

router.use(healthRouter);
router.use(lessonsRouter);
router.use(progressRouter);
router.use(quizzesRouter);
router.use(usersRouter);

export default router;
