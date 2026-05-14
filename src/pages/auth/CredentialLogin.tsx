
import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Zap, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const CredentialLogin = () => {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { user, customAuth } = useAuth();

  // Redirect if already authenticated
  useEffect(() => {
    if (user || customAuth.isAuthenticated) {
      navigate('/dashboard');
    }
  }, [user, customAuth.isAuthenticated, navigate]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!userId.trim() || !password.trim()) {
      setError('Please fill in all fields');
      setLoading(false);
      return;
    }

    try {
      console.log('Attempting credential login with User ID:', userId);

      // Use custom authentication instead of Supabase Auth
      const result = await customAuth.signInWithCredentials(userId.trim(), password);

      if (!result.success) {
        setError(result.error || 'Login failed');
        setLoading(false);
        return;
      }

      console.log('Successfully signed in with custom auth, profile:', result.profile);
      
      // Use the profile returned directly from sign-in (avoids stale React state)
      const profile = result.profile;
      if (profile?.role === 'super_admin') {
        navigate('/super-admin/dashboard');
      } else if (profile?.role === 'owner' || profile?.role === 'manager') {
        // Owners and managers get the operational management dashboard
        navigate('/dashboard');
      } else if (profile?.company_id) {
        // Drivers, technicians, fleet managers, compliance officers, etc.
        // use the role-gated sidebar dashboard so they only see what they're allowed.
        navigate('/dashboard');
      } else {
        navigate('/dashboard');
      }
    } catch (error: any) {
      console.error('Login error:', error);
      setError('An error occurred during login. Please try again.');
      setLoading(false);
    }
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
              Sign in with your User ID and Password
            </CardDescription>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-6">
          <form onSubmit={handleSignIn} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="userId">User ID</Label>
              <Input
                id="userId"
                type="text"
                placeholder="Enter your User ID"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                disabled={loading}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  className="pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  disabled={loading}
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
              type="submit"
              className="w-full"
              disabled={loading || !userId.trim() || !password.trim()}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </Button>
          </form>
          
          <div className="text-center space-y-4">
            <div className="text-sm text-gray-500">
              <Link to="/login" className="text-blue-600 hover:text-blue-800 underline">
                Try demo login instead
              </Link>
            </div>
            <div className="text-xs text-gray-500 pt-4 border-t border-gray-200">
              <p className="mb-2">Need help accessing your account?</p>
              <p className="text-gray-400">Contact your administrator for assistance</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CredentialLogin;
