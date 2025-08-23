'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { 
  categoryService, 
  userService, 
  formService 
} from "@/lib/supabase-services";
import { 
  Category, 
  User, 
  CustomForm
} from "@/types/database";
import { supabase } from "@/lib/supabase";

interface FormFieldInput {
  id: string;
  label: string;
  type: 'text' | 'dropdown' | 'date' | 'number';
  required: boolean;
  options?: string[];
  placeholder?: string;
}

export default function AdminDashboard() {
  const router = useRouter();
  const { logout, user, isLoading: authLoading } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [employees, setEmployees] = useState<User[]>([]);
  const [customForms, setCustomForms] = useState<CustomForm[]>([]);
  
  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [showAddFormModal, setShowAddFormModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<User | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingForm, setEditingForm] = useState<CustomForm | null>(null);
  const [editingFormHasSubmissions, setEditingFormHasSubmissions] = useState(false);
  
  // Form states
  const [newEmployee, setNewEmployee] = useState({ name: '', username: '', password: '' });
  const [newCategory, setNewCategory] = useState({ name: '', description: '' });
  const [newForm, setNewForm] = useState({ 
    title: '', 
    description: '', 
    categoryId: '', 
    assignedEmployees: [] as string[] 
  });
  const [currentField, setCurrentField] = useState<FormFieldInput>({
    id: '',
    label: '',
    type: 'text',
    required: false,
    placeholder: ''
  });
  const [formFields, setFormFields] = useState<FormFieldInput[]>([]);

  // Loading states
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // Wait for authentication to be fully loaded
    if (user === null && !authLoading) {
      router.push('/');
      return;
    }
    
    // Only load data if user is admin and authentication is loaded
    if (user?.role === 'admin') {
      loadData();
    }
  }, [user, authLoading, router]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [categoriesData, employeesData, formsData] = await Promise.all([
        categoryService.getAll(),
        userService.getAll(),
        formService.getAll()
      ]);
      
      // For each form, fetch the assigned employees
      const formsWithAssignments = await Promise.all(
        formsData.map(async (form) => {
          try {
            // Get form assignments for this form
            const { data: assignments } = await supabase
              .from('form_assignments')
              .select('user_id')
              .eq('form_id', form.id);
            
            return {
              ...form,
              assignedEmployees: assignments?.map((a: { user_id: string }) => a.user_id) || []
            };
          } catch (error) {
            console.error(`Error loading assignments for form ${form.id}:`, error);
            return {
              ...form,
              assignedEmployees: []
            };
          }
        })
      );
      
      setCategories(categoriesData);
      setEmployees(employeesData.filter(u => u.role === 'employee'));
      setCustomForms(formsWithAssignments);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  // Employee management
  const handleAddEmployee = async () => {
    if (!newEmployee.name || !newEmployee.username || !newEmployee.password) {
      alert('Please fill in all fields');
      return;
    }

    try {
      setIsSubmitting(true);
      await userService.create({
        ...newEmployee,
        role: 'employee'
      });
      
      setNewEmployee({ name: '', username: '', password: '' });
      setShowAddModal(false);
      await loadData();
      alert('Employee added successfully!');
    } catch (error) {
      console.error('Error adding employee:', error);
      alert('Error adding employee. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditEmployee = async () => {
    if (!editingEmployee) return;

    try {
      setIsSubmitting(true);
      await userService.update(editingEmployee.id, {
        name: editingEmployee.name,
        username: editingEmployee.username,
        password: editingEmployee.password,
        updated_at: new Date().toISOString()
      });
      
      setEditingEmployee(null);
      await loadData();
      alert('Employee updated successfully!');
    } catch (error) {
      console.error('Error updating employee:', error);
      alert('Error updating employee. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteEmployee = async (employeeId: string) => {
    if (!window.confirm('Are you sure you want to delete this employee?')) return;

    try {
      await userService.delete(employeeId);
      await loadData();
      alert('Employee deleted successfully!');
    } catch (error) {
      console.error('Error deleting employee:', error);
      alert('Error deleting employee. Please try again.');
    }
  };

  // Category management
  const handleAddCategory = async () => {
    if (!newCategory.name) {
      alert('Please enter a category name');
      return;
    }

    try {
      setIsSubmitting(true);
      await categoryService.create({
        ...newCategory
      });
      
      setNewCategory({ name: '', description: '' });
      setShowAddCategoryModal(false);
      await loadData();
      alert('Category added successfully!');
    } catch (error) {
      console.error('Error adding category:', error);
      alert('Error adding category. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditCategory = async () => {
    if (!editingCategory) return;

    try {
      setIsSubmitting(true);
      await categoryService.update(editingCategory.id, {
        name: editingCategory.name,
        description: editingCategory.description,
        updated_at: new Date().toISOString()
      });
      
      setEditingCategory(null);
      await loadData();
      alert('Category updated successfully!');
    } catch (error) {
      console.error('Error updating category:', error);
      alert('Error updating category. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCategory = async (categoryId: string) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;

    try {
      await categoryService.delete(categoryId);
      await loadData();
      alert('Category deleted successfully!');
    } catch (error) {
      console.error('Error deleting category:', error);
      alert('Error deleting category. Please try again.');
    }
  };

  // Form management
  const handleAddForm = async () => {
    if (!newForm.title || !newForm.categoryId || formFields.length === 0) {
      alert('Please fill in all required fields and add at least one form field');
      return;
    }

    try {
      setIsSubmitting(true);
      await formService.create(
        {
          title: newForm.title,
          description: newForm.description,
          category_id: newForm.categoryId,
          is_active: true
        },
        formFields.map(field => ({
          label: field.label,
          field_type: field.type,
          required: field.required,
          placeholder: field.placeholder || null,
          options: field.options || null,
          display_order: 0
        })),
        newForm.assignedEmployees
      );
      
      setNewForm({ title: '', description: '', categoryId: '', assignedEmployees: [] });
      setFormFields([]);
      setShowAddFormModal(false);
      await loadData();
      alert('Form created successfully!');
    } catch (error) {
      console.error('Error creating form:', error);
      alert('Error creating form. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditForm = async () => {
    if (!editingForm) return;

    if (!editingForm.title || !editingForm.category_id || formFields.length === 0) {
      alert('Please fill in all required fields and add at least one form field');
      return;
    }

    try {
      setIsSubmitting(true);
      await formService.update(
        editingForm.id,
        {
          title: editingForm.title,
          description: editingForm.description,
          category_id: editingForm.category_id,
          updated_at: new Date().toISOString()
        },
        formFields.map(field => ({
          label: field.label,
          field_type: field.type,
          required: field.required,
          placeholder: field.placeholder || null,
          options: field.options || null,
          display_order: 0
        })),
        editingForm.assignedEmployees || []
      );
      
      setEditingForm(null);
      setFormFields([]);
      setNewForm({ title: '', description: '', categoryId: '', assignedEmployees: [] });
      setShowAddFormModal(false);
      await loadData();
      alert('Form updated successfully!');
    } catch (error) {
      console.error('Error updating form:', error);
      alert('Error updating form. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteForm = async (formId: string) => {
    if (!window.confirm('Are you sure you want to delete this form?')) return;

    try {
      await formService.delete(formId);
      await loadData();
      alert('Form deleted successfully!');
    } catch (error) {
      console.error('Error deleting form:', error);
      alert('Error deleting form. Please try again.');
    }
  };

  const addFieldToForm = () => {
    if (!currentField.label || !currentField.type) {
      alert('Please fill in field label and type');
      return;
    }

    const fieldId = Date.now().toString();
    setFormFields([...formFields, { ...currentField, id: fieldId }]);
    setCurrentField({ id: '', label: '', type: 'text', required: false, placeholder: '' });
  };

  const removeFieldFromForm = (fieldId: string) => {
    setFormFields(formFields.filter(field => field.id !== fieldId));
  };

  const getCategoryName = (categoryId: string) => {
    const category = categories.find(c => c.id === categoryId);
    return category ? category.name : 'Unknown';
  };

  const getEmployeeNames = (employeeIds: string[]) => {
    return employeeIds
      .map(id => employees.find(e => e.id === id)?.name)
      .filter(Boolean)
      .join(', ');
  };

  const checkFormHasSubmissions = async (formId: string) => {
    try {
      const { count } = await supabase
        .from('form_submissions')
        .select('*', { count: 'exact', head: true })
        .eq('form_id', formId);
      
      return (count || 0) > 0;
    } catch (error) {
      console.error('Error checking form submissions:', error);
      return false;
    }
  };

  // Show loading while authentication is being checked or data is loading
  if (authLoading || isLoading || user === undefined) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Loading...</div>
          <p className="text-slate-600 dark:text-slate-400">Please wait while we load your dashboard.</p>
        </div>
      </div>
    );
  }

  // Check if user is not authenticated or not admin
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Not Authenticated</div>
          <p className="text-slate-600 dark:text-slate-400">Please log in to access this page.</p>
          <Button onClick={() => router.push('/')} className="mt-4">Go to Login</Button>
        </div>
      </div>
    );
  }

  if (user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Access Denied</div>
          <p className="text-slate-600 dark:text-slate-400">You don&apos;t have permission to access this page.</p>
          <Button onClick={() => router.push('/')} className="mt-4">Go to Login</Button>
        </div>
      </div>
    );
  }

  const stats = [
    { title: 'Total Employees', value: employees.length, change: '+12%', changeType: 'positive' },
    { title: 'Total Categories', value: categories.length, change: '+5%', changeType: 'positive' },
    { title: 'Total Forms', value: customForms.length, change: '+8%', changeType: 'positive' }
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      {/* Header */}
      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg"></div>
            <span className="text-xl font-bold text-slate-900 dark:text-white">DataSet Admin</span>
          </div>
          <div className="flex items-center space-x-4">
            <Button variant="outline" onClick={() => router.push('/admin/submissions')}>
              View Submissions
            </Button>
            <Button variant="outline" onClick={handleLogout}>
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
            Welcome back, {user.name}!
          </h1>
          <p className="text-slate-600 dark:text-slate-300">
            Here&apos;s what&apos;s happening with your DataSet application today.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {stats.map((stat, index) => (
            <Card key={index} className="border-0 shadow-sm">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                      {stat.title}
                    </p>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">
                      {stat.value}
                    </p>
                  </div>
                  <div className={`text-sm font-medium ${
                    stat.changeType === 'positive' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {stat.change}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">Quick Actions</h2>
          <div className="flex flex-wrap gap-4">
            <Button onClick={() => setShowAddModal(true)}>
              Add Employee
            </Button>
            <Button onClick={() => setShowAddCategoryModal(true)}>
              Add Category
            </Button>
            <Button onClick={() => setShowAddFormModal(true)}>
              Create New Form
            </Button>
          </div>
        </div>

        {/* Employee Management */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Employee Management</h2>
            <Button onClick={() => setShowAddModal(true)} variant="outline">
              Add Employee
            </Button>
          </div>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                      <th className="text-left p-4 font-medium text-slate-900 dark:text-white">Name</th>
                      <th className="text-left p-4 font-medium text-slate-900 dark:text-white">Username</th>
                      <th className="text-left p-4 font-medium text-slate-900 dark:text-white">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employees.map((employee) => (
                      <tr key={employee.id} className="border-b border-slate-100 dark:border-slate-800">
                        <td className="p-4 text-slate-900 dark:text-white">{employee.name}</td>
                        <td className="p-4 text-slate-600 dark:text-slate-400">{employee.username}</td>
                        <td className="p-4">
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingEmployee(employee);
                                setShowAddModal(true);
                              }}
                            >
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteEmployee(employee.id)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
                              disabled={true}
                            >
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Category Management */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Category Management</h2>
            <Button onClick={() => setShowAddCategoryModal(true)} variant="outline">
              Add Category
            </Button>
          </div>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                      <th className="text-left p-4 font-medium text-slate-900 dark:text-white">Name</th>
                      <th className="text-left p-4 font-medium text-slate-900 dark:text-white">Description</th>
                      <th className="text-left p-4 font-medium text-slate-900 dark:text-white">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((category) => (
                      <tr key={category.id} className="border-b border-slate-100 dark:border-slate-800">
                        <td className="p-4 text-slate-900 dark:text-white">{category.name}</td>
                        <td className="p-4 text-slate-600 dark:text-slate-400">{category.description || 'No description'}</td>
                        <td className="p-4">
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingCategory(category);
                                setShowAddCategoryModal(true);
                              }}
                            >
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteCategory(category.id)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
                              disabled={true}
                            >
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Form Management */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Form Management</h2>
            <div className="flex space-x-2">
              <Button onClick={() => router.push('/admin/submissions')} variant="outline">
                View Submissions
              </Button>
              <Button onClick={() => setShowAddFormModal(true)} variant="outline">
                Create New Form
              </Button>
            </div>
          </div>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                      <th className="text-left p-4 font-medium text-slate-900 dark:text-white">Title</th>
                      <th className="text-left p-4 font-medium text-slate-900 dark:text-white">Category</th>
                      <th className="text-left p-4 font-medium text-slate-900 dark:text-white">Assigned Employees</th>
                      <th className="text-left p-4 font-medium text-slate-900 dark:text-white">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customForms.map((form) => (
                      <tr key={form.id} className="border-b border-slate-100 dark:border-slate-800">
                        <td className="p-4 text-slate-900 dark:text-white">{form.title}</td>
                        <td className="p-4 text-slate-600 dark:text-slate-400">{getCategoryName(form.category_id)}</td>
                        <td className="p-4 text-slate-600 dark:text-slate-400">
                          {getEmployeeNames(form.assignedEmployees || [])}
                        </td>
                        <td className="p-4">
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={async () => {
                                console.log('Editing form:', form);
                                
                                // Check if form has submissions
                                const hasSubmissions = await checkFormHasSubmissions(form.id);
                                setEditingFormHasSubmissions(hasSubmissions);
                                
                                if (hasSubmissions) {
                                  alert('This form has submissions. Form fields cannot be modified to preserve data integrity.');
                                }
                                
                                // Load form fields for editing
                                try {
                                  const formWithFields = await formService.getById(form.id);
                                  console.log('Form with fields loaded:', formWithFields);
                                  
                                  if (formWithFields.fields && formWithFields.fields.length > 0) {
                                    const fieldsForEdit: FormFieldInput[] = formWithFields.fields.map(field => ({
                                      id: field.id,
                                      label: field.label,
                                      type: field.field_type,
                                      required: field.required,
                                      placeholder: field.placeholder || undefined,
                                      options: field.options || undefined
                                    }));
                                    console.log('Fields for edit:', fieldsForEdit);
                                    setFormFields(fieldsForEdit);
                                  } else {
                                    console.log('No fields found for form');
                                    setFormFields([]);
                                  }
                                } catch (error) {
                                  console.error('Error loading form fields:', error);
                                  setFormFields([]);
                                }
                                
                                // Set the editing form with existing data
                                const editingFormData = {
                                  ...form,
                                  assignedEmployees: form.assignedEmployees || []
                                };
                                console.log('Setting editing form:', editingFormData);
                                setEditingForm(editingFormData);
                                
                                // Set the form data for editing
                                const newFormData = {
                                  title: form.title,
                                  description: form.description || '',
                                  categoryId: form.category_id,
                                  assignedEmployees: form.assignedEmployees || []
                                };
                                console.log('Setting new form data:', newFormData);
                                setNewForm(newFormData);
                                
                                // Open the modal
                                setShowAddFormModal(true);
                              }}
                            >
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteForm(form.id)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
                              disabled={true}
                            >
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Employee Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">
              {editingEmployee ? 'Edit Employee' : 'Add New Employee'}
            </h2>
            <div className="space-y-4">
              <div>
                <Label htmlFor="name" className="text-slate-900 dark:text-white">Name</Label>
                <Input
                  id="name"
                  value={editingEmployee ? editingEmployee.name : newEmployee.name}
                  onChange={(e) => editingEmployee 
                    ? setEditingEmployee({...editingEmployee, name: e.target.value})
                    : setNewEmployee({...newEmployee, name: e.target.value})
                  }
                  placeholder="Enter employee name"
                />
              </div>
              <div>
                <Label htmlFor="username" className="text-slate-900 dark:text-white">Username</Label>
                <Input
                  id="username"
                  value={editingEmployee ? editingEmployee.username : newEmployee.username}
                  onChange={(e) => editingEmployee 
                    ? setEditingEmployee({...editingEmployee, username: e.target.value})
                    : setNewEmployee({...newEmployee, username: e.target.value})
                  }
                  placeholder="Enter username"
                />
              </div>
              <div>
                <Label htmlFor="password" className="text-slate-900 dark:text-white">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={editingEmployee ? editingEmployee.password : newEmployee.password}
                  onChange={(e) => editingEmployee 
                    ? setEditingEmployee({...editingEmployee, password: e.target.value})
                    : setNewEmployee({...newEmployee, password: e.target.value})
                  }
                  placeholder="Enter password"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-4 mt-6">
              <Button variant="outline" onClick={() => {
                setShowAddModal(false);
                setEditingEmployee(null);
                setNewEmployee({ name: '', username: '', password: '' });
              }}>
                Cancel
              </Button>
              <Button 
                onClick={editingEmployee ? handleEditEmployee : handleAddEmployee}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Saving...' : (editingEmployee ? 'Update Employee' : 'Add Employee')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Add Category Modal */}
      {showAddCategoryModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">
              {editingCategory ? 'Edit Category' : 'Add New Category'}
            </h2>
            <div className="space-y-4">
              <div>
                <Label htmlFor="categoryName" className="text-slate-900 dark:text-white">Name</Label>
                <Input
                  id="categoryName"
                  value={editingCategory ? editingCategory.name : newCategory.name}
                  onChange={(e) => editingCategory 
                    ? setEditingCategory({...editingCategory, name: e.target.value})
                    : setNewCategory({...newCategory, name: e.target.value})
                  }
                  placeholder="Enter category name"
                />
              </div>
              <div>
                <Label htmlFor="categoryDescription" className="text-slate-900 dark:text-white">Description</Label>
                <Input
                  id="categoryDescription"
                  value={editingCategory ? editingCategory.description || '' : newCategory.description}
                  onChange={(e) => editingCategory 
                    ? setEditingCategory({...editingCategory, description: e.target.value})
                    : setNewCategory({...newCategory, description: e.target.value})
                  }
                  placeholder="Enter category description"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-4 mt-6">
              <Button variant="outline" onClick={() => {
                setShowAddCategoryModal(false);
                setEditingCategory(null);
                setNewCategory({ name: '', description: '' });
              }}>
                Cancel
              </Button>
              <Button 
                onClick={editingCategory ? handleEditCategory : handleAddCategory}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Saving...' : (editingCategory ? 'Update Category' : 'Add Category')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Add Form Modal */}
      {showAddFormModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">
              {editingForm ? 'Edit Form' : 'Create New Form'}
            </h2>
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="formTitle" className="text-slate-900 dark:text-white">Form Title</Label>
                  <Input
                    id="formTitle"
                    value={editingForm ? editingForm.title : newForm.title}
                    onChange={(e) => editingForm 
                      ? setEditingForm({...editingForm, title: e.target.value})
                      : setNewForm({...newForm, title: e.target.value})
                    }
                    placeholder="Enter form title"
                  />
                </div>
                <div>
                  <Label htmlFor="formCategory" className="text-slate-900 dark:text-white">Category</Label>
                  <select
                    id="formCategory"
                    value={editingForm ? editingForm.category_id : newForm.categoryId}
                    onChange={(e) => editingForm 
                      ? setEditingForm({...editingForm, category_id: e.target.value})
                      : setNewForm({...newForm, categoryId: e.target.value})
                    }
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  >
                    <option value="">Select a category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <Label htmlFor="formDescription" className="text-slate-900 dark:text-white">Description</Label>
                <Input
                  id="formDescription"
                  value={editingForm ? editingForm.description || '' : newForm.description}
                  onChange={(e) => editingForm 
                    ? setEditingForm({...editingForm, description: e.target.value})
                    : setNewForm({...newForm, description: e.target.value})
                  }
                  placeholder="Enter form description"
                />
              </div>
              <div>
                <Label className="text-slate-900 dark:text-white">Assigned Employees</Label>
                <div className="mt-2 space-y-2">
                  {employees.map((employee) => (
                    <label key={employee.id} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={editingForm ? editingForm.assignedEmployees?.includes(employee.id) : newForm.assignedEmployees.includes(employee.id)}
                        onChange={() => {
                          if (editingForm) {
                            setEditingForm({
                              ...editingForm,
                              assignedEmployees: editingForm.assignedEmployees?.includes(employee.id) 
                                ? editingForm.assignedEmployees.filter(id => id !== employee.id)
                                : [...editingForm.assignedEmployees || [], employee.id]
                            });
                          } else {
                            setNewForm({
                              ...newForm,
                              assignedEmployees: newForm.assignedEmployees.includes(employee.id)
                                ? newForm.assignedEmployees.filter(id => id !== employee.id)
                                : [...newForm.assignedEmployees, employee.id]
                            });
                          }
                        }}
                        className="rounded border-slate-300"
                      />
                      <span className="text-slate-700 dark:text-slate-300">{employee.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              
              {/* Form Fields Section */}
              <div>
                <Label className="text-slate-900 dark:text-white">Form Fields</Label>
                
                {/* Warning message if form has submissions */}
                {editingForm && editingFormHasSubmissions && (
                  <div className="mt-2 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-md">
                    <div className="flex items-center space-x-2">
                      <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                      </svg>
                      <span className="text-sm text-yellow-800 dark:text-yellow-200 font-medium">
                        Form fields are disabled because this form has submissions. Modifying fields could affect existing data.
                      </span>
                    </div>
                  </div>
                )}
                
                <div className="mt-4 space-y-4">
                  {formFields.length > 0 ? (
                    formFields.map((field) => (
                      <div key={field.id} className="flex items-center space-x-4 p-4 border border-slate-200 dark:border-slate-700 rounded-lg">
                        <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4">
                          <Input
                            value={field.label}
                            onChange={(e) => {
                              setFormFields(formFields.map(f => 
                                f.id === field.id ? {...f, label: e.target.value} : f
                              ));
                            }}
                            placeholder="Field label"
                            disabled={!!(editingForm && editingFormHasSubmissions)}
                          />
                          <select
                            value={field.type}
                            onChange={(e) => setFormFields(formFields.map(f => 
                              f.id === field.id ? {...f, type: e.target.value as 'text' | 'dropdown' | 'date' | 'number'} : f
                            ))}
                            className="px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                            disabled={!!(editingForm && editingFormHasSubmissions)}
                          >
                            <option value="text">Text</option>
                            <option value="dropdown">Dropdown</option>
                            <option value="date">Date</option>
                            <option value="number">Number</option>
                          </select>
                          <Input
                            value={field.placeholder || ''}
                            onChange={(e) => setFormFields(formFields.map(f => 
                              f.id === field.id ? {...f, placeholder: e.target.value} : f
                            ))}
                            placeholder="Placeholder (optional)"
                            disabled={!!(editingForm && editingFormHasSubmissions)}
                          />
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              checked={field.required}
                              onChange={(e) => setFormFields(formFields.map(f => 
                                f.id === field.id ? {...f, required: e.target.checked} : f
                              ))}
                              className="rounded border-slate-300 disabled:opacity-50 disabled:cursor-not-allowed"
                              disabled={!!(editingForm && editingFormHasSubmissions)}
                            />
                            <span className="text-sm text-slate-700 dark:text-slate-300">Required</span>
                          </div>
                        </div>
                        {/* Dropdown options for dropdown fields */}
                        {field.type === 'dropdown' && (
                          <div className="col-span-full mt-2">
                            <Label className="text-sm text-slate-700 dark:text-slate-300">Dropdown Options (one per line)</Label>
                            <textarea
                              value={field.options?.join('\n') || ''}
                              onChange={(e) => {
                                const options = e.target.value.split('\n').filter(option => option.trim() !== '');
                                setFormFields(formFields.map(f => 
                                  f.id === field.id ? {...f, options} : f
                                ));
                              }}
                              placeholder="Option 1&#10;Option 2&#10;Option 3"
                              className="w-full mt-1 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                              rows={3}
                              disabled={!!(editingForm && editingFormHasSubmissions)}
                            />
                          </div>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => removeFieldFromForm(field.id)}
                          className="text-red-600 hover:text-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                          disabled={!!(editingForm && editingFormHasSubmissions)}
                        >
                          Remove
                        </Button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-4 text-slate-500 dark:text-slate-400">
                      {editingForm ? 'No form fields found. Please add fields below.' : 'No form fields added yet. Add your first field below.'}
                    </div>
                  )}
                  
                  {/* Add New Field */}
                  <div className="p-4 border border-slate-200 dark:border-slate-700 rounded-lg">
                    {/* Disable adding new fields if form has submissions */}
                    {editingForm && editingFormHasSubmissions ? (
                      <div className="text-center py-4 text-slate-500 dark:text-slate-400">
                        <svg className="w-8 h-8 mx-auto mb-2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                        </svg>
                        <p className="text-sm">Cannot add new fields to forms with existing submissions</p>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                          <Input
                            value={currentField.label}
                            onChange={(e) => setCurrentField({...currentField, label: e.target.value})}
                            placeholder="Field label"
                          />
                          <select
                            value={currentField.type}
                            onChange={(e) => setCurrentField({...currentField, type: e.target.value as 'text' | 'dropdown' | 'date' | 'number'})}
                            className="px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                          >
                            <option value="text">Text</option>
                            <option value="dropdown">Dropdown</option>
                            <option value="date">Date</option>
                            <option value="number">Number</option>
                          </select>
                          <Input
                            value={currentField.placeholder || ''}
                            onChange={(e) => setCurrentField({...currentField, placeholder: e.target.value})}
                            placeholder="Placeholder (optional)"
                          />
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              checked={currentField.required}
                              onChange={(e) => setCurrentField({...currentField, required: e.target.checked})}
                              className="rounded border-slate-300"
                            />
                            <span className="text-sm text-slate-700 dark:text-slate-300">Required</span>
                          </div>
                        </div>
                        {/* Dropdown options for new dropdown fields */}
                        {currentField.type === 'dropdown' && (
                          <div className="mt-2">
                            <Label className="text-sm text-slate-700 dark:text-slate-300">Dropdown Options (one per line)</Label>
                            <textarea
                              value={currentField.options?.join('\n') || ''}
                              onChange={(e) => {
                                const options = e.target.value.split('\n').filter(option => option.trim() !== '');
                                setCurrentField({...currentField, options});
                              }}
                              placeholder="Option 1&#10;Option 2&#10;Option 3"
                              className="w-full mt-1 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                              rows={3}
                            />
                          </div>
                        )}
                        <Button
                          onClick={addFieldToForm}
                          className="mt-4"
                          variant="outline"
                        >
                          Add Field
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex justify-end space-x-4 mt-6">
              <Button variant="outline" onClick={() => {
                setShowAddFormModal(false);
                setEditingForm(null);
                setEditingFormHasSubmissions(false);
                setFormFields([]);
                setNewForm({ title: '', description: '', categoryId: '', assignedEmployees: [] });
                setCurrentField({ id: '', label: '', type: 'text', required: false, placeholder: '' });
              }}>
                Cancel
              </Button>
              <Button 
                onClick={editingForm ? handleEditForm : handleAddForm}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Saving...' : (editingForm ? 'Update Form' : 'Create Form')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
