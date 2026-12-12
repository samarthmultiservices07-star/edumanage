import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { authMiddleware } from "@/lib/auth/middleware";

const MODULES = [
  "institution",
  "people",
  "admission",
  "students",
  "attendance",
  "exams",
  "fees",
] as const;

const ROLES = ["admin", "principal", "teacher", "clerk", "accountant"] as const;

type Action = "view" | "add" | "edit" | "delete";

const phone = z.string().regex(/^\d{10}$/, "Mobile must be 10 digits");

function id() {
  return crypto.randomUUID();
}

function todayKolkata() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

function defaultsFor(role: string): Record<string, Record<Action, boolean>> {
  const yes = { view: true, add: true, edit: true, delete: true };
  const view = { view: true, add: false, edit: false, delete: false };
  const edit = { view: true, add: true, edit: true, delete: false };
  const none = { view: false, add: false, edit: false, delete: false };
  const grid: Record<string, Record<Action, boolean>> = {};
  for (const m of MODULES) grid[m] = { ...none };
  if (role === "admin" || role === "principal") {
    for (const m of MODULES) grid[m] = { ...yes };
    if (role === "principal") grid.people = { ...edit };
    return grid;
  }
  if (role === "teacher") {
    grid.students = { ...view };
    grid.attendance = { ...edit };
    grid.exams = { ...edit };
    return grid;
  }
  if (role === "clerk") {
    grid.admission = { ...yes };
    grid.students = { ...edit };
    grid.attendance = { ...edit };
    return grid;
  }
  if (role === "accountant") {
    grid.students = { ...view };
    grid.fees = { ...yes };
    return grid;
  }
  return grid;
}

async function db() {
  const { getSql } = await import("@/lib/db");
  return getSql();
}

async function claim(userId: string) {
  const sql = await db();
  const me = await sql<{ email: string }>`select email from "user" where id = ${userId}`;
  const email = me[0]?.email?.trim().toLowerCase() ?? "";
  if (email) {
    await sql`
      update memberships
      set user_id = ${userId}
      where user_id is null and lower(email) = ${email} and email <> ''
    `;
  }
  return me[0] ?? null;
}

type Member = {
  id: string;
  institution_id: string;
  full_name: string;
  role: string;
  institution_name: string;
  institution_type: string;
};

async function memberships(userId: string) {
  const sql = await db();
  return sql<Member>`
    select m.id, m.institution_id, m.full_name, m.role,
           i.name as institution_name, i.type as institution_type
    from memberships m
    join institutions i on i.id = m.institution_id
    where m.user_id = ${userId} and m.is_active = true
    order by m.created_at
  `;
}

async function requireMember(userId: string, institutionId: string) {
  const rows = await memberships(userId);
  const member = rows.find((r) => r.institution_id === institutionId);
  if (!member) throw new Error("You do not belong to this institution.");
  return member;
}

async function permsFor(institutionId: string, role: string) {
  const sql = await db();
  const rows = await sql<{
    module: string;
    can_view: boolean;
    can_add: boolean;
    can_edit: boolean;
    can_delete: boolean;
  }>`
    select module, can_view, can_add, can_edit, can_delete
    from role_permissions
    where institution_id = ${institutionId} and role = ${role}
  `;
  if (rows.length === 0) return defaultsFor(role);
  const grid = defaultsFor("none");
  for (const row of rows) {
    grid[row.module] = {
      view: row.can_view,
      add: row.can_add,
      edit: row.can_edit,
      delete: row.can_delete,
    };
  }
  return grid;
}

async function assertCan(userId: string, institutionId: string, module: string, action: Action) {
  const member = await requireMember(userId, institutionId);
  if (member.role === "admin") return member;
  const grid = await permsFor(institutionId, member.role);
  if (!grid[module]?.[action]) throw new Error("You do not have permission for this.");
  return member;
}

