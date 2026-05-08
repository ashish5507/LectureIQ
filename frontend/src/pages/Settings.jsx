import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import { useAuth } from '../hooks/useAuth';
import useStore from '../store/useStore';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

export default function Settings() {
    const navigate = useNavigate();
    const { user } = useStore();
    const { logout, updateProfile, updatePassword } = useAuth();

    const [activeTab, setActiveTab] = useState('profile');

    const [fullName, setFullName] = useState(user?.full_name || '');
    const [isSavingProfile, setIsSavingProfile] = useState(false);

    const [newPassword, setNewPassword] = useState('');
    const [isSavingPassword, setIsSavingPassword] = useState(false);

    const handleProfileUpdate = async (e) => {
        e.preventDefault();
        if (!user?.id) return;
        setIsSavingProfile(true);
        await updateProfile(user.id, fullName);
        setIsSavingProfile(false);
    };

    const handlePasswordUpdate = async (e) => {
        e.preventDefault();
        setIsSavingPassword(true);
        const success = await updatePassword(newPassword);
        if (success) setNewPassword('');
        setIsSavingPassword(false);
    };

    return (
        <div className="min-h-screen bg-cream flex overflow-hidden">
            <Sidebar lectures={[]} isLoading={false} onSelectLecture={() => navigate('/dashboard')} />

            <main className="flex-1 ml-[260px] flex flex-col h-screen relative bg-pattern-plus">
                <div className="sticky top-0 z-20 glass-panel border-b border-line shrink-0 shadow-sm">
                    <div className="flex items-center justify-between px-10 h-16 max-w-5xl mx-auto w-full">
                        <h1 className="text-sm font-semibold tracking-wide text-forest uppercase">Account Settings</h1>
                        <button onClick={logout} className="text-sm text-slate hover:text-red transition-colors font-medium">Log out</button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto px-10 py-12 relative z-10">
                    <div className="max-w-4xl mx-auto flex flex-col md:flex-row gap-12">

                        <div className="w-full md:w-64 shrink-0">
                            <h2 className="text-2xl font-bold text-ink mb-6">Settings</h2>
                            <nav className="space-y-1">
                                <button
                                    onClick={() => setActiveTab('profile')}
                                    className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${activeTab === 'profile' ? 'bg-forest text-white shadow-md' : 'text-slate hover:bg-sand hover:text-ink'}`}
                                >
                                    My Profile
                                </button>
                                <button
                                    onClick={() => setActiveTab('security')}
                                    className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${activeTab === 'security' ? 'bg-forest text-white shadow-md' : 'text-slate hover:bg-sand hover:text-ink'}`}
                                >
                                    Security
                                </button>
                            </nav>
                        </div>

                        <div className="flex-1">
                            {activeTab === 'profile' && (
                                <div className="bg-white border border-line rounded-3xl p-8 shadow-premium">
                                    <div className="flex items-center gap-6 mb-8 pb-8 border-b border-line">
                                        <div className="w-20 h-20 rounded-full bg-forest/10 border-2 border-forest/20 flex items-center justify-center text-forest text-2xl font-bold shadow-sm">
                                            {user?.full_name?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || 'U'}
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-bold text-ink">Avatar Image</h3>
                                            <p className="text-sm text-slate mt-1">Your avatar is generated from your name.</p>
                                        </div>
                                    </div>

                                    <form onSubmit={handleProfileUpdate} className="max-w-md space-y-6">
                                        <Input
                                            label="Full Name"
                                            value={fullName}
                                            onChange={(e) => setFullName(e.target.value)}
                                        />
                                        <div>
                                            <label className="block text-sm font-medium text-ink mb-1.5">Email Address</label>
                                            <input
                                                type="email"
                                                value={user?.email || ''}
                                                disabled
                                                className="w-full px-3 py-2.5 bg-sand/50 border border-line rounded-xl text-slate text-sm cursor-not-allowed"
                                            />
                                            <p className="text-xs text-muted mt-2">Email addresses cannot be changed directly.</p>
                                        </div>
                                        <Button type="submit" variant="primary" loading={isSavingProfile} className="mt-4 shadow-sm py-2 px-6">
                                            Save Changes
                                        </Button>
                                    </form>
                                </div>
                            )}

                            {activeTab === 'security' && (
                                <div className="bg-white border border-line rounded-3xl p-8 shadow-premium">
                                    <h3 className="text-xl font-bold text-ink mb-2">Change Password</h3>
                                    <p className="text-sm text-slate mb-8">Ensure your account is using a long, random password to stay secure.</p>

                                    <form onSubmit={handlePasswordUpdate} className="max-w-md space-y-6">
                                        <Input
                                            label="New Password"
                                            type="password"
                                            placeholder="Enter new password"
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            required
                                        />
                                        <Button type="submit" variant="primary" loading={isSavingPassword} className="mt-4 shadow-sm py-2 px-6">
                                            Update Password
                                        </Button>
                                    </form>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}