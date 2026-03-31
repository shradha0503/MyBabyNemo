import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

export default function AuthPage() {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: ""
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (isLogin) {
      // Login logic
      console.log("Login with:", formData.email, formData.password);
      alert("Login successful! (Demo mode)");
      navigate("/profile");
    } else {
      // Sign up logic
      if (formData.password !== formData.confirmPassword) {
        alert("Passwords don't match!");
        return;
      }
      console.log("Sign up with:", formData);
      alert("Sign up successful! (Demo mode)");
      setIsLogin(true);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen" style={{ backgroundColor: '#EDE8F5' }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="rounded-2xl p-8 w-full max-w-md shadow-xl"
        style={{ backgroundColor: 'white', border: '2px solid #ADBBDA' }}
      >
        {/* Logo/Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center shadow-lg" style={{ backgroundColor: '#3D52A0' }}>
            <span className="text-white font-bold text-2xl">W</span>
          </div>
          <h2 className="text-3xl font-bold mb-2" style={{ color: '#3D52A0' }}>
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </h2>
          <p style={{ color: '#8697C4' }}>
            {isLogin ? 'Sign in to your crypto wallet' : 'Start your crypto journey today'}
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex gap-2 mb-6 p-1 rounded-xl" style={{ backgroundColor: '#F8F9FA' }}>
          <button
            type="button"
            onClick={() => setIsLogin(true)}
            className="flex-1 py-2 rounded-lg font-semibold transition-all duration-300"
            style={{
              backgroundColor: isLogin ? '#3D52A0' : 'transparent',
              color: isLogin ? 'white' : '#8697C4'
            }}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => setIsLogin(false)}
            className="flex-1 py-2 rounded-lg font-semibold transition-all duration-300"
            style={{
              backgroundColor: !isLogin ? '#3D52A0' : 'transparent',
              color: !isLogin ? 'white' : '#8697C4'
            }}
          >
            Sign Up
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name field (only for signup) */}
          {!isLogin && (
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: '#3D52A0' }}>
                Full Name
              </label>
              <input
                type="text"
                placeholder="Enter your full name"
                className="w-full px-4 py-3 rounded-xl transition-all duration-300 focus:outline-none"
                style={{
                  border: '2px solid #8697C4',
                  backgroundColor: '#F8F9FA',
                  color: '#3D52A0'
                }}
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
          )}

          {/* Email field */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#3D52A0' }}>
              Email Address
            </label>
            <input
              type="email"
              placeholder="Enter your email"
              className="w-full px-4 py-3 rounded-xl transition-all duration-300 focus:outline-none"
              style={{
                border: '2px solid #8697C4',
                backgroundColor: '#F8F9FA',
                color: '#3D52A0'
              }}
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
          </div>

          {/* Password field */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#3D52A0' }}>
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                className="w-full px-4 py-3 rounded-xl transition-all duration-300 focus:outline-none pr-12"
                style={{
                  border: '2px solid #8697C4',
                  backgroundColor: '#F8F9FA',
                  color: '#3D52A0'
                }}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm font-medium"
                style={{ color: '#7091E6' }}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {/* Confirm Password field (only for signup) */}
          {!isLogin && (
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: '#3D52A0' }}>
                Confirm Password
              </label>
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Confirm your password"
                className="w-full px-4 py-3 rounded-xl transition-all duration-300 focus:outline-none"
                style={{
                  border: '2px solid #8697C4',
                  backgroundColor: '#F8F9FA',
                  color: '#3D52A0'
                }}
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                required
              />
            </div>
          )}

          {/* Forgot Password (only for login) */}
          {isLogin && (
            <div className="text-right">
              <button
                type="button"
                className="text-sm font-medium hover:underline"
                style={{ color: '#7091E6' }}
                onClick={() => alert('Password reset feature coming soon!')}
              >
                Forgot Password?
              </button>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full py-3 rounded-xl font-semibold text-white transition-all duration-300 hover:opacity-90 hover:scale-105 shadow-md"
            style={{ backgroundColor: '#3D52A0' }}
          >
            {isLogin ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        {/* Social Login */}
        <div className="mt-6">
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t" style={{ borderColor: '#ADBBDA' }}></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white" style={{ color: '#8697C4' }}>Or continue with</span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => alert('Google login coming soon!')}
              className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-medium transition-all duration-300 hover:scale-105"
              style={{ backgroundColor: '#F8F9FA', color: '#3D52A0', border: '1px solid #ADBBDA' }}
            >
              <span className="text-xl">G</span>
              Google
            </button>
            <button
              type="button"
              onClick={() => alert('GitHub login coming soon!')}
              className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-medium transition-all duration-300 hover:scale-105"
              style={{ backgroundColor: '#F8F9FA', color: '#3D52A0', border: '1px solid #ADBBDA' }}
            >
              <span className="text-xl">⚡</span>
              GitHub
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
