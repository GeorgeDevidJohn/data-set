'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { formService, submissionService } from "@/lib/supabase-services";
import { FormWithFields, SubmissionWithData } from "@/types/database";

interface FilterOptions {
  searchTerm: string;
  submittedBy: string;
  dateFrom: string;
  dateTo: string;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

export default function FormSubmissionsPage() {
  const router = useRouter();
  const { logout, user, isLoading: authLoading } = useAuth();
  const [selectedForm, setSelectedForm] = useState<string>('');
  const [forms, setForms] = useState<FormWithFields[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionWithData[]>([]);
  const [filteredSubmissions, setFilteredSubmissions] = useState<SubmissionWithData[]>([]);
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({
    searchTerm: '',
    submittedBy: '',
    dateFrom: '',
    dateTo: '',
    sortBy: 'submitted_at',
    sortOrder: 'desc'
  });
  const [showFilters, setShowFilters] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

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
      const formsData = await formService.getAll();
      setForms(formsData);
    } catch (error) {
      console.error('Error loading forms:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadSubmissions = async (formId: string) => {
    try {
      const submissionsData = await submissionService.getByForm(formId);
      setSubmissions(submissionsData);
    } catch (error) {
      console.error('Error loading submissions:', error);
    }
  };

  // Load submissions when form is selected
  useEffect(() => {
    if (selectedForm) {
      loadSubmissions(selectedForm);
    } else {
      setSubmissions([]);
      setFilteredSubmissions([]);
    }
  }, [selectedForm]);

  // Apply filters and sorting when form selection or filter options change
  useEffect(() => {
    let filtered = [...submissions];

    // Filter by selected form
    if (selectedForm) {
      filtered = filtered.filter(sub => sub.form_id === selectedForm);
    }

    // Search term filter
    if (filterOptions.searchTerm) {
      filtered = filtered.filter(submission => {
        const searchLower = filterOptions.searchTerm.toLowerCase();
        return (
          submission.form.title.toLowerCase().includes(searchLower) ||
          submission.submitted_by_user.name.toLowerCase().includes(searchLower) ||
          Object.values(submission.data).some(value => 
            String(value).toLowerCase().includes(searchLower)
          )
        );
      });
    }

    // Submitted by filter
    if (filterOptions.submittedBy) {
      filtered = filtered.filter(submission => 
        submission.submitted_by_user.name.toLowerCase().includes(filterOptions.submittedBy.toLowerCase())
      );
    }

    // Date range filter
    if (filterOptions.dateFrom) {
      filtered = filtered.filter(submission => 
        new Date(submission.submitted_at) >= new Date(filterOptions.dateFrom)
      );
    }
    if (filterOptions.dateTo) {
      filtered = filtered.filter(submission => 
        new Date(submission.submitted_at) <= new Date(filterOptions.dateTo)
      );
    }

    // Sorting
    filtered.sort((a, b) => {
      let aValue: string | number | Date;
      let bValue: string | number | Date;

      switch (filterOptions.sortBy) {
        case 'submitted_at':
          aValue = new Date(a.submitted_at);
          bValue = new Date(b.submitted_at);
          break;
        case 'submitted_by':
          aValue = a.submitted_by_user.name;
          bValue = b.submitted_by_user.name;
          break;
        case 'form_title':
          aValue = a.form.title;
          bValue = b.form.title;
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
  }, [selectedForm, submissions, filterOptions]);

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
      sortBy: 'submitted_at',
      sortOrder: 'desc'
    });
  };

  const getUniqueSubmitters = () => {
    const submitters = new Set<string>();
    submissions.forEach(submission => submitters.add(submission.submitted_by_user.name));
    return Array.from(submitters).sort();
  };

  const downloadCSV = () => {
    if (filteredSubmissions.length === 0) return;

    const currentForm = forms.find(f => f.id === selectedForm);
    if (!currentForm) return;

    // Get all unique field labels from the form
    const fieldLabels = currentForm.fields.map(field => field.label);
    
    // Create CSV header
    const csvHeader = [...fieldLabels];
    
    // Create CSV rows
    const csvRows = filteredSubmissions.map(submission => {
      const row = [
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
    link.setAttribute('download', `${currentForm.title}_submissions.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getFormTitle = (formId: string) => {
    const form = forms.find(f => f.id === formId);
    return form ? form.title : 'Unknown Form';
  };

  const getFormFields = (formId: string) => {
    const form = forms.find(f => f.id === formId);
    return form ? form.fields : [];
  };

  const getTotalSubmissions = () => {
    if (selectedForm) {
      return filteredSubmissions.length;
    }
    return submissions.length;
  };

  // Show loading while authentication is being checked or data is loading
  if (authLoading || isLoading || user === undefined) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Loading...</div>
          <p className="text-slate-600 dark:text-slate-400">Please wait while we load the forms.</p>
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
          <Button onClick={() => router.push('/')} className="mt-2">Go to Login</Button>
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

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      {/* Header */}
      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button
              variant="outline"
              onClick={() => router.push('/admin')}
              className="flex items-center space-x-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span>Back to Admin</span>
            </Button>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg"></div>
              <span className="text-xl font-bold text-slate-900 dark:text-white">Form Submissions</span>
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
            Form Submissions Dashboard
          </h1>
          <p className="text-slate-600 dark:text-slate-300">
            Select a form to view submissions and export data
          </p>
        </div>

        {/* Form Selection */}
        <div className="mb-8">
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="text-slate-900 dark:text-white">Select Form</CardTitle>
              <CardDescription>Choose a form to view its submissions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col md:flex-row gap-4 items-start md:items-end">
                <div className="flex-1 space-y-2">
                  <Label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Form Title
                  </Label>
                  <select
                    value={selectedForm}
                    onChange={(e) => setSelectedForm(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  >
                    <option value="">Select a form...</option>
                    {forms.map((form) => (
                      <option key={form.id} value={form.id}>
                        {form.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex space-x-3">
                  <Button
                    variant="outline"
                    onClick={() => setShowFilters(!showFilters)}
                    disabled={!selectedForm}
                  >
                    {showFilters ? 'Hide Filters' : 'Show Filters'}
                  </Button>
                  <Button
                    onClick={resetFilters}
                    variant="outline"
                    className="text-red-600 hover:text-red-700"
                    disabled={!selectedForm}
                  >
                    Reset Filters
                  </Button>
                  <Button
                    onClick={downloadCSV}
                    disabled={!selectedForm || filteredSubmissions.length === 0}
                    className="bg-green-600 hover:bg-green-700 disabled:opacity-50"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Export CSV
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Stats */}
        {selectedForm && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  Selected Form
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-lg font-medium text-slate-900 dark:text-white">
                  {getFormTitle(selectedForm)}
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  Total Submissions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">
                  {getTotalSubmissions()}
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
          </div>
        )}

        {/* Filters */}
        {selectedForm && showFilters && (
          <div className="mb-8">
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="text-slate-900 dark:text-white">Filters & Sorting</CardTitle>
                <CardDescription>Filter and sort submissions by various criteria</CardDescription>
              </CardHeader>
              <CardContent>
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
                        <option value="submitted_at">Submission Date</option>
                        <option value="submitted_by">Submitter</option>
                        <option value="form_title">Form Title</option>
                        {getFormFields(selectedForm).map(field => (
                          <option key={field.id} value={field.label}>
                            {field.label}
                          </option>
                        ))}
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
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Submissions Grid */}
        {selectedForm ? (
          <div className="mb-8">
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="text-slate-900 dark:text-white">
                  {getFormTitle(selectedForm)} Submissions ({filteredSubmissions.length} results)
                </CardTitle>
                <CardDescription>
                  Showing submissions with current filter criteria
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
                          {getFormFields(selectedForm).map((field) => (
                            <th key={field.id} className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                              {field.label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-700">
                        {filteredSubmissions.map((submission) => (
                          <tr key={submission.id} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                          
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                              {submission.submitted_by_user.name}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                              {new Date(submission.submitted_at).toLocaleString()}
                            </td>
                            {getFormFields(selectedForm).map((field) => (
                              <td key={field.id} className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                                {submission.data[field.label] || 'N/A'}
                              </td>
                            ))}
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
                      {filterOptions.searchTerm || filterOptions.submittedBy || filterOptions.dateFrom || filterOptions.dateTo
                        ? 'Try adjusting your filter criteria or reset the filters'
                        : 'This form has no submissions yet.'
                      }
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full mx-auto mb-4 flex items-center justify-center">
              <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-2">
              Select a Form
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              Choose a form from the dropdown above to view its submissions
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
