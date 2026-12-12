-- EduManage Phase 1. Rows are reached only through a membership for the signed-in user.

create table if not exists institutions (
  id text primary key,
  name text not null,
  type text not null,
  reg_code text not null default '',
  board text not null,
  address text not null,
  phone text not null,
  created_by text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists institutions_reg_uq
  on institutions (reg_code) where reg_code <> '';

create table if not exists memberships (
  id text primary key,
  institution_id text not null references institutions (id) on delete cascade,
  user_id text,
  full_name text not null,
  phone text not null,
  email text not null default '',
  role text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create unique index if not exists memberships_user_uq
  on memberships (institution_id, user_id) where user_id is not null;

create unique index if not exists memberships_phone_uq
  on memberships (institution_id, phone);

create index if not exists memberships_user_idx on memberships (user_id);

create table if not exists branches (
  id text primary key,
  institution_id text not null references institutions (id) on delete cascade,
  name text not null,
  address text not null default '',
  phone text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists academic_years (
  id text primary key,
  institution_id text not null references institutions (id) on delete cascade,
  year_name text not null,
  is_current boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists classes (
  id text primary key,
  institution_id text not null references institutions (id) on delete cascade,
  class_name text not null,
  created_at timestamptz not null default now(),
  unique (institution_id, class_name)
);

create table if not exists divisions (
  id text primary key,
  class_id text not null references classes (id) on delete cascade,
  institution_id text not null references institutions (id) on delete cascade,
  division text not null,
  created_at timestamptz not null default now(),
  unique (class_id, division)
);

create table if not exists role_permissions (
  institution_id text not null references institutions (id) on delete cascade,
  role text not null,
  module text not null,
  can_view boolean not null default false,
  can_add boolean not null default false,
  can_edit boolean not null default false,
  can_delete boolean not null default false,
  primary key (institution_id, role, module)
);

create table if not exists admissions (
  id text primary key,
  institution_id text not null references institutions (id) on delete cascade,
  applicant_name text not null,
  dob date not null,
  class_id text not null references classes (id),
  guardian_phone text not null,
  admission_type text not null,
  category text not null default '',
  previous_school text not null default '',
  tc_status text not null default '',
  status text not null,
  created_by text not null,
  created_at timestamptz not null default now()
);

create table if not exists students (
  id text primary key,
  institution_id text not null references institutions (id) on delete cascade,
  gr_no text not null,
  full_name text not null,
  gender text not null,
  dob date not null,
  aadhaar_last4 text not null default '',
  pen_no text not null default '',
  apaar_id text not null default '',
  division_id text not null references divisions (id),
  roll_no integer,
  guardian_name text not null,
  guardian_phone text not null,
  created_by text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (institution_id, gr_no)
);

create unique index if not exists students_roll_uq
  on students (division_id, roll_no) where roll_no is not null;

create unique index if not exists students_pen_uq
  on students (institution_id, pen_no) where pen_no <> '';

create unique index if not exists students_apaar_uq
  on students (institution_id, apaar_id) where apaar_id <> '';

create table if not exists student_attendance (
  id text primary key,
  institution_id text not null references institutions (id) on delete cascade,
  student_id text not null references students (id) on delete cascade,
  division_id text not null,
  att_date date not null,
  period_no integer not null default 0,
  status text not null,
  remark text not null default '',
  created_by text not null,
  unique (student_id, att_date, period_no)
);

create table if not exists exams (
  id text primary key,
  institution_id text not null references institutions (id) on delete cascade,
  name text not null,
  class_id text not null references classes (id),
  subject_name text not null,
  exam_date date not null,
  max_marks integer not null,
  pass_marks integer not null,
  created_by text not null,
  created_at timestamptz not null default now(),
  check (max_marks > 0),
  check (pass_marks >= 0 and pass_marks <= max_marks)
);

create table if not exists marks (
  id text primary key,
  exam_id text not null references exams (id) on delete cascade,
  student_id text not null references students (id) on delete cascade,
  marks_obtained integer,
  is_absent boolean not null default false,
  unique (exam_id, student_id),
  check (marks_obtained is null or marks_obtained >= 0)
);

create table if not exists fee_structures (
  id text primary key,
  institution_id text not null references institutions (id) on delete cascade,
  class_id text not null references classes (id),
  fee_head text not null,
  installment_no integer not null,
  due_date date not null,
  amount integer not null,
  unique (class_id, fee_head, installment_no),
  check (amount >= 0),
  check (installment_no > 0)
);

create table if not exists fee_receipts (
  id text primary key,
  institution_id text not null references institutions (id) on delete cascade,
  student_id text not null references students (id),
  fee_structure_id text not null references fee_structures (id),
  amount_paid integer not null,
  pay_mode text not null,
  ref_no text not null default '',
  created_by text not null,
  created_at timestamptz not null default now(),
  check (amount_paid > 0)
);
