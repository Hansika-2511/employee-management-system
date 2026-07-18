import { departmentRepository } from "../repositories/department.repository";
import type { CreateDepartmentInput } from "../validators/department.schema";

export const departmentService = {
  list() {
    return departmentRepository.list();
  },

  create(input: CreateDepartmentInput) {
    return departmentRepository.create({
      name: input.name,
      description: input.description ?? null,
    });
  },
};