async function seedPerms(institutionId: string) {
  const sql = await db();
  for (const role of ROLES) {
    const grid = defaultsFor(role);
    for (const module of MODULES) {
      const p = grid[module];
      await sql`
        insert into role_permissions
          (institution_id, role, module, can_view, can_add, can_edit, can_delete)
        values
          (${institutionId}, ${role}, ${module}, ${p.view}, ${p.add}, ${p.edit}, ${p.delete})
        on conflict (institution_id, role, module) do nothing
      `;
    }
  }
}

const inst = z.object({ institutionId: z.string().min(1) });

export const getDesk = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator((input: unknown) =>
    z.object({ institutionId: z.string().optional() }).parse(input ?? {}),
  )
  .handler(async ({ data, context }) => {
    await claim(context.userId);
    const rows = await memberships(context.userId);
    const active =
      rows.find((r) => r.institution_id === data.institutionId) ?? rows[0] ?? null;
    if (!active) {
      return { memberships: rows, active: null, stats: null, perms: null, structure: null };
    }
    const sql = await db();
    const institutionId = active.institution_id;
    const [students, present, marked, dueRows, collected, pending, classes, divisions, branches, years] =
      await Promise.all([
        sql<{ n: number }>`select count(*) as n from students where institution_id = ${institutionId}`,
        sql<{ n: number }>`
          select count(*) as n from student_attendance
          where institution_id = ${institutionId} and att_date = ${todayKolkata()} and status = 'P'
        `,
        sql<{ n: number }>`
          select count(*) as n from student_attendance
          where institution_id = ${institutionId} and att_date = ${todayKolkata()}
        `,
        sql<{ n: number }>`
          select coalesce((
            select sum(fs.amount)
            from students s
            join divisions d on d.id = s.division_id
            join fee_structures fs on fs.class_id = d.class_id
            where s.institution_id = ${institutionId}
          ), 0) - coalesce((
            select sum(amount_paid) from fee_receipts where institution_id = ${institutionId}
          ), 0) as n
        `,
        sql<{ n: number }>`
          select coalesce(sum(amount_paid), 0) as n from fee_receipts
          where institution_id = ${institutionId}
            and (created_at at time zone 'Asia/Kolkata')::date = ${todayKolkata()}::date
        `,
        sql<{ n: number }>`
          select count(*) as n from admissions
          where institution_id = ${institutionId} and status in ('Applied', 'Verification', 'Provisional')
        `,
        sql<{ id: string; class_name: string }>`
          select id, class_name from classes where institution_id = ${institutionId} order by class_name
        `,
        sql<{ id: string; class_id: string; division: string; class_name: string }>`
          select d.id, d.class_id, d.division, c.class_name
          from divisions d join classes c on c.id = d.class_id
          where d.institution_id = ${institutionId}
          order by c.class_name, d.division
        `,
        sql<{ id: string; name: string; phone: string; is_active: boolean }>`
          select id, name, phone, is_active from branches
          where institution_id = ${institutionId} order by created_at
        `,
        sql<{ id: string; year_name: string; is_current: boolean }>`
          select id, year_name, is_current from academic_years
          where institution_id = ${institutionId} order by created_at desc
        `,
      ]);
    const profile = await sql<{
      name: string;
      type: string;
      reg_code: string;
      board: string;
      address: string;
      phone: string;
    }>`
      select name, type, reg_code, board, address, phone from institutions where id = ${institutionId}
    `;
    return {
      memberships: rows,
      active,
      perms: await permsFor(institutionId, active.role),
      stats: {
        students: students[0]?.n ?? 0,
        presentToday: present[0]?.n ?? 0,
        markedToday: marked[0]?.n ?? 0,
        feesDue: Number(dueRows[0]?.n ?? 0),
        collectedToday: Number(collected[0]?.n ?? 0),
        pendingAdmissions: pending[0]?.n ?? 0,
      },
      structure: {
        profile: profile[0],
        classes,
        divisions,
        branches,
        years,
      },
    };
  });

const createInstitutionInput = z.object({
  name: z.string().trim().min(2),
  type: z.enum(["School", "Junior", "Senior"]),
  regCode: z.string().trim().default(""),
  board: z.string().trim().min(2),
  address: z.string().trim().min(4),
  phone,
  yearName: z.string().trim().min(4),
  className: z.string().trim().min(1),
  division: z.string().trim().min(1),
  adminName: z.string().trim().min(2),
});

