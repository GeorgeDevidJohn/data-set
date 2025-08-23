'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { formService, submissionService } from "@/lib/supabase-services";
import { FormWithFields, SubmissionWithData } from "@/types/database";

export default function EmployeeDashboard() {
  const router = useRouter();
  const { logout, user, isLoading: authLoading } = useAuth();
  const [assignedForms, setAssignedForms] = useState<FormWithFields[]>([]);
  const [formSubmissions, setFormSubmissions] = useState<SubmissionWithData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    // Wait for authentication to be fully loaded
    if (user === null && !authLoading) {
      router.push('/');
      return;
    }
    
    // Only load data if user is employee and authentication is loaded
    if (user?.role === 'employee') {
      loadData();
    }
  }, [user, authLoading, router]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      if (user) {
        const [formsData, submissionsData] = await Promise.all([
          formService.getAssignedToUser(user.id),
          submissionService.getByUser(user.id)
        ]);
        
        setAssignedForms(formsData);
        setFormSubmissions(submissionsData);
      }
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

  const handleFormClick = (formId: string) => {
    router.push(`/employee/form/${formId}`);
  };

  const getFormSubmissionCount = (formId: string) => {
    return formSubmissions.filter(sub => sub.form_id === formId).length;
  };

  const hasEmployeeSubmitted = (formId: string) => {
    return formSubmissions.some(sub => sub.form_id === formId);
  };

  const filteredForms = assignedForms.filter(form =>
    form.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (form.description && form.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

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

  // Check if user is not authenticated or not employee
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

  if (user.role !== 'employee') {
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
    { title: 'Assigned Forms', value: assignedForms.length, change: '+2', changeType: 'positive' },
    { title: 'Completed Submissions', value: formSubmissions.length, change: '+5', changeType: 'positive' },
    { title: 'Pending Forms', value: assignedForms.filter(form => !hasEmployeeSubmitted(form.id)).length, change: '-1', changeType: 'negative' }
  ];

  const recentActivities = formSubmissions
    .slice(0, 5)
    .map(submission => ({
      action: `Submitted ${submission.form.title}`,
      time: new Date(submission.submitted_at).toLocaleDateString(),
      form: submission.form.title
    }));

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
            Welcome back, {user?.name || 'Employee'}!
          </h1>
          <p className="text-slate-600 dark:text-slate-300">
            Here&apos;s what&apos;s happening with your assigned forms today.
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

        {/* Search and Forms Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">My Assigned Forms</h2>
            <div className="relative">
              <input
                type="text"
                placeholder="Search forms..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-64 px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400"
              />
            </div>
          </div>

          {filteredForms.length === 0 ? (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-8 text-center">
                <div className="text-6xl mb-4">📝</div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                  No forms assigned yet
                </h3>
                <p className="text-slate-600 dark:text-slate-400">
                  Contact your administrator to get assigned to forms
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredForms.map((form) => (
                <Card 
                  key={form.id} 
                  className="border-0 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => handleFormClick(form.id)}
                >
                  <CardHeader>
                    <CardTitle className="text-slate-900 dark:text-white">
                      {form.title}
                    </CardTitle>
                    <CardDescription className="text-slate-600 dark:text-slate-400">
                      {form.description || 'No description provided'}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-600 dark:text-slate-400">Category:</span>
                        <span className="text-slate-900 dark:text-white">
                          {form.category?.name || 'Uncategorized'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-600 dark:text-slate-400">Fields:</span>
                        <span className="text-slate-900 dark:text-white">
                          {form.fields?.length || 0} fields
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-600 dark:text-slate-400">Submissions:</span>
                        <span className="text-slate-900 dark:text-white">
                          {getFormSubmissionCount(form.id)}
                        </span>
                      </div>
                      <Button 
                        className="w-full bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleFormClick(form.id);
                        }}
                      >
                        Fill Form
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">Recent Activity</h2>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              {recentActivities.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-4xl mb-2">📊</div>
                  <p className="text-slate-600 dark:text-slate-400">No recent activity</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentActivities.map((activity, index) => (
                    <div key={index} className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-slate-900 dark:text-white">
                          {activity.action}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {activity.time}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
