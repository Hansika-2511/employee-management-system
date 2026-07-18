import { PrismaClient, type EmploymentStatus, type Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const DEMO_PASSWORD = "password123";

async function main(): Promise<void> {
  console.log("Seeding EMS database...");

  await prisma.tokenDenylist.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.department.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  const [engineering, people, sales, finance] = await Promise.all([
    prisma.department.create({
      data: { name: "Engineering", description: "Product engineering and platform" },
    }),
    prisma.department.create({
      data: { name: "People & Culture", description: "HR, recruiting, and employee experience" },
    }),
    prisma.department.create({
      data: { name: "Sales", description: "Revenue and customer success" },
    }),
    prisma.department.create({
      data: { name: "Finance", description: "Accounting, FP&A, and payroll" },
    }),
  ]);

  async function createStaff(opts: {
    email: string;
    role: Role;
    code: string;
    first: string;
    last: string;
    designation: string;
    deptId: string;
    managerId?: string;
    salary: number;
    status?: EmploymentStatus;
    color: string;
    phone?: string;
  }) {
    const user = await prisma.user.create({
      data: { email: opts.email, passwordHash, role: opts.role },
    });
    return prisma.employee.create({
      data: {
        employeeCode: opts.code,
        firstName: opts.first,
        lastName: opts.last,
        email: opts.email,
        phone: opts.phone ?? null,
        designation: opts.designation,
        status: opts.status ?? "ACTIVE",
        joiningDate: new Date("2020-01-15"),
        salary: opts.salary,
        avatarColor: opts.color,
        profileImage: null,
        departmentId: opts.deptId,
        managerId: opts.managerId,
        userId: user.id,
      },
    });
  }

  const ceo = await createStaff({
    email: "admin@ems.local",
    role: "SUPER_ADMIN",
    code: "EMP-001",
    first: "Ava",
    last: "Chen",
    designation: "Chief Executive Officer",
    deptId: people.id,
    salary: 240000,
    color: "#4f46e5",
    phone: "+1-555-0101",
  });

  const hr = await createStaff({
    email: "hr@ems.local",
    role: "HR_MANAGER",
    code: "EMP-002",
    first: "Jordan",
    last: "Blake",
    designation: "Head of People",
    deptId: people.id,
    managerId: ceo.id,
    salary: 145000,
    color: "#7c3aed",
    phone: "+1-555-0102",
  });

  const engDir = await createStaff({
    email: "manager@ems.local",
    role: "HR_MANAGER",
    code: "EMP-003",
    first: "Marcus",
    last: "Rivera",
    designation: "Director of Engineering",
    deptId: engineering.id,
    managerId: ceo.id,
    salary: 185000,
    color: "#0d9488",
    phone: "+1-555-0103",
  });

  await createStaff({
    email: "employee@ems.local",
    role: "EMPLOYEE",
    code: "EMP-004",
    first: "Elena",
    last: "Volkov",
    designation: "Senior Software Engineer",
    deptId: engineering.id,
    managerId: engDir.id,
    salary: 145000,
    color: "#0891b2",
    phone: "+1-555-0104",
  });

  await createStaff({
    email: "noah.patel@ems.local",
    role: "EMPLOYEE",
    code: "EMP-005",
    first: "Noah",
    last: "Patel",
    designation: "Frontend Engineer",
    deptId: engineering.id,
    managerId: engDir.id,
    salary: 118000,
    color: "#16a34a",
  });

  await createStaff({
    email: "maya.santos@ems.local",
    role: "EMPLOYEE",
    code: "EMP-006",
    first: "Maya",
    last: "Santos",
    designation: "Backend Engineer",
    deptId: engineering.id,
    managerId: engDir.id,
    salary: 125000,
    color: "#ea580c",
    status: "INACTIVE",
  });

  await createStaff({
    email: "priya.nair@ems.local",
    role: "EMPLOYEE",
    code: "EMP-007",
    first: "Priya",
    last: "Nair",
    designation: "VP of Sales",
    deptId: sales.id,
    managerId: ceo.id,
    salary: 175000,
    color: "#db2777",
  });

  await createStaff({
    email: "sam.okoye@ems.local",
    role: "EMPLOYEE",
    code: "EMP-008",
    first: "Sam",
    last: "Okoye",
    designation: "Chief Financial Officer",
    deptId: finance.id,
    managerId: ceo.id,
    salary: 210000,
    color: "#ca8a04",
  });

  // keep hr variable used for hierarchy context
  void hr;

  console.log("Seed complete.");
  console.log("Demo accounts (password: password123):");
  console.log("  admin@ems.local     → SUPER_ADMIN");
  console.log("  hr@ems.local        → HR_MANAGER");
  console.log("  manager@ems.local   → HR_MANAGER");
  console.log("  employee@ems.local  → EMPLOYEE");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