export const createInstitution = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => createInstitutionInput.parse(input))
  .handler(async ({ data, context }) => {
    await claim(context.userId);
    const sql = await db();
    const me = await sql<{ email: string }>`select email from "user" where id = ${context.userId}`;
    const institutionId = id();
    const branchId = id();
    const yearId = id();
    const classId = id();
    const divisionId = id();
    const memberId = id();
    await sql`
      insert into institutions (id, name, type, reg_code, board, address, phone, created_by)
      values (${institutionId}, ${data.name}, ${data.type}, ${data.regCode}, ${data.board},
              ${data.address}, ${data.phone}, ${context.userId})
    `;
    await sql`
      insert into memberships (id, institution_id, user_id, full_name, phone, email, role)
      values (${memberId}, ${institutionId}, ${context.userId}, ${data.adminName}, ${data.phone},
              ${me[0]?.email ?? ""}, 'admin')
    `;
    await sql`
      insert into branches (id, institution_id, name, address, phone)
      values (${branchId}, ${institutionId}, 'Main', ${data.address}, ${data.phone})
    `;
    await sql`
      insert into academic_years (id, institution_id, year_name, is_current)
      values (${yearId}, ${institutionId}, ${data.yearName}, true)
    `;
    await sql`
      insert into classes (id, institution_id, class_name)
      values (${classId}, ${institutionId}, ${data.className})
    `;
    await sql`
      insert into divisions (id, class_id, institution_id, division)
      values (${divisionId}, ${classId}, ${institutionId}, ${data.division})
    `;
    await seedPerms(institutionId);
    return { institutionId };
  });

export const addClassDivision = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) =>
    inst.extend({ className: z.string().trim().min(1), division: z.string().trim().min(1) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertCan(context.userId, data.institutionId, "institution", "add");
    const sql = await db();
    const existing = await sql<{ id: string }>`
      select id from classes where institution_id = ${data.institutionId} and class_name = ${data.className}
    `;
    const classId = existing[0]?.id ?? id();
    if (!existing[0]) {
      await sql`
        insert into classes (id, institution_id, class_name)
        values (${classId}, ${data.institutionId}, ${data.className})
      `;
    }
    await sql`
      insert into divisions (id, class_id, institution_id, division)
      values (${id()}, ${classId}, ${data.institutionId}, ${data.division})
    `;
    return { ok: true };
  });

export const addBranch = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) =>
    inst.extend({ name: z.string().trim().min(1), phone: z.string().default("") }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertCan(context.userId, data.institutionId, "institution", "add");
    const sql = await db();
    await sql`
      insert into branches (id, institution_id, name, phone)
      values (${id()}, ${data.institutionId}, ${data.name}, ${data.phone})
    `;
    return { ok: true };
  });

export const listPeople = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator((input: unknown) => inst.parse(input))
  .handler(async ({ data, context }) => {
    await assertCan(context.userId, data.institutionId, "people", "view");
    const sql = await db();
    const people = await sql<{
      id: string;
      full_name: string;
      phone: string;
      email: string;
      role: string;
      is_active: boolean;
      user_id: string | null;
    }>`
      select id, full_name, phone, email, role, is_active, user_id
      from memberships where institution_id = ${data.institutionId}
      order by created_at
    `;
    const permissions = await sql<{
      role: string;
      module: string;
      can_view: boolean;
      can_add: boolean;
      can_edit: boolean;
      can_delete: boolean;
    }>`
      select role, module, can_view, can_add, can_edit, can_delete
      from role_permissions where institution_id = ${data.institutionId}
      order by role, module
    `;
    return { people, permissions };
  });

