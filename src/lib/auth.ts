export interface User {
  id: string;
  username: string;
  role: 'admin' | 'employee';
  name: string;
}

// Mock user database - in a real app, this would come from your backend
export const users: User[] = [
  {
    id: '1',
    username: 'admin',
    password: 'admin123',
    role: 'admin',
    name: 'Admin User'
  },
  {
    id: '2',
    username: 'employee',
    password: 'employee123',
    role: 'employee',
    name: 'John Doe'
  }
];

export const authenticateUser = (username: string, password: string): User | null => {
  const user = users.find(u => u.username === username && u.password === password);
  if (user) {
    // Remove password from returned user object
    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }
  return null;
};

export const getUserByRole = (role: 'admin' | 'employee'): User | null => {
  const user = users.find(u => u.role === role);
  if (user) {
    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }
  return null;
};
