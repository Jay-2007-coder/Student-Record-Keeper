import { Router, type IRouter } from "express";
import { db, attendanceTable, studentsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { authenticate } from "../lib/auth.js";
import { getStudentsWithAttendance } from "./students.js";

const router: IRouter = Router();

router.get("/", authenticate, async (req, res) => {
  const studentId = req.query.studentId ? parseInt(req.query.studentId as string) : undefined;
  const date = req.query.date as string | undefined;

  let records = await db
    .select({
      id: attendanceTable.id,
      studentId: attendanceTable.studentId,
      date: attendanceTable.date,
      status: attendanceTable.status,
      createdAt: attendanceTable.createdAt,
      studentName: studentsTable.name,
      rollNumber: studentsTable.rollNumber,
    })
    .from(attendanceTable)
    .leftJoin(studentsTable, eq(attendanceTable.studentId, studentsTable.id));

  if (studentId) {
    records = records.filter((r) => r.studentId === studentId);
  }

  if (date) {
    records = records.filter((r) => r.date === date);
  }

  res.json(
    records.map((r) => ({
      ...r,
      studentName: r.studentName ?? "",
      rollNumber: r.rollNumber ?? "",
      createdAt: r.createdAt?.toISOString() ?? new Date().toISOString(),
    }))
  );
});

router.post("/", authenticate, async (req, res) => {
  const { date, records } = req.body ?? {};

  if (!date || !records || !Array.isArray(records)) {
    res.status(400).json({ error: "date and records array are required" });
    return;
  }

  for (const record of records) {
    const { studentId, status } = record;
    if (!studentId || !["present", "absent"].includes(status)) {
      res.status(400).json({ error: "Each record must have studentId and status (present/absent)" });
      return;
    }

    const existing = await db
      .select()
      .from(attendanceTable)
      .where(and(eq(attendanceTable.studentId, studentId), eq(attendanceTable.date, date)))
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(attendanceTable)
        .set({ status })
        .where(and(eq(attendanceTable.studentId, studentId), eq(attendanceTable.date, date)));
    } else {
      await db.insert(attendanceTable).values({ studentId, date, status });
    }
  }

  res.json({ message: "Attendance marked successfully" });
});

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
