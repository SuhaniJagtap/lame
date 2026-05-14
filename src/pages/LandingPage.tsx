import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Zap, Truck, Shield, BarChart3, Users, Package, FileText, ArrowRight, CheckCircle, LogOut } from 'lucide-react';
import DemoVideoModal from '@/components/DemoVideoModal';
import { useAuth } from '@/contexts/AuthContext';

const LandingPage = () => {
  const navigate = useNavigate();
  const [isDemoModalOpen, setIsDemoModalOpen] = useState(false);
  const { user, loading, signOut, customAuth } = useAuth();
  const isLoggedIn = Boolean(user) || customAuth.isAuthenticated;

  const features = [
    {
      icon: <Truck className="w-8 h-8 text-blue-600" />,
      title: "Fleet Management", 
      description: "Track and manage your chemical transport fleet in real-time with advanced GPS monitoring and route optimization"
    },
    {
      icon: <Shield className="w-8 h-8 text-emerald-600" />,
      title: "Compliance Hub",
      description: "Ensure regulatory compliance with automated monitoring and real-time alerts for safety protocols"
    },
    {
      icon: <BarChart3 className="w-8 h-8 text-purple-600" />,
      title: "Analytics Dashboard",
      description: "Get actionable insights with comprehensive reporting, KPI tracking, and predictive analytics"
    },
    {
      icon: <Users className="w-8 h-8 text-orange-600" />,
      title: "Customer Management",
      description: "Streamline customer relationships with integrated CRM and automated service request handling"
    },
    {
      icon: <Package className="w-8 h-8 text-red-600" />,
      title: "Inventory Control",
      description: "Advanced inventory tracking with automated reorder points and chemical compatibility checks"
    },
    {
      icon: <FileText className="w-8 h-8 text-teal-600" />,
      title: "Document Management",
      description: "Digitize and manage safety documents, permits, and certifications with automated renewals"
    }
  ];

  const benefits = [
    "Reduce operational costs by up to 30%",
    "Ensure 100% regulatory compliance",
    "Real-time fleet tracking and optimization",
    "Automated safety documentation"
  ];

  const handleGetStarted = () => {
    if (isLoggedIn) {
      navigate('/dashboard');
    } else {
      navigate('/auth/credential-login');
    }
  };


  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handleWatchDemo = () => {
    setIsDemoModalOpen(true);
  };

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      {/* Navigation */}
      <nav className="backdrop-blur-md bg-white/80 border-b border-gray-200/50 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center shadow-lg">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                LAME
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              {isLoggedIn ? (
                <>
                  <Button 
                    variant="ghost"
                    onClick={handleSignOut}
                    className="text-gray-600 hover:text-gray-900"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                  </Button>
                  <Button 
                    onClick={handleGetStarted}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-full shadow-lg hover:shadow-xl transition-all duration-300"
                  >
                    Go to Dashboard
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </>
              ) : null}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 to-purple-600/5"></div>
        <div className="container mx-auto px-6 py-20 relative">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center px-4 py-2 bg-blue-50 rounded-full text-blue-600 text-sm font-medium mb-8">
              <CheckCircle className="w-4 h-4 mr-2" />
              Trusted by 500+ Chemical Logistics Companies
            </div>
            
            <h1 className="text-6xl font-bold text-gray-900 mb-6 leading-tight">
              The Future of{' '}
              <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800 bg-clip-text text-transparent">
                Chemical Logistics
              </span>
            </h1>
            
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto leading-relaxed">
              Logistical Analysis using MIS and ERP (LAME) streamlines your chemical transportation operations with our comprehensive ERP solution. 
              Ensure compliance, optimize routes, and manage your fleet with cutting-edge technology.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6 mb-12">
              <Button 
                onClick={handleGetStarted}
                size="lg"
                className="text-lg px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-full shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105"
              >
                {isLoggedIn ? 'View Analytics' : 'Access System'}
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
              <Button 
                variant="outline"
                size="lg"
                onClick={handleWatchDemo}
                className="text-lg px-8 py-4 border-2 border-gray-300 text-gray-700 rounded-full hover:bg-gray-50 transition-all duration-300"
              >
                Watch Demo
              </Button>
            </div>

            {/* Benefits List */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-4xl mx-auto">
              {benefits.map((benefit, index) => (
                <div key={index} className="flex items-center text-gray-600">
                  <CheckCircle className="w-5 h-5 text-emerald-500 mr-3 flex-shrink-0" />
                  <span className="text-sm font-medium">{benefit}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Everything You Need in One Platform
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Comprehensive tools designed specifically for chemical logistics operations
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="group hover:shadow-2xl transition-all duration-300 border-0 shadow-lg hover:shadow-blue-100/50 hover:-translate-y-2">
                <CardHeader className="text-center pb-2">
                  <div className="flex justify-center mb-6">
                    <div className="w-16 h-16 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      {feature.icon}
                    </div>
                  </div>
                  <CardTitle className="text-xl font-semibold text-gray-900">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-center text-gray-600 leading-relaxed">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Company Section */}
      <section className="py-20 bg-gradient-to-r from-blue-50 to-purple-50">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-6">
              About LAME Novoup Solutions
            </h2>
            <p className="text-lg text-gray-700 leading-relaxed mb-8">
              Transforming chemical logistics across India, delivering excellence through innovative transportation solutions. Our cutting-edge ERP platform transforms operations with intelligent automation, advanced safety protocols, and seamless regulatory compliance management. Experience reduced operational costs, enhanced efficiency, and peace of mind with our proven track record of secure chemical transportation across diverse industries.
            </p>
            <div className="flex flex-wrap justify-center items-center space-x-8 text-gray-600">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">500+</div>
                <div className="text-sm">Active Clients</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">99.9%</div>
                <div className="text-sm">Uptime</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">24/7</div>
                <div className="text-sm">Support</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">10+</div>
                <div className="text-sm">Years Experience</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Enhanced Footer */}
      <footer className="bg-gray-900 text-white">
        <div className="container mx-auto px-6 py-16">
          <div className="grid md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl flex items-center justify-center mr-4">
                  <Zap className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-2xl font-bold">LAME</h3>
              </div>
              <p className="text-gray-400 mb-6 max-w-md leading-relaxed">
                Revolutionizing chemical logistics with cutting-edge ERP solutions for safer, 
                compliant operations. Join thousands of companies optimizing their logistics.
              </p>
              <div className="flex space-x-4">
                <Button variant="outline" size="sm" className="text-gray-300 border-gray-600 hover:bg-gray-800">
                  LinkedIn
                </Button>
                <Button variant="outline" size="sm" className="text-gray-300 border-gray-600 hover:bg-gray-800">
                  Twitter
                </Button>
              </div>
            </div>
            
            <div>
              <h4 className="text-lg font-semibold mb-6 text-white">Contact</h4>
              <div className="text-gray-400 space-y-3">
                <p className="flex items-center">
                  <span className="mr-3">📍</span>
                  Mumbai, Maharashtra, India
                </p>
                <p className="flex items-center">
                  <span className="mr-3">📞</span>
                  +91 98765 43210
                </p>
                <p className="flex items-center">
                  <span className="mr-3">✉️</span>
                  info@chemtrans.co.in
                </p>
              </div>
            </div>
            
            <div>
              <h4 className="text-lg font-semibold mb-6 text-white">Services</h4>
              <ul className="text-gray-400 space-y-3">
                <li className="hover:text-white transition-colors cursor-pointer">Chemical Transportation</li>
                <li className="hover:text-white transition-colors cursor-pointer">Compliance Management</li>
                <li className="hover:text-white transition-colors cursor-pointer">Fleet Optimization</li>
                <li className="hover:text-white transition-colors cursor-pointer">Safety Training</li>
                <li className="hover:text-white transition-colors cursor-pointer">Regulatory Consulting</li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-12 pt-8 text-center">
            <p className="text-gray-400">
              © 2024 LAME Novoup Solutions Pvt Ltd. All rights reserved.
            </p>
          </div>
        </div>
      </footer>

      {/* Demo Video Modal */}
      <DemoVideoModal 
        isOpen={isDemoModalOpen} 
        onClose={() => setIsDemoModalOpen(false)} 
      />
    </div>
  );
};

export default LandingPage;
