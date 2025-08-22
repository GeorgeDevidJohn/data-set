'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

interface FormSubmission {
  id: string;
  formId: string;
  formTitle: string;
  submittedBy: string;
  submittedAt: string;
  data: Record<string, string | number | undefined>;
}

interface Form {
  id: string;
  title: string;
  description: string;
  fields: Array<{
    id: string;
    label: string;
    type: string;
  }>;
}

interface FilterOptions {
  searchTerm: string;
  submittedBy: string;
  dateFrom: string;
  dateTo: string;
  fieldFilters: Record<string, string>;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

export default function SubmissionDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { logout } = useAuth();
  const [submissions, setSubmissions] = useState<FormSubmission[]>([]);
  const [forms, setForms] = useState<Form[]>([]);
  const [filteredSubmissions, setFilteredSubmissions] = useState<FormSubmission[]>([]);
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({
    searchTerm: '',
    submittedBy: '',
    dateFrom: '',
    dateTo: '',
    fieldFilters: {},
    sortBy: 'submittedAt',
    sortOrder: 'desc'
  });
  const [showFilters, setShowFilters] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<FormSubmission | null>(null);

  // Mock data - in a real app, this would come from your backend
  useEffect(() => {
    const mockForms: Form[] = [
      {
        id: '1',
        title: 'Employee Survey',
        description: 'Annual employee satisfaction survey',
        fields: [
          { id: '1', label: 'Employee Name', type: 'text' },
          { id: '2', label: 'Department', type: 'dropdown' },
          { id: '3', label: 'Satisfaction Rating', type: 'number' },
          { id: '4', label: 'Feedback Date', type: 'date' }
        ]
      },
      {
        id: '2',
        title: 'Project Feedback',
        description: 'Project completion feedback form',
        fields: [
          { id: '1', label: 'Project Name', type: 'text' },
          { id: '2', label: 'Team Member', type: 'text' },
          { id: '3', label: 'Project Rating', type: 'number' },
          { id: '4', label: 'Completion Date', type: 'date' },
          { id: '5', label: 'Comments', type: 'text' }
        ]
      }
    ];

    const mockSubmissions: FormSubmission[] = [
      {
        id: '1',
        formId: '1',
        formTitle: 'Employee Survey',
        submittedBy: 'John Doe',
        submittedAt: '2024-01-15T10:30:00Z',
        data: {
          'Employee Name': 'John Doe',
          'Department': 'IT',
          'Satisfaction Rating': '8',
          'Feedback Date': '2024-01-15'
        }
      },
      {
        id: '2',
        formId: '1',
        formTitle: 'Employee Survey',
        submittedBy: 'Sarah Johnson',
        submittedAt: '2024-01-15T14:20:00Z',
        data: {
          'Employee Name': 'Sarah Johnson',
          'Department': 'HR',
          'Satisfaction Rating': '9',
          'Feedback Date': '2024-01-15'
        }
      },
      {
        id: '3',
        formId: '1',
        formTitle: 'Employee Survey',
        submittedBy: 'Mike Chen',
        submittedAt: '2024-01-16T09:15:00Z',
        data: {
          'Employee Name': 'Mike Chen',
          'Department': 'Marketing',
          'Satisfaction Rating': '7',
          'Feedback Date': '2024-01-16'
        }
      },
      {
        id: '4',
        formId: '2',
        formTitle: 'Project Feedback',
        submittedBy: 'John Doe',
        submittedAt: '2024-01-14T16:45:00Z',
        data: {
          'Project Name': 'Website Redesign',
          'Team Member': 'John Doe',
          'Project Rating': '9',
          'Completion Date': '2024-01-14',
          'Comments': 'Great collaboration with the team'
        }
      },
      {
        id: '5',
        formId: '2',
        formTitle: 'Project Feedback',
        submittedBy: 'Sarah Johnson',
        submittedAt: '2024-01-14T17:30:00Z',
        data: {
          'Project Name': 'Website Redesign',
          'Team Member': 'Sarah Johnson',
          'Project Rating': '8',
          'Completion Date': '2024-01-14',
          'Comments': 'Smooth project execution'
        }
      },
      {
        id: '6',
        formId: '1',
        formTitle: 'Employee Survey',
        submittedBy: 'Alex Thompson',
        submittedAt: '2024-01-17T11:00:00Z',
        data: {
          'Employee Name': 'Alex Thompson',
          'Department': 'Sales',
          'Satisfaction Rating': '6',
          'Feedback Date': '2024-01-17'
        }
      }
    ];

    setForms(mockForms);
    setSubmissions(mockSubmissions);
  }, []);

