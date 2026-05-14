
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Zap, Eye, EyeOff } from 'lucide-react';

const Login = () => {
  const [selectedRole, setSelectedRole] = useState('');
  const [userName, setUserName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const roles = [
    { value: 'Super Admin', label: 'Super Admin', password: 'admin@2024' },
    { value: 'Fleet Manager', label: 'Fleet Manager', password: 'fleet@2024' },
    { value: 'Compliance Officer', label: 'Compliance Officer', password: 'compliance@2024' },
    { value: 'Customer Support', label: 'Customer Support', password: 'support@2024' },
    { value: 'Accounts User', label: 'Accounts User', password: 'accounts@2024' }
  ];

  const handleLogin = () => {
    setError('');
    
    if (!selectedRole || !userName.trim() || !password.trim()) {
      setError('Please fill in all fields');
      return;
    }

    const selectedRoleData = roles.find(role => role.value === selectedRole);
    
    if (!selectedRoleData) {
      setError('Invalid role selected');
      return;
    }

    if (password !== selectedRoleData.password) {
      setError('Incorrect password for the selected role');
      return;
    }

    // Store user info in sessionStorage for demo purposes
    sessionStorage.setItem('currentUser', JSON.stringify({
      name: userName,
      role: selectedRole,
      organization: "LAME Novoup Solutions Pvt Ltd",
      email: `${userName.toLowerCase().replace(/\s+/g, '.')}@lamenovoup.in`
    }));
    
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center">
              <Zap className="w-8 h-8 text-white" />
            </div>
          </div>
          <div>
            <CardTitle className="text-2xl font-bold text-gray-900">Welcome to LAME</CardTitle>
            <CardDescription className="text-gray-600">
              Chemical Logistics ERP System
            </CardDescription>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="userName">Name</Label>
            <Input
              id="userName"
              type="text"
              placeholder="Enter your name"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="role">Select Role</Label>
            <Select value={selectedRole} onValueChange={setSelectedRole}>
              <SelectTrigger>
                <SelectValue placeholder="Choose your role" />
              </SelectTrigger>
              <SelectContent>
                {roles.map((role) => (
                  <SelectItem key={role.value} value={role.value}>
                    {role.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter password for selected role"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
              {error}
            </div>
          )}
          
          <Button 
            onClick={handleLogin}
            className="w-full"
            disabled={!selectedRole || !userName.trim() || !password.trim()}
          >
            Access Dashboard
          </Button>
          
          <div className="text-center text-sm text-gray-500 space-y-2">
            <div>Demo Mode - Role-specific passwords required</div>
            <div className="text-xs bg-blue-50 border border-blue-200 rounded p-2">
              <strong>Demo Passwords:</strong><br/>
              Super Admin: admin@2024<br/>
              Fleet Manager: fleet@2024<br/>
              Compliance Officer: compliance@2024<br/>
              Customer Support: support@2024<br/>
              Accounts User: accounts@2024
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
