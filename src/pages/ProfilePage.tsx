import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

export default function ProfilePage() {
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [userData, setUserData] = useState({
    name: "John Doe",
    email: "john.doe@example.com",
    walletAddress: "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb"
  });

  const handleSave = () => {
    setIsEditing(false);
    alert('Profile updated successfully!');
    console.log('Updated user data:', userData);
  };

  const handleLogout = () => {
    if (confirm('Are you sure you want to logout?')) {
      alert('Logged out successfully!');
      navigate("/auth");
    }
  };

  const handleAvatarUpload = () => {
    alert('Avatar upload feature coming soon!');
  };

  return (
    <main className="min-h-screen pt-24 pb-12" style={{ backgroundColor: '#EDE8F5' }}>
      <div className="container mx-auto px-4 max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-3xl font-bold mb-8" style={{ color: '#3D52A0' }}>
            My Profile
          </h1>

          {/* Profile Card */}
          <div className="rounded-2xl p-8 mb-6 shadow-xl" style={{ backgroundColor: 'white', border: '2px solid #ADBBDA' }}>
            {/* Avatar Section */}
            <div className="flex flex-col md:flex-row items-center gap-6 mb-8">
              <div className="relative">
                <div 
                  className="w-32 h-32 rounded-full border-4 shadow-lg flex items-center justify-center text-4xl font-bold text-white"
                  style={{ borderColor: '#3D52A0', backgroundColor: '#7091E6' }}
                >
                  {userData.name.charAt(0)}
                </div>
                <button
                  onClick={handleAvatarUpload}
                  className="absolute bottom-0 right-0 w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition-all duration-300 hover:scale-110"
                  style={{ backgroundColor: '#3D52A0' }}
                >
                  <span className="text-white text-xl">📷</span>
                </button>
              </div>
              
              <div className="flex-1 text-center md:text-left">
                <h2 className="text-2xl font-bold mb-2" style={{ color: '#3D52A0' }}>
                  {userData.name}
                </h2>
                <p className="mb-4" style={{ color: '#8697C4' }}>
                  {userData.email}
                </p>
                <button
                  onClick={() => isEditing ? handleSave() : setIsEditing(true)}
                  className="px-6 py-2 rounded-xl font-semibold transition-all duration-300 hover:opacity-90 hover:scale-105 shadow-md"
                  style={{ backgroundColor: '#7091E6', color: 'white' }}
                >
                  {isEditing ? 'Save Changes' : 'Edit Profile'}
                </button>
              </div>
            </div>

            {/* Profile Information */}
            <div className="space-y-4">
              <div className="p-4 rounded-xl" style={{ backgroundColor: '#F8F9FA' }}>
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-2xl">👤</span>
                  <span className="font-semibold" style={{ color: '#3D52A0' }}>Full Name</span>
                </div>
                {isEditing ? (
                  <input
                    type="text"
                    value={userData.name}
                    onChange={(e) => setUserData({ ...userData, name: e.target.value })}
                    className="w-full p-2 rounded-lg border-2 focus:outline-none"
                    style={{ borderColor: '#8697C4', color: '#3D52A0' }}
                  />
                ) : (
                  <p style={{ color: '#8697C4' }}>{userData.name}</p>
                )}
              </div>

              <div className="p-4 rounded-xl" style={{ backgroundColor: '#F8F9FA' }}>
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-2xl">📧</span>
                  <span className="font-semibold" style={{ color: '#3D52A0' }}>Email Address</span>
                </div>
                {isEditing ? (
                  <input
                    type="email"
                    value={userData.email}
                    onChange={(e) => setUserData({ ...userData, email: e.target.value })}
                    className="w-full p-2 rounded-lg border-2 focus:outline-none"
                    style={{ borderColor: '#8697C4', color: '#3D52A0' }}
                  />
                ) : (
                  <p style={{ color: '#8697C4' }}>{userData.email}</p>
                )}
              </div>

              <div className="p-4 rounded-xl" style={{ backgroundColor: '#F8F9FA' }}>
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-2xl">💼</span>
                  <span className="font-semibold" style={{ color: '#3D52A0' }}>Wallet Address</span>
                </div>
                <p className="font-mono text-sm break-all" style={{ color: '#8697C4' }}>
                  {userData.walletAddress}
                </p>
              </div>
            </div>
          </div>

          {/* Settings Cards */}
          <div className="grid md:grid-cols-2 gap-6 mb-6">
            {/* Security */}
            <div 
              className="rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow duration-300 cursor-pointer"
              style={{ backgroundColor: 'white', border: '2px solid #ADBBDA' }}
              onClick={() => alert('Security settings coming soon!')}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl" style={{ backgroundColor: '#3D52A0' }}>
                  🔒
                </div>
                <h3 className="text-xl font-bold" style={{ color: '#3D52A0' }}>Security</h3>
              </div>
              <p className="mb-4" style={{ color: '#8697C4' }}>
                Manage your password and two-factor authentication
              </p>
              <button
                className="px-4 py-2 rounded-xl font-semibold transition-all duration-300 hover:opacity-90"
                style={{ backgroundColor: '#ADBBDA', color: '#3D52A0' }}
              >
                Manage Security
              </button>
            </div>

            {/* Notifications */}
            <div 
              className="rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow duration-300 cursor-pointer"
              style={{ backgroundColor: 'white', border: '2px solid #ADBBDA' }}
              onClick={() => alert('Notification settings coming soon!')}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl" style={{ backgroundColor: '#7091E6' }}>
                  🔔
                </div>
                <h3 className="text-xl font-bold" style={{ color: '#3D52A0' }}>Notifications</h3>
              </div>
              <p className="mb-4" style={{ color: '#8697C4' }}>
                Configure your notification preferences
              </p>
              <button
                className="px-4 py-2 rounded-xl font-semibold transition-all duration-300 hover:opacity-90"
                style={{ backgroundColor: '#ADBBDA', color: '#3D52A0' }}
              >
                Manage Notifications
              </button>
            </div>
          </div>

          {/* Logout Button */}
          <div className="rounded-2xl p-6 shadow-lg" style={{ backgroundColor: 'white', border: '2px solid #ADBBDA' }}>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-3 px-6 py-3 rounded-xl font-semibold text-white transition-all duration-300 hover:opacity-90 hover:scale-105 shadow-md"
              style={{ backgroundColor: '#DC3545' }}
            >
              <span className="text-xl">🚪</span>
              Logout
            </button>
          </div>
        </motion.div>
      </div>
    </main>
  );
}