export const addPerson = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) =>
    inst
      .extend({
        fullName: z.string().trim().min(2),
        phone,
        email: z.string().trim().refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email"),
        role: z.enum(ROLES),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertCan(context.userId, data.institutionId, "people", "add");
    const sql = await db();
    const email = data.email.trim().toLowerCase();
    let userId: string | null = null;
    if (email) {
      const found = await sql<{ id: string }>`select id from "user" where lower(email) = ${email}`;
      userId = found[0]?.id ?? null;
    }
    await sql`
      insert into memberships (id, institution_id, user_id, full_name, phone, email, role)
      values (${id()}, ${data.institutionId}, ${userId}, ${data.fullName}, ${data.phone}, ${email}, ${data.role})
    `;
    return { ok: true };
  });

export const savePermissions = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) =>
    inst
      .extend({
        role: z.enum(["principal", "teacher", "clerk", "accountant"]),
        grants: z.array(
          z.object({
            module: z.enum(MODULES),
            view: z.boolean(),
            add: z.boolean(),
            edit: z.boolean(),
            delete: z.boolean(),
          }),
        ),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertCan(context.userId, data.institutionId, "people", "edit");
    const sql = await db();
    for (const g of data.grants) {
      await sql`
        insert into role_permissions
          (institution_id, role, module, can_view, can_add, can_edit, can_delete)
        values
          (${data.institutionId}, ${data.role}, ${g.module}, ${g.view}, ${g.add}, ${g.edit}, ${g.delete})
        on conflict (institution_id, role, module) do update
        set can_view = excluded.can_view, can_add = excluded.can_add,
            can_edit = excluded.can_edit, can_delete = excluded.can_delete
      `;
    }
    return { ok: true };
  });

export const listAdmissions = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator((input: unknown) => inst.parse(input))
  .handler(async ({ data, context }) => {
    await assertCan(context.userId, data.institutionId, "admission", "view");
    const sql = await db();
    return sql<{
      id: string;
      applicant_name: string;
      dob: string;
      guardian_phone: string;
      admission_type: string;
      category: string;
      previous_school: string;
      tc_status: string;
      status: string;
      class_id: string;
      class_name: string;
    }>`
      select a.id, a.applicant_name, a.dob, a.guardian_phone, a.admission_type,
             a.category, a.previous_school, a.tc_status, a.status, a.class_id, c.class_name
      from admissions a join classes c on c.id = a.class_id
      where a.institution_id = ${data.institutionId}
      order by a.created_at desc
    `;
  });

export const saveAdmission = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) =>
    inst
      .extend({
        applicantName: z.string().trim().min(2),
        dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        classId: z.string().min(1),
        guardianPhone: phone,
        admissionType: z.enum(["New", "Transfer", "RTE"]),
        category: z.string().default(""),
        previousSchool: z.string().default(""),
        tcStatus: z.enum(["", "Received", "Pending"]),
        status: z.enum(["Applied", "Verification", "Provisional", "Confirmed"]),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertCan(context.userId, data.institutionId, "admission", "add");
    if (data.dob > todayKolkata()) throw new Error("Date of birth cannot be in the future.");
    if (data.admissionType === "Transfer" && !data.previousSchool.trim()) {
      throw new Error("Previous school is required for a transfer.");
    }
    const sql = await db();
    await sql`
      insert into admissions (
        id, institution_id, applicant_name, dob, class_id, guardian_phone, admission_type,
        category, previous_school, tc_status, status, created_by
      ) values (
        ${id()}, ${data.institutionId}, ${data.applicantName}, ${data.dob}, ${data.classId},
        ${data.guardianPhone}, ${data.admissionType}, ${data.category}, ${data.previousSchool},
        ${data.tcStatus}, ${data.status}, ${context.userId}
      )
    `;
    return { ok: true };
  });

export const listStudents = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator((input: unknown) => inst.parse(input))
  .handler(async ({ data, context }) => {
    await assertCan(context.userId, data.institutionId, "students", "view");
    const sql = await db();
    return sql<{
      id: string;
      gr_no: string;
      full_name: string;
      gender: string;
      dob: string;
      aadhaar_last4: string;
      pen_no: string;
      apaar_id: string;
      division_id: string;
      roll_no: number | null;
      guardian_name: string;
      guardian_phone: string;
      division: string;
      class_name: string;
      class_id: string;
    }>`
      select s.id, s.gr_no, s.full_name, s.gender, s.dob, s.aadhaar_last4, s.pen_no, s.apaar_id,
             s.division_id, s.roll_no, s.guardian_name, s.guardian_phone,
             d.division, c.class_name, c.id as class_id
      from students s
      join divisions d on d.id = s.division_id
      join classes c on c.id = d.class_id
      where s.institution_id = ${data.institutionId}
      order by c.class_name, d.division, s.full_name
    `;
  });

