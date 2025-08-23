import { supabase } from './supabase'
import { 
  User, 
  Category, 
  CustomForm, 
  FormField, 
  FormSubmission, 
  FormWithFields,
  SubmissionWithData
} from '@/types/database'

// Authentication services
export const authService = {
  async signIn(username: string, password: string) {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('username', username)
      .eq('password', password)
      .single()
    
    if (error) throw error
    return data as User
  },

  async getUserById(id: string) {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .single()
    
    if (error) throw error
    return data as User
  }
}

// Category services
export const categoryService = {
  async getAll() {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('name')
    
    if (error) throw error
    return data as Category[]
  },

  async create(category: Omit<Category, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase
      .from('categories')
      .insert(category)
      .select()
      .single()
    
    if (error) throw error
    return data as Category
  },

  async update(id: string, updates: Partial<Category>) {
    const { data, error } = await supabase
      .from('categories')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    return data as Category
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)
    
    if (error) throw error
  }
}

// Form services
export const formService = {
  async getAll() {
    const { data, error } = await supabase
      .from('custom_forms')
      .select(`
        *,
        category:categories(*),
        fields:form_fields(*),
        assignments:form_assignments(
          user:users(id, name)
        )
      `)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
    
    if (error) throw error
    
    // Transform the data to include assignedEmployees array
    const formsWithAssignments = data.map((form: { 
      id: string; 
      title: string; 
      description: string | null; 
      category_id: string; 
      is_active: boolean; 
      created_at: string; 
      updated_at: string; 
      assignments?: { user: { id: string; name: string } }[] 
    }) => ({
      ...form,
      assignedEmployees: form.assignments?.map((assignment: { user: { id: string; name: string } }) => assignment.user.id) || []
    }))
    
    return formsWithAssignments as unknown as FormWithFields[]
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('custom_forms')
      .select(`
        *,
        category:categories(*),
        fields:form_fields(*)
      `)
      .eq('id', id)
      .eq('is_active', true)
      .single()
    
    if (error) throw error
    return data as FormWithFields
  },

  async getAssignedToUser(userId: string) {
    const { data, error } = await supabase
      .from('form_assignments')
      .select(`
        form:custom_forms(
          *,
          category:categories(*),
          fields:form_fields(*)
        )
      `)
      .eq('user_id', userId)
      .eq('form.is_active', true)
    
    if (error) throw error
    return data.map(item => item.form) as unknown as FormWithFields[]
  },

  async create(form: Omit<CustomForm, 'id' | 'created_at' | 'updated_at'>, fields: Omit<FormField, 'id' | 'form_id' | 'created_at'>[], assignedUsers: string[]) {
    // Start a transaction
    const { data: formData, error: formError } = await supabase
      .from('custom_forms')
      .insert(form)
      .select()
      .single()
    
    if (formError) throw formError

    // Insert form fields
    const fieldsWithFormId = fields.map(field => ({
      ...field,
      form_id: formData.id
    }))

    const { error: fieldsError } = await supabase
      .from('form_fields')
      .insert(fieldsWithFormId)
    
    if (fieldsError) throw fieldsError

    // Insert form assignments
    const assignments = assignedUsers.map(userId => ({
      form_id: formData.id,
      user_id: userId
    }))

    const { error: assignmentError } = await supabase
      .from('form_assignments')
      .insert(assignments)
    
    if (assignmentError) throw assignmentError

    return formData as CustomForm
  },

  async update(id: string, updates: Partial<CustomForm>, fields?: Omit<FormField, 'id' | 'form_id' | 'created_at'>[], assignedUsers?: string[]) {
    const { data, error } = await supabase
      .from('custom_forms')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error

    // Update fields if provided
    if (fields) {
      // Delete existing fields
      await supabase
        .from('form_fields')
        .delete()
        .eq('form_id', id)

      // Insert new fields
      const fieldsWithFormId = fields.map(field => ({
        ...field,
        form_id: id
      }))

      const { error: fieldsError } = await supabase
        .from('form_fields')
        .insert(fieldsWithFormId)
      
      if (fieldsError) throw fieldsError
    }

    // Update assignments if provided
    if (assignedUsers) {
      // Delete existing assignments
      await supabase
        .from('form_assignments')
        .delete()
        .eq('form_id', id)

      // Insert new assignments
      const assignments = assignedUsers.map(userId => ({
        form_id: id,
        user_id: userId
      }))

      const { error: assignmentError } = await supabase
        .from('form_assignments')
        .insert(assignments)
      
      if (assignmentError) throw assignmentError
    }

    return data as CustomForm
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('custom_forms')
      .update({ is_active: false })
      .eq('id', id)
    
    if (error) throw error
  }
}

