import { z } from "zod";

const roleEnum = z.enum(["SUPER_ADMIN", "HR_MANAGER", "EMPLOYEE"]);
const statusEnum = z.enum(["ACTIVE", "INACTIVE"]);
const phoneRegex = /^[+]?[\d\s().-]{7,20}$/;

export const listEmployeesQuerySchema = z.object({
  q: z.string().optional().default(""),
  departmentId: z.string().optional(),
  role: roleEnum.optional(),
  status: statusEnum.optional(),
  sortBy: z.enum(["name", "joiningDate", "employeeCode"]).optional().default("name"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("asc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(10),
  includeDeleted: z
    .union([z.literal("true"), z.literal("false")])
    .optional()
    .transform((v) => v === "true"),
});

export const createEmployeeSchema = z.object({
  employeeCode: z.string().trim().min(1).max(40).optional(),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.string().email().transform((v) => v.toLowerCase().trim()),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Invalid phone number")
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
  departmentId: z.string().optional().nullable(),
  designation: z.string().trim().min(1).max(120),
  salary: z.number().nonnegative().optional().nullable(),
  joiningDate: z.string().min(1),
  status: statusEnum.optional().default("ACTIVE"),
  role: roleEnum.optional().default("EMPLOYEE"),
  managerId: z.string().optional().nullable(),
  profileImage: z
    .string()
    .url()
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
  password: z.string().min(6).optional(),
});

export const updateEmployeeSchema = createEmployeeSchema.partial();

export const selfUpdateSchema = z.object({
  firstName: z.string().trim().min(1).max(80).optional(),
  lastName: z.string().trim().min(1).max(80).optional(),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Invalid phone number")
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
  profileImage: z
    .string()
    .url()
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
});

export const employeeIdParamsSchema = z.object({ id: z.string().min(1) });

export const assignManagerSchema = z.object({
  managerId: z.string().min(1).nullable(),
});

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
export type SelfUpdateInput = z.infer<typeof selfUpdateSchema>;
export type ListEmployeesQuery = z.infer<typeof listEmployeesQuerySchema>;
