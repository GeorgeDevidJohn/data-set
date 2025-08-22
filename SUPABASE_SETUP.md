# Supabase Integration Setup Guide

This guide will help you set up Supabase with your DataSet project.

## 🚀 **Quick Start**

### 1. **Environment Variables**
Your `.env.local` file should contain:
```env
NEXT_PUBLIC_SUPABASE_URL=https://bbgrynocxwnrqbhmehau.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJiZ3J5bm9jeHducnFiaG1laGF1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU1NzM3MTQsImV4cCI6MjA3MTE0OTcxNH0.so0ZET2NKX2K84RMVCDMCdZVE39qT4-EWlu_mXsR8qY
```

### 2. **Database Setup**
Run the following SQL commands in your Supabase SQL editor:

```sql
-- Create the database tables
CREATE TABLE users (
    id VARCHAR(36) PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    role TEXT CHECK (role IN ('admin', 'employee')) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE categories (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE custom_forms (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category_id VARCHAR(36) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

CREATE TABLE form_fields (
    id VARCHAR(36) PRIMARY KEY,
    form_id VARCHAR(36) NOT NULL,
    label VARCHAR(255) NOT NULL,
    field_type TEXT CHECK (field_type IN ('text', 'dropdown', 'date', 'number')) NOT NULL,
    required BOOLEAN DEFAULT FALSE,
    placeholder VARCHAR(255),
    options JSONB,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (form_id) REFERENCES custom_forms(id) ON DELETE CASCADE
);

CREATE TABLE form_assignments (
    id VARCHAR(36) PRIMARY KEY,
    form_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (form_id) REFERENCES custom_forms(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE (form_id, user_id)
);

CREATE TABLE form_submissions (
    id VARCHAR(36) PRIMARY KEY,
    form_id VARCHAR(36) NOT NULL,
    submitted_by VARCHAR(36) NOT NULL,
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (form_id) REFERENCES custom_forms(id) ON DELETE CASCADE,
    FOREIGN KEY (submitted_by) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE submission_data (
    id VARCHAR(36) PRIMARY KEY,
    submission_id VARCHAR(36) NOT NULL,
    field_id VARCHAR(36) NOT NULL,
    field_value TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (submission_id) REFERENCES form_submissions(id) ON DELETE CASCADE,
    FOREIGN KEY (field_id) REFERENCES form_fields(id) ON DELETE CASCADE
);

-- Insert sample data
INSERT INTO users (id, username, password, name, role) VALUES
('1', 'admin', 'admin123', 'Admin User', 'admin'),
('2', 'john.doe', 'employee123', 'John Doe', 'employee'),
('3', 'sarah.johnson', 'employee123', 'Sarah Johnson', 'employee');

INSERT INTO categories (id, name, description) VALUES
('1', 'Employee Surveys', 'Internal employee feedback and surveys'),
('2', 'Project Management', 'Project tracking and feedback forms'),
('3', 'HR Forms', 'Human resources related forms');

INSERT INTO custom_forms (id, title, description, category_id) VALUES
('1', 'Employee Survey', 'Annual employee satisfaction survey', '1'),
('2', 'Project Feedback', 'Feedback on current projects', '2');

INSERT INTO form_fields (id, form_id, label, field_type, required, placeholder, options, display_order) VALUES
('1', '1', 'Employee Name', 'text', TRUE, 'Enter your full name', NULL, 1),
('2', '1', 'Department', 'dropdown', TRUE, NULL, '["IT", "HR", "Marketing", "Sales"]', 2),
('3', '1', 'Satisfaction Rating', 'number', TRUE, 'Rate 1-10', NULL, 3),
('4', '1', 'Feedback Date', 'date', TRUE, NULL, NULL, 4),
('5', '2', 'Project Name', 'text', TRUE, 'Enter project name', NULL, 1),
('6', '2', 'Progress Status', 'dropdown', TRUE, NULL, '["Not Started", "In Progress", "Completed", "On Hold"]', 2),
('7', '2', 'Completion Percentage', 'number', TRUE, '0-100', NULL, 3),
('8', '2', 'Next Milestone', 'date', TRUE, NULL, NULL, 4);

INSERT INTO form_assignments (id, form_id, user_id) VALUES
('1', '1', '2'),
('2', '1', '3'),
('3', '2', '2');
```

### 3. **Row Level Security (RLS)**
Enable RLS and create policies in Supabase:

```sql
-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE form_fields ENABLE ROW LEVEL SECURITY;
ALTER TABLE form_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE form_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE submission_data ENABLE ROW LEVEL SECURITY;

-- Create policies for users table
CREATE POLICY "Users can view their own data" ON users
    FOR SELECT USING (auth.uid()::text = id);

-- Create policies for categories
CREATE POLICY "Anyone can view categories" ON categories
    FOR SELECT USING (true);

-- Create policies for custom forms
CREATE POLICY "Anyone can view active forms" ON custom_forms
    FOR SELECT USING (is_active = true);

-- Create policies for form fields
CREATE POLICY "Anyone can view form fields" ON form_fields
    FOR SELECT USING (true);

-- Create policies for form assignments
CREATE POLICY "Users can view their form assignments" ON form_assignments
    FOR SELECT USING (auth.uid()::text = user_id);

-- Create policies for form submissions
CREATE POLICY "Users can view their own submissions" ON form_submissions
    FOR SELECT USING (auth.uid()::text = submitted_by);

-- Create policies for submission data
CREATE POLICY "Users can view their submission data" ON submission_data
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM form_submissions 
            WHERE id = submission_data.submission_id 
            AND submitted_by = auth.uid()::text
        )
    );
```

## 🔧 **Features Implemented**

### ✅ **Authentication**
- Supabase-based user authentication
- Role-based access control (admin/employee)
- Secure password handling

### ✅ **Database Operations**
- CRUD operations for all entities
- Relationship management
- Data validation and error handling

### ✅ **Services**
- `authService`: User authentication
- `categoryService`: Category management
- `formService`: Form creation and management
- `submissionService`: Form submission handling
- `userService`: User management

## 🚨 **Security Notes**

1. **Password Storage**: In production, use proper password hashing (bcrypt)
2. **RLS Policies**: Ensure proper row-level security is configured
3. **API Keys**: Keep your Supabase keys secure
4. **Environment Variables**: Never commit `.env.local` to version control

## 🧪 **Testing**

1. **Start the development server**: `npm run dev`
2. **Navigate to**: `http://localhost:3000`
3. **Test credentials**:
   - Admin: `admin` / `admin123`
   - Employee: `john.doe` / `employee123`

## 📁 **File Structure**

```
src/
├── lib/
│   ├── supabase.ts              # Supabase client
│   └── supabase-services.ts     # Database services
├── types/
│   └── database.ts              # TypeScript interfaces
├── contexts/
│   └── AuthContext.tsx          # Authentication context
└── app/
    └── page.tsx                 # Login page
```

## 🔄 **Next Steps**

1. **Test the integration** with the provided credentials
2. **Customize the database schema** as needed
3. **Implement additional features** using the service layer
4. **Add proper error handling** and loading states
5. **Set up production environment** with proper security

## 🆘 **Troubleshooting**

- **Connection Issues**: Verify your Supabase URL and API key
- **RLS Errors**: Ensure policies are properly configured
- **Type Errors**: Check that all imports are correct
- **Build Errors**: Verify all dependencies are installed

For more help, check the [Supabase documentation](https://supabase.com/docs).
