import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import studentsRouter from "./students";
import attendanceRouter from "./attendance";
import { authenticate } from "../lib/auth.js";
import { getStudentsWithAttendance } from "./students.js";
import { db, attendanceTable } from "@workspace/db";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/students", studentsRouter);
router.use("/attendance", attendanceRouter);

router.get("/defaulters", authenticate, async (req, res) => {
  const all = await getStudentsWithAttendance();
  const defaulters = all.filter((s) => s.isDefaulter);
  res.json(defaulters);
});

router.get("/dashboard/stats", authenticate, async (req, res) => {
  const students = await getStudentsWithAttendance();
  const allRecords = await db.select().from(attendanceTable);

  const totalStudents = students.length;
  const totalAttendanceRecords = allRecords.length;
  const totalDefaulters = students.filter((s) => s.isDefaulter).length;
  const averageAttendance =
    students.length > 0
      ? Math.round(
          (students.reduce((sum, s) => sum + s.attendancePercentage, 0) / students.length) * 100
        ) / 100
      : 0;

  const attendanceByStudent = students.map((s) => ({
    name: s.name,
    rollNumber: s.rollNumber,
    attendancePercentage: s.attendancePercentage,
  }));

  res.json({
    totalStudents,
    totalAttendanceRecords,
    totalDefaulters,
    averageAttendance,
    attendanceByStudent,
  });
});

export default router;