export const saveStudent = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) =>
    inst
      .extend({
        id: z.string().optional(),
        grNo: z.string().trim().min(1),
        fullName: z.string().trim().min(2),
        gender: z.enum(["Female", "Male", "Other"]),
        dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        aadhaarLast4: z.string().regex(/^$|^\d{4}$/),
        penNo: z.string().default(""),
        apaarId: z.string().default(""),
        divisionId: z.string().min(1),
        rollNo: z.number().int().positive().nullable(),
        guardianName: z.string().trim().min(2),
        guardianPhone: phone,
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const action = data.id ? "edit" : "add";
    await assertCan(context.userId, data.institutionId, "students", action);
    if (data.dob > todayKolkata()) throw new Error("Date of birth cannot be in the future.");
    const sql = await db();
    if (data.id) {
      await sql`
        update students set
          gr_no = ${data.grNo}, full_name = ${data.fullName}, gender = ${data.gender},
          dob = ${data.dob}, aadhaar_last4 = ${data.aadhaarLast4}, pen_no = ${data.penNo},
          apaar_id = ${data.apaarId}, division_id = ${data.divisionId}, roll_no = ${data.rollNo},
          guardian_name = ${data.guardianName}, guardian_phone = ${data.guardianPhone},
          updated_at = now()
        where id = ${data.id} and institution_id = ${data.institutionId}
      `;
    } else {
      await sql`
        insert into students (
          id, institution_id, gr_no, full_name, gender, dob, aadhaar_last4, pen_no, apaar_id,
          division_id, roll_no, guardian_name, guardian_phone, created_by
        ) values (
          ${id()}, ${data.institutionId}, ${data.grNo}, ${data.fullName}, ${data.gender}, ${data.dob},
          ${data.aadhaarLast4}, ${data.penNo}, ${data.apaarId}, ${data.divisionId}, ${data.rollNo},
          ${data.guardianName}, ${data.guardianPhone}, ${context.userId}
        )
      `;
    }
    return { ok: true };
  });

export const attendanceSheet = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator((input: unknown) =>
    inst.extend({ divisionId: z.string().min(1), attDate: z.string() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertCan(context.userId, data.institutionId, "attendance", "view");
    const sql = await db();
    const students = await sql<{ id: string; full_name: string; roll_no: number | null; status: string | null }>`
      select s.id, s.full_name, s.roll_no, a.status
      from students s
      left join student_attendance a
        on a.student_id = s.id and a.att_date = ${data.attDate} and a.period_no = 0
      where s.division_id = ${data.divisionId} and s.institution_id = ${data.institutionId}
      order by s.roll_no nulls last, s.full_name
    `;
    return students.map((s) => ({ ...s, status: s.status ?? "P" }));
  });

export const saveAttendance = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) =>
    inst
      .extend({
        divisionId: z.string().min(1),
        attDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        rows: z.array(
          z.object({
            studentId: z.string(),
            status: z.enum(["P", "A", "L"]),
          }),
        ),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const member = await assertCan(context.userId, data.institutionId, "attendance", "edit");
    if (data.attDate > todayKolkata()) throw new Error("Attendance cannot be marked in the future.");
    const sql = await db();
    for (const row of data.rows) {
      await sql`
        insert into student_attendance
          (id, institution_id, student_id, division_id, att_date, period_no, status, created_by)
        values
          (${id()}, ${data.institutionId}, ${row.studentId}, ${data.divisionId}, ${data.attDate}, 0, ${row.status}, ${member.id})
        on conflict (student_id, att_date, period_no) do update set status = excluded.status
      `;
    }
    return { ok: true };
  });

