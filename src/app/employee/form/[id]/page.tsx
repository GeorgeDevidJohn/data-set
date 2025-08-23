'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { formService, submissionService } from "@/lib/supabase-services";
import { FormWithFields, SubmissionWithData } from "@/types/database";

export default function EmployeeFormPage() {
  const router = useRouter();
  const params = useParams();
  const { logout, user, isLoading: authLoading } = useAuth();
  const [form, setForm] = useState<FormWithFields | null>(null);
  const [formData, setFormData] = useState<Record<string, string | number | undefined>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [allSubmissions, setAllSubmissions] = useState<SubmissionWithData[]>([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingSubmission, setEditingSubmission] = useState<SubmissionWithData | null>(null);
  const [editFormData, setEditFormData] = useState<Record<string, string | number | undefined>>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Wait for authentication to be fully loaded
    if (user === null) {
      router.push('/');
      return;
    }
    
    // Only load data if user is authenticated and has an ID
    if (params.id && user?.role === 'employee') {
      const formId = params.id as string;
      loadFormData(formId);
    }
  }, [params.id, user, router]);

  const loadFormData = async (formId: string) => {
    try {
      setIsLoading(true);
      const [formData, submissionsData] = await Promise.all([
        formService.getById(formId),
        submissionService.getByUser(user!.id, formId)
      ]);
      
      setForm(formData);
      setAllSubmissions(submissionsData);
      
      // Initialize form data with empty values
      const initialData: Record<string, string | number | undefined> = {};
      formData.fields.forEach(field => {
        initialData[field.label] = '';
      });
      setFormData(initialData);
    } catch (error) {
      console.error('Error loading form data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  const handleInputChange = (fieldLabel: string, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [fieldLabel]: value
    }));
  };

  const handleSubmit = async () => {
    if (!form || !user) return;

    // Validate required fields
    const requiredFields = form.fields.filter(field => field.required);
    const missingFields = requiredFields.filter(field => !formData[field.label]);

    if (missingFields.length > 0) {
      alert(`Please fill in all required fields: ${missingFields.map(f => f.label).join(', ')}`);
      return;
    }

    setIsSubmitting(true);

    try {
      // Create new submission
      await submissionService.create(form.id, user.id, formData);
      
      // Reload submissions
      const submissionsData = await submissionService.getByUser(user.id, form.id);
      setAllSubmissions(submissionsData);
      
      // Clear the form for new entry
      const initialData: Record<string, string | number | undefined> = {};
      form.fields.forEach(field => {
        initialData[field.label] = '';
      });
      setFormData(initialData);
      
      alert('Entry submitted successfully!');
    } catch (error) {
      console.error('Error submitting form:', error);
      alert('Error submitting form. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditEntry = (submission: SubmissionWithData) => {
    setEditingSubmission(submission);
    setEditFormData(submission.data);
    setShowEditModal(true);
  };

  const handleDeleteEntry = async (submissionId: string) => {
    if (!window.confirm('Are you sure you want to delete this entry? This action cannot be undone.')) return;

    try {
      await submissionService.delete(submissionId);
      
      // Reload submissions
      const submissionsData = await submissionService.getByUser(user!.id, form!.id);
      setAllSubmissions(submissionsData);
      
      alert('Entry deleted successfully!');
    } catch (error) {
      console.error('Error deleting entry:', error);
      alert('Error deleting entry. Please try again.');
    }
  };

  const handleEditModalSubmit = async () => {
    if (!editingSubmission || !form) return;

    // Validate required fields
    const requiredFields = form.fields.filter(field => field.required);
    const missingFields = requiredFields.filter(field => !editFormData[field.label]);

    if (missingFields.length > 0) {
      alert(`Please fill in all required fields: ${missingFields.map(f => f.label).join(', ')}`);
      return;
    }

    try {
      // Update the submission
      await submissionService.update(editingSubmission.id, editFormData);

      // Reload submissions
      const submissionsData = await submissionService.getByUser(user!.id, form.id);
      setAllSubmissions(submissionsData);

      // Close modal and reset state
      setShowEditModal(false);
      setEditingSubmission(null);
      setEditFormData({});
      
      alert('Entry updated successfully!');
    } catch (error) {
      console.error('Error updating entry:', error);
      alert('Error updating entry. Please try again.');
    }
  };

  const handleEditModalCancel = () => {
    setShowEditModal(false);
    setEditingSubmission(null);
    setEditFormData({});
  };

  // Show loading while authentication is being checked or data is loading
  if (authLoading || isLoading || user === undefined) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Loading...</div>
          <p className="text-slate-600 dark:text-slate-400">Please wait while we load the form.</p>
        </div>
      </div>
    );
  }

  if (!form) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Form Not Found</div>
          <p className="text-slate-600 dark:text-slate-400">The requested form could not be found.</p>
          <Button onClick={() => router.push('/employee')}>Back to Dashboard</Button>
        </div>
      </div>
    );
  }

  // Check if user is not authenticated or not employee
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Not Authenticated</div>
          <p className="text-slate-600 dark:text-slate-400">Please log in to access this form.</p>
          <Button onClick={() => router.push('/')}>Go to Login</Button>
        </div>
      </div>
    );
  }

  if (user.role !== 'employee') {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Access Denied</div>
          <p className="text-slate-400">You don&apos;t have permission to access this form.</p>
          <Button onClick={() => router.push('/employee')}>Back to Dashboard</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      {/* Header */}
      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-r from-green-600 to-blue-600 rounded-lg"></div>
            <span className="text-xl font-bold text-slate-900 dark:text-white">DataSet Employee</span>
          </div>
          <div className="flex items-center space-x-4">
            <Button variant="outline" onClick={() => router.push('/employee')}>
              Back to Dashboard
            </Button>
            <Button variant="outline" onClick={handleLogout}>
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Form Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                {form.title}
              </h1>
              <p className="text-slate-600 dark:text-slate-300">
                {form.description}
              </p>
            </div>
          </div>
        </div>

        {/* Form Content */}
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-slate-900 dark:text-white">Form Fields</CardTitle>
            <CardDescription>
              Please fill in all required fields marked with *. Each submission creates a new entry in the grid below.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {form.fields.map((field) => (
                <div key={field.id} className="space-y-2">
                  <Label htmlFor={field.id} className="text-slate-900 dark:text-white">
                    {field.label}
                    {field.required && <span className="text-red-500 ml-1">*</span>}
                  </Label>
                  
                  {field.field_type === 'text' && (
                    <Input
                      id={field.id}
                      type="text"
                      value={formData[field.label] as string || ''}
                      onChange={(e) => handleInputChange(field.label, e.target.value)}
                      placeholder={field.placeholder || ''}
                    />
                  )}

                  {field.field_type === 'dropdown' && (
                    <select
                      id={field.id}
                      value={formData[field.label] as string || ''}
                      onChange={(e) => handleInputChange(field.label, e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    >
                      <option value="">Select an option</option>
                      {field.options?.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  )}

                  {field.field_type === 'date' && (
                    <Input
                      id={field.id}
                      type="date"
                      value={formData[field.label] as string || ''}
                      onChange={(e) => handleInputChange(field.label, e.target.value)}
                    />
                  )}

                  {field.field_type === 'number' && (
                    <Input
                      id={field.id}
                      type="number"
                      value={formData[field.label] as number || ''}
                      onChange={(e) => handleInputChange(field.label, parseInt(e.target.value) || 0)}
                      placeholder={field.placeholder || ''}
                    />
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex justify-center space-x-4 mt-6">
          <Button 
            onClick={handleSubmit} 
            disabled={isSubmitting}
            size="lg"
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 px-8"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Form'}
          </Button>
          
          <Button 
            variant="outline" 
            size="lg"
            onClick={() => router.push('/employee')}
            className="px-8"
          >
            Back to Dashboard
          </Button>
        </div>

        {/* Submissions Grid */}
        {allSubmissions.length > 0 && (
          <div className="mt-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">My Entries</h2>
                <p className="text-slate-600 dark:text-slate-300">All your submitted entries for this form</p>
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400">
                Total Entries: {allSubmissions.length}
              </div>
            </div>

            <Card className="border-0 shadow-sm">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-700">
                        <th className="text-left p-4 font-medium text-slate-900 dark:text-white">Date</th>
                        {form.fields.map((field) => (
                          <th key={field.id} className="text-left p-4 font-medium text-slate-900 dark:text-white">
                            {field.label}
                          </th>
                        ))}
                        <th className="text-left p-4 font-medium text-slate-900 dark:text-white">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allSubmissions.map((submission) => (
                        <tr 
                          key={submission.id} 
                          className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        >
                          <td className="p-4 text-sm text-slate-600 dark:text-slate-400">
                            {new Date(submission.submitted_at).toLocaleDateString()}
                          </td>
                          {form.fields.map((field) => (
                            <td key={field.id} className="p-4 text-sm text-slate-900 dark:text-white">
                              {submission.data[field.label]?.toString() || 'N/A'}
                            </td>
                          ))}
                          <td className="p-4">
                            <div className="flex space-x-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEditEntry(submission)}
                                className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                              >
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeleteEntry(submission.id)}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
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
        )}

        {/* Empty State for Submissions */}
        {allSubmissions.length === 0 && (
          <div className="mt-8 text-center py-12">
            <div className="text-6xl mb-4">📝</div>
            <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
              No entries yet
            </h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              Fill out the form above to create your first entry
            </p>
          </div>
        )}

        {/* Edit Modal */}
        {showEditModal && editingSubmission && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                  Edit Entry
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleEditModalCancel}
                  className="text-slate-500 hover:text-slate-700"
                >
                  ✕
                </Button>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {form?.fields.map((field) => (
                    <div key={field.id} className="space-y-2">
                      <Label htmlFor={`edit-${field.id}`} className="text-slate-900 dark:text-white">
                        {field.label}
                        {field.required && <span className="text-red-500 ml-1">*</span>}
                      </Label>
                      
                      {field.field_type === 'text' && (
                        <Input
                          id={`edit-${field.id}`}
                          type="text"
                          value={editFormData[field.label] as string || ''}
                          onChange={(e) => setEditFormData(prev => ({
                            ...prev,
                            [field.label]: e.target.value
                          }))}
                          placeholder={field.placeholder || ''}
                        />
                      )}

                      {field.field_type === 'dropdown' && (
                        <select
                          id={`edit-${field.id}`}
                          value={editFormData[field.label] as string || ''}
                          onChange={(e) => setEditFormData(prev => ({
                            ...prev,
                            [field.label]: e.target.value
                          }))}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                        >
                          <option value="">Select an option</option>
                          {field.options?.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      )}

                      {field.field_type === 'date' && (
                        <Input
                          id={`edit-${field.id}`}
                          type="date"
                          value={editFormData[field.label] as string || ''}
                          onChange={(e) => setEditFormData(prev => ({
                            ...prev,
                            [field.label]: e.target.value
                          }))}
                        />
                      )}

                      {field.field_type === 'number' && (
                        <Input
                          id={`edit-${field.id}`}
                          type="number"
                          value={editFormData[field.label] as number || ''}
                          onChange={(e) => setEditFormData(prev => ({
                            ...prev,
                            [field.label]: parseInt(e.target.value) || 0
                          }))}
                          placeholder={field.placeholder || ''}
                        />
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex justify-end space-x-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                  <Button
                    variant="outline"
                    onClick={handleEditModalCancel}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleEditModalSubmit}
                    className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                  >
                    Update Entry
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
