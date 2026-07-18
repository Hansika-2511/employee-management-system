const phoneRegex = /^[+]?[\d\s().-]{7,20}$/;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type EmployeeFormValues = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  designation: string;
  joiningDate: string;
  salary: string;
  profileImage: string;
};

export type FieldErrors = Partial<Record<keyof EmployeeFormValues, string>>;

export function validateEmployeeForm(values: EmployeeFormValues): FieldErrors {
  const errors: FieldErrors = {};
  if (!values.firstName.trim()) errors.firstName = "First name is required";
  if (!values.lastName.trim()) errors.lastName = "Last name is required";
  if (!values.email.trim()) errors.email = "Email is required";
  else if (!emailRegex.test(values.email.trim())) errors.email = "Enter a valid email";
  if (values.phone.trim() && !phoneRegex.test(values.phone.trim())) {
    errors.phone = "Enter a valid phone number";
  }
  if (!values.designation.trim()) errors.designation = "Designation is required";
  if (!values.joiningDate) errors.joiningDate = "Joining date is required";
  if (values.salary.trim()) {
    const salary = Number(values.salary);
    if (Number.isNaN(salary) || salary < 0) {
      errors.salary = "Salary must be a non-negative number";
    }
  }
  if (values.profileImage.trim()) {
    try {
      // eslint-disable-next-line no-new
      new URL(values.profileImage.trim());
    } catch {
      errors.profileImage = "Profile image must be a valid URL";
    }
  }
  return errors;
}

export function hasFieldErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0;
}