export const listExams = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator((input: unknown) => inst.parse(input))
  .handler(async ({ data, context }) => {
    await assertCan(context.userId, data.institutionId, "exams", "view");
    const sql = await db();
    return sql<{
      id: string;
      name: string;
      subject_name: string;
      exam_date: string;
      max_marks: number;
      pass_marks: number;
      class_id: string;
      class_name: string;
    }>`
      select e.id, e.name, e.subject_name, e.exam_date, e.max_marks, e.pass_marks, e.class_id, c.class_name
      from exams e join classes c on c.id = e.class_id
      where e.institution_id = ${data.institutionId}
      order by e.exam_date desc, e.name
    `;
  });

export const saveExam = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) =>
    inst
      .extend({
        name: z.string().trim().min(2),
        classId: z.string().min(1),
        subjectName: z.string().trim().min(1),
        examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        maxMarks: z.number().int().positive(),
        passMarks: z.number().int().min(0),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertCan(context.userId, data.institutionId, "exams", "add");
    if (data.passMarks > data.maxMarks) throw new Error("Passing marks cannot exceed maximum.");
    const sql = await db();
    await sql`
      insert into exams
        (id, institution_id, name, class_id, subject_name, exam_date, max_marks, pass_marks, created_by)
      values
        (${id()}, ${data.institutionId}, ${data.name}, ${data.classId}, ${data.subjectName},
         ${data.examDate}, ${data.maxMarks}, ${data.passMarks}, ${context.userId})
    `;
    return { ok: true };
  });

export const marksSheet = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator((input: unknown) => inst.extend({ examId: z.string().min(1) }).parse(input))
  .handler(async ({ data, context }) => {
    await assertCan(context.userId, data.institutionId, "exams", "view");
    const sql = await db();
    const exam = await sql<{ class_id: string; max_marks: number; pass_marks: number; name: string; subject_name: string }>`
      select class_id, max_marks, pass_marks, name, subject_name from exams
      where id = ${data.examId} and institution_id = ${data.institutionId}
    `;
    if (!exam[0]) throw new Error("Exam not found.");
    const rows = await sql<{
      student_id: string;
      full_name: string;
      roll_no: number | null;
      marks_obtained: number | null;
      is_absent: boolean;
    }>`
      select s.id as student_id, s.full_name, s.roll_no, m.marks_obtained, m.is_absent
      from students s
      join divisions d on d.id = s.division_id
      left join marks m on m.student_id = s.id and m.exam_id = ${data.examId}
      where d.class_id = ${exam[0].class_id} and s.institution_id = ${data.institutionId}
      order by s.roll_no nulls last, s.full_name
    `;
    return { exam: exam[0], rows };
  });

export const saveMarks = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) =>
    inst
      .extend({
        examId: z.string().min(1),
        rows: z.array(
          z.object({
            studentId: z.string(),
            marksObtained: z.number().int().min(0).nullable(),
            isAbsent: z.boolean(),
          }),
        ),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertCan(context.userId, data.institutionId, "exams", "edit");
    const sql = await db();
    const exam = await sql<{ max_marks: number }>`
      select max_marks from exams where id = ${data.examId} and institution_id = ${data.institutionId}
    `;
    if (!exam[0]) throw new Error("Exam not found.");
    for (const row of data.rows) {
      if (!row.isAbsent && row.marksObtained != null && row.marksObtained > exam[0].max_marks) {
        throw new Error("Marks cannot exceed the maximum.");
      }
      const obtained = row.isAbsent ? null : row.marksObtained;
      await sql`
        insert into marks (id, exam_id, student_id, marks_obtained, is_absent)
        values (${id()}, ${data.examId}, ${row.studentId}, ${obtained}, ${row.isAbsent})
        on conflict (exam_id, student_id) do update
        set marks_obtained = excluded.marks_obtained, is_absent = excluded.is_absent
      `;
    }
    return { ok: true };
  });

