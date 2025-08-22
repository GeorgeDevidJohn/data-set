export interface User {
  id: string;
  username: string;
  password: string;
  name: string;
  role: 'admin' | 'employee';
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomForm {
  id: string;
  title: string;
  description: string | null;
  category_id: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  assignedEmployees?: string[]; // Optional for display purposes
}

export interface FormField {
  id: string;
  form_id: string;
  label: string;
  field_type: 'text' | 'dropdown' | 'date' | 'number';
  required: boolean;
  placeholder: string | null;
  options: string[] | null;
  display_order: number;
  created_at: string;
}

export interface FormAssignment {
  id: string;
  form_id: string;
  user_id: string;
  assigned_at: string;
}

export interface FormSubmission {
  id: string;
  form_id: string;
  submitted_by: string;
  submitted_at: string;
  updated_at: string;
}

export interface SubmissionData {
  id: string;
  submission_id: string;
  field_id: string;
  field_value: string | null;
  created_at: string;
}

// Extended interfaces for easier use in components
export interface FormWithFields extends CustomForm {
  fields: FormField[];
  category: Category;
}

export interface FormWithAssignments extends CustomForm {
  fields: FormField[];
  category: Category;
  assigned_users: User[];
}

export interface SubmissionWithData extends FormSubmission {
  form: CustomForm;
  submitted_by_user: User;
  data: Record<string, string | number | undefined>;
}
