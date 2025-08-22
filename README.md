# DataSet - Next.js Application with Admin & Employee Dashboards

A modern, responsive Next.js application built with shadcn/ui and Tailwind CSS, featuring role-based authentication and separate dashboards for administrators and employees.

## 🚀 Features

### 🔐 Authentication System
- **Login Page**: Clean, modern login interface with username/password authentication
- **Role-Based Access**: Separate dashboards for admin and employee users
- **Session Management**: Persistent login state using localStorage
- **Secure Routing**: Protected routes based on user authentication

### 👨‍💼 Admin Dashboard
- **Overview Statistics**: Key metrics including employee count, active projects, revenue, and pending tasks
- **Employee Management**: View and manage team members with their roles
- **Recent Activity Feed**: Real-time updates on system activities
- **Quick Actions**: Common administrative tasks like adding employees, viewing reports, and settings
- **Search Functionality**: Global search across the admin interface

### 👷 Employee Dashboard
- **Personal Statistics**: Task completion, pending tasks, and hours worked
- **Task Management**: View and update task status, priority, and due dates
- **Meeting Schedule**: Upcoming meetings and appointments
- **File Management**: Recently accessed documents and files
- **Quick Actions**: Common employee tasks and shortcuts

### 🎨 UI/UX Features
- **Modern Design**: Clean, professional interface with gradient accents
- **Responsive Layout**: Optimized for desktop, tablet, and mobile devices
- **Dark Mode Support**: Built-in dark/light theme switching
- **Component Library**: Built with shadcn/ui for consistent, accessible components
- **Tailwind CSS**: Utility-first CSS framework for rapid development

## 🛠️ Technology Stack

- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **State Management**: React Context API
- **Authentication**: Custom authentication system (mock data)

## 📁 Project Structure

```
data-set/
├── src/
│   ├── app/
│   │   ├── page.tsx              # Login page (home)
│   │   ├── layout.tsx            # Root layout with AuthProvider
│   │   ├── admin/
│   │   │   └── page.tsx          # Admin dashboard
│   │   ├── employee/
│   │   │   └── page.tsx          # Employee dashboard
│   │   └── globals.css           # Global styles
│   ├── components/
│   │   └── ui/                   # shadcn/ui components
│   ├── contexts/
│   │   └── AuthContext.tsx       # Authentication context
│   └── lib/
│       └── auth.ts               # Authentication utilities
├── package.json
├── tailwind.config.js
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd data-set
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run the development server**
   ```bash
   npm run dev
   ```

4. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🔑 Demo Credentials

### Admin Access
- **Username**: `admin`
- **Password**: `admin123`
- **Features**: Full administrative access, employee management, system overview

### Employee Access
- **Username**: `employee`
- **Password**: `employee123`
- **Features**: Personal dashboard, task management, meeting schedule

## 🎯 Usage

### Login Process
1. Navigate to the home page (login page)
2. Enter your credentials using the demo accounts above
3. Click "Sign In" to authenticate
4. You'll be automatically redirected to the appropriate dashboard based on your role

### Navigation
- **Admin Dashboard**: Access via `/admin` route after admin login
- **Employee Dashboard**: Access via `/employee` route after employee login
- **Logout**: Use the logout button in the top-right corner of any dashboard

## 🔧 Customization

### Adding New Users
Edit `src/lib/auth.ts` to add new users:
```typescript
export const users: User[] = [
  // ... existing users
  {
    id: '3',
    username: 'newuser',
    password: 'password123',
    role: 'employee', // or 'admin'
    name: 'New User'
  }
];
```

### Styling
- Modify `src/app/globals.css` for global styles
- Update Tailwind configuration in `tailwind.config.js`
- Customize shadcn/ui theme in `components.json`

### Components
- Add new shadcn/ui components: `npx shadcn@latest add <component-name>`
- Create custom components in `src/components/`

## 🚀 Deployment

### Vercel (Recommended)
1. Push your code to GitHub
2. Connect your repository to Vercel
3. Deploy automatically on every push

### Other Platforms
- **Netlify**: Build command: `npm run build`, Publish directory: `out`
- **Railway**: Deploy directly from GitHub
- **AWS/GCP**: Build and deploy using your preferred method

## 🔒 Security Notes

⚠️ **Important**: This is a demo application with mock authentication. For production use:

- Implement proper backend authentication (JWT, OAuth, etc.)
- Use secure password hashing (bcrypt, Argon2)
- Implement rate limiting and brute force protection
- Use HTTPS in production
- Store sensitive data in secure databases
- Implement proper session management

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) - React framework
- [shadcn/ui](https://ui.shadcn.com/) - Beautiful UI components
- [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS framework
- [Radix UI](https://www.radix-ui.com/) - Accessible component primitives

---

Built with ❤️ using Next.js, shadcn/ui, and Tailwind CSS