export const listFees = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator((input: unknown) => inst.parse(input))
  .handler(async ({ data, context }) => {
    await assertCan(context.userId, data.institutionId, "fees", "view");
    const sql = await db();
    const structures = await sql<{
      id: string;
      fee_head: string;
      installment_no: number;
      due_date: string;
      amount: number;
      class_id: string;
      class_name: string;
    }>`
      select fs.id, fs.fee_head, fs.installment_no, fs.due_date, fs.amount, fs.class_id, c.class_name
      from fee_structures fs join classes c on c.id = fs.class_id
      where fs.institution_id = ${data.institutionId}
      order by c.class_name, fs.installment_no
    `;
    const receipts = await sql<{
      id: string;
      amount_paid: number;
      pay_mode: string;
      ref_no: string;
      created_at: string;
      full_name: string;
      gr_no: string;
      fee_head: string;
    }>`
      select r.id, r.amount_paid, r.pay_mode, r.ref_no, r.created_at, s.full_name, s.gr_no, fs.fee_head
      from fee_receipts r
      join students s on s.id = r.student_id
      join fee_structures fs on fs.id = r.fee_structure_id
      where r.institution_id = ${data.institutionId}
      order by r.created_at desc
      limit 40
    `;
    return { structures, receipts };
  });

export const saveFeeStructure = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) =>
    inst
      .extend({
        classId: z.string().min(1),
        feeHead: z.string().trim().min(2),
        installmentNo: z.number().int().positive(),
        dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        amount: z.number().int().min(0),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertCan(context.userId, data.institutionId, "fees", "add");
    const sql = await db();
    await sql`
      insert into fee_structures
        (id, institution_id, class_id, fee_head, installment_no, due_date, amount)
      values
        (${id()}, ${data.institutionId}, ${data.classId}, ${data.feeHead}, ${data.installmentNo},
         ${data.dueDate}, ${data.amount})
    `;
    return { ok: true };
  });

export const studentDues = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator((input: unknown) => inst.extend({ studentId: z.string().min(1) }).parse(input))
  .handler(async ({ data, context }) => {
    await assertCan(context.userId, data.institutionId, "fees", "view");
    const sql = await db();
    return sql<{ id: string; fee_head: string; installment_no: number; due_date: string; amount: number; paid: number }>`
      select fs.id, fs.fee_head, fs.installment_no, fs.due_date, fs.amount,
             coalesce(sum(r.amount_paid), 0) as paid
      from students s
      join divisions d on d.id = s.division_id
      join fee_structures fs on fs.class_id = d.class_id
      left join fee_receipts r on r.fee_structure_id = fs.id and r.student_id = s.id
      where s.id = ${data.studentId} and s.institution_id = ${data.institutionId}
      group by fs.id
      order by fs.due_date, fs.installment_no
    `;
  });

export const collectFee = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) =>
    inst
      .extend({
        studentId: z.string().min(1),
        feeStructureId: z.string().min(1),
        amountPaid: z.number().int().positive(),
        payMode: z.enum(["Cash", "UPI", "Bank", "Cheque"]),
        refNo: z.string().default(""),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const member = await assertCan(context.userId, data.institutionId, "fees", "add");
    if (data.payMode !== "Cash" && !data.refNo.trim()) {
      throw new Error("Reference number is required except for cash.");
    }
    const sql = await db();
    const due = await sql<{ amount: number; paid: number }>`
      select fs.amount, coalesce(sum(r.amount_paid), 0) as paid
      from fee_structures fs
      left join fee_receipts r on r.fee_structure_id = fs.id and r.student_id = ${data.studentId}
      where fs.id = ${data.feeStructureId} and fs.institution_id = ${data.institutionId}
      group by fs.amount
    `;
    if (!due[0]) throw new Error("Fee head not found.");
    const pending = Number(due[0].amount) - Number(due[0].paid);
    if (data.amountPaid > pending) throw new Error("Amount is more than the due.");
    const receiptId = id();
    await sql`
      insert into fee_receipts
        (id, institution_id, student_id, fee_structure_id, amount_paid, pay_mode, ref_no, created_by)
      values
        (${receiptId}, ${data.institutionId}, ${data.studentId}, ${data.feeStructureId},
         ${data.amountPaid}, ${data.payMode}, ${data.refNo}, ${member.id})
    `;
    return { receiptId };
  });