  // Apply filters and sorting
  useEffect(() => {
    let filtered = [...submissions];

    // Search term filter
    if (filterOptions.searchTerm) {
      filtered = filtered.filter(submission => {
        const searchLower = filterOptions.searchTerm.toLowerCase();
        return (
          submission.formTitle.toLowerCase().includes(searchLower) ||
          submission.submittedBy.toLowerCase().includes(searchLower) ||
          Object.values(submission.data).some(value => 
            String(value).toLowerCase().includes(searchLower)
          )
        );
      });
    }

    // Submitted by filter
    if (filterOptions.submittedBy) {
      filtered = filtered.filter(submission => 
        submission.submittedBy.toLowerCase().includes(filterOptions.submittedBy.toLowerCase())
      );
    }

    // Date range filter
    if (filterOptions.dateFrom) {
      filtered = filtered.filter(submission => 
        new Date(submission.submittedAt) >= new Date(filterOptions.dateFrom)
      );
    }
    if (filterOptions.dateTo) {
      filtered = filtered.filter(submission => 
        new Date(submission.submittedAt) <= new Date(filterOptions.dateTo)
      );
    }

    // Field-specific filters
    Object.entries(filterOptions.fieldFilters).forEach(([fieldLabel, value]) => {
      if (value) {
        filtered = filtered.filter(submission => {
          const fieldValue = submission.data[fieldLabel];
          return fieldValue && String(fieldValue).toLowerCase().includes(value.toLowerCase());
        });
      }
    });

    // Sorting
    filtered.sort((a, b) => {
      let aValue: string | number | Date;
      let bValue: string | number | Date;

      switch (filterOptions.sortBy) {
        case 'submittedAt':
          aValue = new Date(a.submittedAt);
          bValue = new Date(b.submittedAt);
          break;
        case 'submittedBy':
          aValue = a.submittedBy;
          bValue = b.submittedBy;
          break;
        case 'formTitle':
          aValue = a.formTitle;
          bValue = b.formTitle;
          break;
        default:
          // Sort by specific field value
          aValue = a.data[filterOptions.sortBy] || '';
          bValue = b.data[filterOptions.sortBy] || '';
      }

      if (filterOptions.sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    setFilteredSubmissions(filtered);
  }, [submissions, filterOptions]);

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  const resetFilters = () => {
    setFilterOptions({
      searchTerm: '',
      submittedBy: '',
      dateFrom: '',
      dateTo: '',
      fieldFilters: {},
      sortBy: 'submittedAt',
      sortOrder: 'desc'
    });
  };

  const getUniqueValues = (fieldLabel: string) => {
    const values = new Set<string>();
    submissions.forEach(submission => {
      const value = submission.data[fieldLabel];
      if (value) values.add(String(value));
    });
    return Array.from(values).sort();
  };

  const getUniqueSubmitters = () => {
    const submitters = new Set<string>();
    submissions.forEach(submission => submitters.add(submission.submittedBy));
    return Array.from(submitters).sort();
  };

  const downloadFilteredCSV = () => {
    if (filteredSubmissions.length === 0) return;

    // Get all unique field labels from all forms
    const allFieldLabels = new Set<string>();
    submissions.forEach(submission => {
      Object.keys(submission.data).forEach(label => allFieldLabels.add(label));
    });
    const fieldLabels = Array.from(allFieldLabels);
    
    // Create CSV header
    const csvHeader = ['Submission ID', 'Form Title', 'Submitted By', 'Submitted At', ...fieldLabels];
    
    // Create CSV rows
    const csvRows = filteredSubmissions.map(submission => {
      const row = [
        submission.id,
        submission.formTitle,
        submission.submittedBy,
        new Date(submission.submittedAt).toLocaleString(),
        ...fieldLabels.map(label => submission.data[label] || '')
      ];
      return row.join(',');
    });

    // Combine header and rows
    const csvContent = [csvHeader.join(','), ...csvRows].join('\n');
    
    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `filtered_submissions_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      {/* Header */}
      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button
              variant="outline"
              onClick={() => router.push('/admin/submissions')}
              className="flex items-center space-x-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span>Back to Submissions</span>
            </Button>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg"></div>
              <span className="text-xl font-bold text-slate-900 dark:text-white">Detailed Submissions View</span>
            </div>
          </div>
          <Button variant="outline" onClick={handleLogout}>
            Logout
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
            Detailed Submissions Analysis
          </h1>
          <p className="text-slate-600 dark:text-slate-300">
            View, filter, and analyze all form submissions with advanced filtering options
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Total Submissions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900 dark:text-white">
                {submissions.length}
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Filtered Results
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900 dark:text-white">
                {filteredSubmissions.length}
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Total Forms
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900 dark:text-white">
                {forms.length}
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Unique Submitters
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900 dark:text-white">
                {getUniqueSubmitters().length}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Controls */}
        <div className="mb-8">
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-slate-900 dark:text-white">Advanced Filters & Sorting</CardTitle>
                  <CardDescription>Filter submissions by various criteria and sort results</CardDescription>
                </div>
                <div className="flex space-x-3">
                  <Button
                    variant="outline"
                    onClick={() => setShowFilters(!showFilters)}
                  >
                    {showFilters ? 'Hide Filters' : 'Show Filters'}
                  </Button>
                  <Button
                    onClick={resetFilters}
                    variant="outline"
                    className="text-red-600 hover:text-red-700"
                  >
                    Reset Filters
                  </Button>
                  <Button
                    onClick={downloadFilteredCSV}
                    disabled={filteredSubmissions.length === 0}
                    className="bg-green-600 hover:bg-green-700 disabled:opacity-50"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Export CSV
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {showFilters && (
                <div className="space-y-6">
                  {/* Basic Filters */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Search All Fields</Label>
                      <Input
                        placeholder="Search in all fields..."
                        value={filterOptions.searchTerm}
                        onChange={(e) => setFilterOptions({
                          ...filterOptions,
                          searchTerm: e.target.value
                        })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Submitted By</Label>
                      <select
                        value={filterOptions.submittedBy}
                        onChange={(e) => setFilterOptions({
                          ...filterOptions,
                          submittedBy: e.target.value
                        })}
                        className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      >
                        <option value="">All Submitters</option>
                        {getUniqueSubmitters().map(submitter => (
                          <option key={submitter} value={submitter}>
                            {submitter}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label>Sort By</Label>
                      <select
                        value={filterOptions.sortBy}
                        onChange={(e) => setFilterOptions({
                          ...filterOptions,
                          sortBy: e.target.value
                        })}
                        className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      >
                        <option value="submittedAt">Submission Date</option>
                        <option value="submittedBy">Submitter</option>
                        <option value="formTitle">Form Title</option>
                        <option value="Employee Name">Employee Name</option>
                        <option value="Department">Department</option>
                        <option value="Satisfaction Rating">Satisfaction Rating</option>
                        <option value="Project Name">Project Name</option>
                        <option value="Project Rating">Project Rating</option>
                      </select>
                    </div>
                  </div>

                  {/* Date Range Filters */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Date From</Label>
                      <Input
                        type="date"
                        value={filterOptions.dateFrom}
                        onChange={(e) => setFilterOptions({
                          ...filterOptions,
                          dateFrom: e.target.value
                        })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Date To</Label>
                      <Input
                        type="date"
                        value={filterOptions.dateTo}
                        onChange={(e) => setFilterOptions({
                          ...filterOptions,
                          dateTo: e.target.value
                        })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Sort Order</Label>
                      <select
                        value={filterOptions.sortOrder}
                        onChange={(e) => setFilterOptions({
                          ...filterOptions,
                          sortOrder: e.target.value as 'asc' | 'desc'
                        })}
                        className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      >
                        <option value="desc">Descending</option>
                        <option value="asc">Ascending</option>
                      </select>
                    </div>
                  </div>

                  {/* Field-Specific Filters */}
                  <div className="space-y-4">
                    <Label className="text-lg font-medium">Field-Specific Filters</Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {['Employee Name', 'Department', 'Satisfaction Rating', 'Project Name', 'Project Rating'].map(fieldLabel => (
                        <div key={fieldLabel} className="space-y-2">
                          <Label>{fieldLabel}</Label>
                          <select
                            value={filterOptions.fieldFilters[fieldLabel] || ''}
                            onChange={(e) => setFilterOptions({
                              ...filterOptions,
                              fieldFilters: {
                                ...filterOptions.fieldFilters,
                                [fieldLabel]: e.target.value
                              }
                            })}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                          >
                            <option value="">All {fieldLabel}</option>
                            {getUniqueValues(fieldLabel).map(value => (
                              <option key={value} value={value}>
                                {value}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Submissions Table */}
        <div className="mb-8">
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="text-slate-900 dark:text-white">
                Filtered Submissions ({filteredSubmissions.length} results)
              </CardTitle>
              <CardDescription>
                Showing submissions based on current filter criteria
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {filteredSubmissions.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-slate-50 dark:bg-slate-800">
                      <tr>
                      
                    
                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                          Submitted By
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                          Submitted At
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                          Form Data
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-700">
                      {filteredSubmissions.map((submission) => (
                        <tr key={submission.id} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                        
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                            {submission.submittedBy}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                            {new Date(submission.submittedAt).toLocaleString()}
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-900 dark:text-white">
                            <div className="max-w-md">
                              {Object.entries(submission.data).map(([key, value]) => (
                                <div key={key} className="mb-1">
                                  <span className="font-medium text-slate-700 dark:text-slate-300">
                                    {key}:
                                  </span>{' '}
                                  <span className="text-slate-600 dark:text-slate-400">
                                    {value || 'N/A'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full mx-auto mb-4 flex items-center justify-center">
                    <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-2">
                    No submissions found
                  </h3>
                  <p className="text-slate-600 dark:text-slate-400">
                    Try adjusting your filter criteria or reset the filters
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
