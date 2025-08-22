'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

interface FormField {
  id: string;
  label: string;
  type: 'text' | 'dropdown' | 'date' | 'number';
  required: boolean;
  options?: string[];
  placeholder?: string;
}

interface CustomForm {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  fields: FormField[];
  assignedEmployees: string[];
  createdAt: string;
  isActive: boolean;
}

interface FormSubmission {
  id: string;
  formId: string;
  submittedBy: string;
  submittedAt: string;
  data: Record<string, string | number | undefined>;
}

export default function EmployeeSubmissionsPage() {
  const router = useRouter();
  const { logout, user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [formSubmissions, setFormSubmissions] = useState<FormSubmission[]>([]);
  const [forms, setForms] = useState<CustomForm[]>([]);
  const [selectedForm, setSelectedForm] = useState<string>('');

  // Mock data for forms and submissions
  useEffect(() => {
    if (!user) return;

    // Mock forms data
    const allForms: CustomForm[] = [
      {
        id: '1',
        title: 'Employee Survey',
        description: 'Annual employee satisfaction survey',
        categoryId: '1',
        fields: [
          { id: '1', label: 'Employee Name', type: 'text', required: true, placeholder: 'Enter your full name' },
          { id: '2', label: 'Department', type: 'dropdown', required: true, options: ['IT', 'HR', 'Marketing', 'Sales'] },
          { id: '3', label: 'Satisfaction Rating', type: 'number', required: true, placeholder: 'Rate 1-10' },
          { id: '4', label: 'Feedback Date', type: 'date', required: true }
        ],
        assignedEmployees: ['1', '2', '3'],
        createdAt: '2024-01-15',
        isActive: true
      },
      {
        id: '2',
        title: 'Project Feedback',
        description: 'Feedback on current projects',
        categoryId: '2',
        fields: [
          { id: '1', label: 'Project Name', type: 'text', required: true, placeholder: 'Enter project name' },
          { id: '2', label: 'Progress Status', type: 'dropdown', required: true, options: ['Not Started', 'In Progress', 'Completed', 'On Hold'] },
          { id: '3', label: 'Completion Percentage', type: 'number', required: true, placeholder: '0-100' },
          { id: '4', label: 'Next Milestone', type: 'date', required: true }
        ],
        assignedEmployees: ['1', '2'],
        createdAt: '2024-01-10',
        isActive: true
      }
    ];

    // Mock submissions data
    const allSubmissions: FormSubmission[] = [
      {
        id: '1',
        formId: '1',
        submittedBy: '1',
        submittedAt: '2024-01-20',
        data: {
          'Employee Name': 'John Doe',
          'Department': 'IT',
          'Satisfaction Rating': '8',
          'Feedback Date': '2024-01-20'
        }
      },
      {
        id: '2',
        formId: '1',
        submittedBy: '2',
        submittedAt: '2024-01-21',
        data: {
          'Employee Name': 'Sarah Johnson',
          'Department': 'HR',
          'Satisfaction Rating': '9',
          'Feedback Date': '2024-01-21'
        }
      },
      {
        id: '3',
        formId: '2',
        submittedBy: '1',
        submittedAt: '2024-01-22',
        data: {
          'Project Name': 'Website Redesign',
          'Progress Status': 'In Progress',
          'Completion Percentage': '75',
          'Next Milestone': '2024-02-01'
        }
      }
    ];

    // Filter forms assigned to current employee
    const employeeId = user.id;
    const assignedForms = allForms.filter(form => 
      form.assignedEmployees.includes(employeeId) && form.isActive
    );
    setForms(assignedForms);
    
    // Filter submissions for current employee
    const employeeSubmissions = allSubmissions.filter(submission => 
      submission.submittedBy === employeeId
    );
    setFormSubmissions(employeeSubmissions);
  }, [user]);

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  const handleFormClick = (formId: string) => {
    router.push(`/employee/form/${formId}`);
  };

  const getFormTitle = (formId: string) => {
    const form = forms.find(f => f.id === formId);
    return form ? form.title : 'Unknown Form';
  };

  const getFormDescription = (formId: string) => {
    const form = forms.find(f => f.id === formId);
    return form ? form.description : '';
  };

  const filteredSubmissions = formSubmissions.filter(submission => {
    const matchesSearch = searchTerm === '' || 
      getFormTitle(submission.formId).toLowerCase().includes(searchTerm.toLowerCase()) ||
      Object.values(submission.data).some(value => 
        value?.toString().toLowerCase().includes(searchTerm.toLowerCase())
      );
    
    const matchesFormFilter = selectedForm === '' || submission.formId === selectedForm;
    
    return matchesSearch && matchesFormFilter;
  });

  const stats = [
    { title: 'Total Submissions', value: formSubmissions.length.toString(), change: `+${formSubmissions.length}`, changeType: 'positive' },
    { title: 'Forms Assigned', value: forms.length.toString(), change: `+${forms.length}`, changeType: 'positive' },
    { title: 'Completion Rate', value: `${Math.round((formSubmissions.length / forms.length) * 100)}%`, change: '+0%', changeType: 'positive' }
  ];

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
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
            My Form Submissions
          </h1>
          <p className="text-slate-600 dark:text-slate-300">
            View and manage all your submitted form data
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {stats.map((stat, index) => (
            <Card key={index} className="border-0 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  {stat.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">
                  {stat.value}
                </div>
                <p className={`text-xs ${
                  stat.changeType === 'positive' 
                    ? 'text-green-600 dark:text-green-400' 
                    : 'text-red-600 dark:text-red-400'
                }`}>
                  {stat.change}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters and Search */}
        <div className="mb-6">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row gap-4 items-start md:items-end">
                <div className="flex-1 space-y-2">
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Search Submissions
                  </label>
                  <input
                    placeholder="Search by form title or field values..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Filter by Form
                  </label>
                  <select
                    value={selectedForm}
                    onChange={(e) => setSelectedForm(e.target.value)}
                    className="px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  >
                    <option value="">All Forms</option>
                    {forms.map((form) => (
                      <option key={form.id} value={form.id}>
                        {form.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Submissions Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSubmissions.map((submission) => (
            <Card key={submission.id} className="border-0 shadow-sm">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-slate-900 dark:text-white text-lg">
                      {getFormTitle(submission.formId)}
                    </CardTitle>
                    <CardDescription className="text-slate-600 dark:text-slate-400 mt-2">
                      {getFormDescription(submission.formId)}
                    </CardDescription>
                  </div>
                  <div className="px-2 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400">
                    Submitted
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600 dark:text-slate-400">Submitted:</span>
                    <span className="font-medium text-slate-900 dark:text-white">
                      {new Date(submission.submittedAt).toLocaleDateString()}
                    </span>
                  </div>
                  
                  {/* Display form data */}
                  <div className="space-y-2">
                    <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Form Data:
                    </div>
                    <div className="space-y-1">
                      {Object.entries(submission.data).map(([key, value]) => (
                        <div key={key} className="flex items-center justify-between text-xs">
                          <span className="text-slate-600 dark:text-slate-400">{key}:</span>
                          <span className="font-medium text-slate-900 dark:text-white max-w-32 truncate" title={value?.toString()}>
                            {value?.toString() || 'N/A'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <Button 
                    className="w-full mt-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                    onClick={() => handleFormClick(submission.formId)}
                  >
                    View/Edit Submission
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Empty State */}
        {filteredSubmissions.length === 0 && (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📝</div>
            <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
              {searchTerm || selectedForm ? 'No submissions found' : 'No submissions yet'}
            </h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              {searchTerm || selectedForm 
                ? 'Try adjusting your search criteria or form filter.'
                : 'Start by filling out one of your assigned forms.'
              }
            </p>
            <Button 
              onClick={() => router.push('/employee')}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              View Assigned Forms
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