// Submission services
export const submissionService = {
  async create(formId: string, userId: string, data: Record<string, string | number | undefined>) {
    // Create submission
    const { data: submission, error: submissionError } = await supabase
      .from('form_submissions')
      .insert({
        form_id: formId,
        submitted_by: userId
      })
      .select()
      .single()
    
    if (submissionError) throw submissionError

    // Get form fields to map data
    const { data: fields, error: fieldsError } = await supabase
      .from('form_fields')
      .select('id, label')
      .eq('form_id', formId)
    
    if (fieldsError) throw fieldsError

    // Insert submission data
    const submissionData = fields.map(field => ({
      submission_id: submission.id,
      field_id: field.id,
      field_value: data[field.label]?.toString() || null
    }))

    const { error: dataError } = await supabase
      .from('submission_data')
      .insert(submissionData)
    
    if (dataError) throw dataError

    return submission as FormSubmission
  },

  async getByForm(formId: string) {
    const { data, error } = await supabase
      .from('form_submissions')
      .select(`
        *,
        form:custom_forms(*),
        submitted_by_user:users(id, name, username),
        data:submission_data(
          field_value,
          field:form_fields(label)
        )
      `)
      .eq('form_id', formId)
      .order('submitted_at', { ascending: false })
    
    if (error) throw error

    // Transform data to match SubmissionWithData interface
    return data.map(submission => {
      const data: Record<string, string | number | undefined> = {}
      submission.data.forEach((item: { field: { label: string }; field_value: string | null }) => {
        data[item.field.label] = item.field_value || undefined
      })

      return {
        ...submission,
        data
      }
    }) as SubmissionWithData[]
  },

  async getByUser(userId: string, formId?: string) {
    let query = supabase
      .from('form_submissions')
      .select(`
        *,
        form:custom_forms(*),
        data:submission_data(
          field_value,
          field:form_fields(label)
        )
      `)
      .eq('submitted_by', userId)
      .order('submitted_at', { ascending: false })

    if (formId) {
      query = query.eq('form_id', formId)
    }

    const { data, error } = await query
    
    if (error) throw error

    // Transform data to match SubmissionWithData interface
    return data.map(submission => {
      const data: Record<string, string | number | undefined> = {}
      submission.data.forEach((item: { field: { label: string }; field_value: string | null }) => {
        data[item.field.label] = item.field_value || undefined
      })

      return {
        ...submission,
        data
      }
    }) as SubmissionWithData[]
  },

  async update(submissionId: string, data: Record<string, string | number | undefined>) {
    // Get form fields to map data
    const { data: fields, error: fieldsError } = await supabase
      .from('form_submissions')
      .select(`
        form_id,
        form:custom_forms(
          fields:form_fields(id, label)
        )
      `)
      .eq('id', submissionId)
      .single()
    
    if (fieldsError) throw fieldsError

    // Update submission timestamp
    const { error: submissionError } = await supabase
      .from('form_submissions')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', submissionId)
    
    if (submissionError) throw submissionError

    // Update submission data
    const formFields = (fields as unknown as { form: { fields: { id: string; label: string }[] } }).form.fields;
    const submissionData = formFields.map((field: { id: string; label: string }) => ({
      submission_id: submissionId,
      field_id: field.id,
      field_value: data[field.label]?.toString() || null
    }))

    // Delete existing data
    await supabase
      .from('submission_data')
      .delete()
      .eq('submission_id', submissionId)

    // Insert new data
    const { error: dataError } = await supabase
      .from('submission_data')
      .insert(submissionData)
    
    if (dataError) throw dataError

    return { success: true }
  },

  async delete(submissionId: string) {
    const { error } = await supabase
      .from('form_submissions')
      .delete()
      .eq('id', submissionId)
    
    if (error) throw error
  }
}

// User services
export const userService = {
  async getAll() {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('name')
    
    if (error) throw error
    return data as User[]
  },

  async create(user: Omit<User, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase
      .from('users')
      .insert(user)
      .select()
      .single()
    
    if (error) throw error
    return data as User
  },

  async update(id: string, updates: Partial<User>) {
    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    return data as User
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('users')
      .delete()
      .eq('id', id)
    
    if (error) throw error
  }
}
