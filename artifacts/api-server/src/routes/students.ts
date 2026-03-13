import { Router, type IRouter } from "express";
import { db, studentsTable, attendanceTable } from "@workspace/db";
import { eq, ilike, or, sql, and, gte, lte } from "drizzle-orm";
import { authenticate } from "../lib/auth.js";

const router: IRouter = Router();

async function getStudentsWithAttendance(filters?: {
  search?: string;
  minAttendance?: number;
  maxAttendance?: number;
}) {
  const students = await db.select().from(studentsTable);

  const studentsWithAttendance = await Promise.all(
    students.map(async (student) => {
      const records = await db.select().from(attendanceTable).where(eq(attendanceTable.studentId, student.id));
      const totalDays = records.length;
      const presentDays = records.filter((r) => r.status === "present").length;
      const attendancePercentage = totalDays > 0 ? Math.round((presentDays / totalDays) * 100 * 100) / 100 : 0;
      const isDefaulter = attendancePercentage < 75 && totalDays > 0;

      return {
        ...student,
        createdAt: student.createdAt.toISOString(),
        totalDays,
        presentDays,
        attendancePercentage,
        isDefaulter,
      };
    })
  );

  let result = studentsWithAttendance;

  if (filters?.search) {
    const s = filters.search.toLowerCase();
    result = result.filter(
      (st) =>
        st.name.toLowerCase().includes(s) || st.rollNumber.toLowerCase().includes(s)
    );
  }

  if (filters?.minAttendance !== undefined) {
    result = result.filter((st) => st.attendancePercentage >= filters.minAttendance!);
  }

  if (filters?.maxAttendance !== undefined) {
    result = result.filter((st) => st.attendancePercentage <= filters.maxAttendance!);
  }

  return result;
}

router.get("/", authenticate, async (req, res) => {
  const search = req.query.search as string | undefined;
  const minAttendance = req.query.minAttendance ? Number(req.query.minAttendance) : undefined;
  const maxAttendance = req.query.maxAttendance ? Number(req.query.maxAttendance) : undefined;

  const result = await getStudentsWithAttendance({ search, minAttendance, maxAttendance });
  res.json(result);
});

router.post("/", authenticate, async (req, res) => {
  const body = req.body ?? {};
  const { name, rollNumber, email, course } = body;

  if (!name || !rollNumber || !email || !course) {
    res.status(400).json({ error: "name, rollNumber, email, and course are required" });
    return;
  }

  const existing = await db.select().from(studentsTable).where(
    or(eq(studentsTable.rollNumber, rollNumber), eq(studentsTable.email, email))
  );

  if (existing.length > 0) {
    res.status(400).json({ error: "Roll number or email already exists" });
    return;
  }

  const inserted = await db.insert(studentsTable).values({ name, rollNumber, email, course }).returning();
  const student = inserted[0];
  res.status(201).json({ ...student, createdAt: student.createdAt.toISOString() });
});

router.put("/:id", authenticate, async (req, res) => {
  const id = parseInt(req.params.id);
  const { name, rollNumber, email, course } = req.body ?? {};

  const existing = await db.select().from(studentsTable).where(eq(studentsTable.id, id)).limit(1);
  if (!existing[0]) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  const updates: Partial<typeof studentsTable.$inferInsert> = {};
  if (name) updates.name = name;
  if (rollNumber) updates.rollNumber = rollNumber;
  if (email) updates.email = email;
  if (course) updates.course = course;

  const updated = await db.update(studentsTable).set(updates).where(eq(studentsTable.id, id)).returning();
  const student = updated[0];
  res.json({ ...student, createdAt: student.createdAt.toISOString() });
});

router.delete("/:id", authenticate, async (req, res) => {
  const id = parseInt(req.params.id);

  const existing = await db.select().from(studentsTable).where(eq(studentsTable.id, id)).limit(1);
  if (!existing[0]) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  await db.delete(studentsTable).where(eq(studentsTable.id, id));
  res.json({ message: "Student deleted successfully" });
});

export { getStudentsWithAttendance };
export default router;
