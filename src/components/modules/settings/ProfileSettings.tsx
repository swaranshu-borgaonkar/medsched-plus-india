import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import { supabase, handleSupabaseError } from '../../../lib/supabase';
import { Button, Input, Card, CardHeader, CardTitle, CardContent } from '../../ui';
import { ResponsiveContainer } from '../../ui';
import { InlineSpinner } from '../../common';
import { 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar,
  Shield,
  Camera,
  Save,
  Eye,
  EyeOff,
  Key,
  Bell,
  Globe,
  Palette,
  Settings as SettingsIcon
} from 'lucide-react';

interface UserProfile {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  phone: string;
  role: string;
  profile_photo?: string;
  language_preference?: string;
  preferred_language?: string;
  timezone?: string;
  created_at: string;
  updated_at: string;
  // Additional fields that might be in related tables or preferences
  date_of_birth?: string;
  gender?: 'male' | 'female' | 'other';
  address?: string;
  emergency_contact?: string;
  blood_group?: string;
  abha_id?: string;
  languages_spoken?: string[];
  preferences?: {
    theme: 'light' | 'dark' | 'system';
    language: string;
    notifications: {
      email: boolean;
      sms: boolean;
      push: boolean;
    };
    privacy: {
      profile_visibility: 'public' | 'private' | 'restricted';
      data_sharing: boolean;
    };
  };
}

const ProfileSettings: React.FC = () => {
  const { profile: authProfile, updateProfile } = useAuth();
  const { actualTheme } = useTheme();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('personal');
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });

  useEffect(() => {
    if (authProfile) {
      fetchProfile();
    }
  }, [authProfile]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', authProfile?.user_id)
        .single();

      if (error) throw error;

      setProfile({
        ...data,
        preferences: data.preferences || {
          theme: 'light',
          language: data.language_preference || data.preferred_language || 'en',
          notifications: { email: true, sms: true, push: true },
          privacy: { profile_visibility: 'restricted', data_sharing: false }
        }
      });
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!profile) return;

    try {
      setSaving(true);
      
      // First, try to update the profile
      const { error: updateError } = await supabase
        .from('user_profiles')
        .update({
          first_name: profile.first_name,
          last_name: profile.last_name,
          phone: profile.phone,
          language_preference: profile.preferences?.language,
          preferred_language: profile.preferences?.language,
          timezone: profile.timezone,
          profile_photo: profile.profile_photo,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', profile.user_id);

      // If update fails because profile doesn't exist, create it
      if (updateError) {
        console.log('Update failed, trying to create profile:', updateError);
        
        const { error: insertError } = await supabase
          .from('user_profiles')
          .insert({
            user_id: profile.user_id,
            email: authProfile?.email || 'user@example.com',
            first_name: profile.first_name,
            last_name: profile.last_name,
            phone: profile.phone,
            role: profile.role || 'patient',
            language_preference: profile.preferences?.language,
            preferred_language: profile.preferences?.language,
            timezone: profile.timezone,
            profile_photo: profile.profile_photo,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });

        if (insertError) {
          console.error('Both update and insert failed:', { updateError, insertError });
          throw insertError;
        }
        
        console.log('Profile created successfully');
      }

      // Update auth context
      updateProfile({
        ...authProfile!,
        first_name: profile.first_name,
        last_name: profile.last_name,
        phone: profile.phone
      });

      alert('Profile updated successfully!');
    } catch (error) {
      console.error('Error updating profile:', error);
      alert(handleSupabaseError(error as Error));
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      alert('New passwords do not match!');
      return;
    }

    if (passwordData.newPassword.length < 8) {
      alert('Password must be at least 8 characters long!');
      return;
    }

    try {
      setSaving(true);
      const { error } = await supabase.auth.updateUser({
        password: passwordData.newPassword
      });

      if (error) throw error;

      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setShowChangePassword(false);
      alert('Password updated successfully!');
    } catch (error) {
      console.error('Error updating password:', error);
      alert(handleSupabaseError(error as Error));
    } finally {
      setSaving(false);
    }
  };

  const updateProfileField = (field: keyof UserProfile, value: any) => {
    if (!profile) return;
    setProfile({ ...profile, [field]: value });
  };

  const updatePreferences = (section: string, field: string, value: any) => {
    if (!profile?.preferences) return;
    setProfile({
      ...profile,
      preferences: {
        ...profile.preferences,
        [section]: {
          ...profile.preferences[section as keyof typeof profile.preferences],
          [field]: value
        }
      }
    });
  };

  if (loading) {
    return (
      <ResponsiveContainer>
        <InlineSpinner text="Loading profile..." />
      </ResponsiveContainer>
    );
  }

  if (!profile) {
    return (
      <ResponsiveContainer>
        <div className="text-center py-12">
          <User className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Profile Not Found</h3>
          <p className="text-gray-600">Unable to load profile information.</p>
        </div>
      </ResponsiveContainer>
    );
  }

  const tabs = [
    { id: 'personal', name: 'Personal Info', icon: User },
    { id: 'professional', name: 'Professional', icon: Shield },
    { id: 'security', name: 'Security', icon: Key },
    { id: 'preferences', name: 'Preferences', icon: SettingsIcon },
    { id: 'privacy', name: 'Privacy', icon: Eye },
  ];

  return (
    <ResponsiveContainer>
      <div className="mb-8">
        <h1 className={`text-3xl font-bold flex items-center ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
          <SettingsIcon className="w-8 h-8 mr-3 text-blue-600" />
          Profile Settings
        </h1>
        <p className="text-gray-600 mt-2">Manage your account settings and preferences</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Profile Photo & Quick Info */}
        <div className="lg:w-1/4">
          <Card className="mb-6">
            <CardContent className="p-6 text-center">
              <div className="relative inline-block mb-4">
                <div className={`w-24 h-24 rounded-full flex items-center justify-center text-2xl font-bold ${actualTheme === 'dark' ? 'bg-blue-600 text-white' : 'bg-blue-500 text-white'}`}>
                  {profile.first_name?.[0]}{profile.last_name?.[0]}
                </div>
                <button className="absolute bottom-0 right-0 w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white hover:bg-blue-700 transition-colors">
                  <Camera className="w-4 h-4" />
                </button>
              </div>
              <h3 className="font-semibold text-lg">{profile.first_name} {profile.last_name}</h3>
              <p className="text-sm text-gray-600 capitalize">{profile.role}</p>
              <p className="text-xs text-gray-500 mt-1">ID: {profile.user_id.slice(0, 8)}...</p>
            </CardContent>
          </Card>

          {/* Tab Navigation */}
          <nav className="space-y-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center px-4 py-3 text-left rounded-xl transition-all duration-200 ${
                    activeTab === tab.id
                      ? `${actualTheme === 'dark' ? 'bg-blue-600 text-white' : 'bg-blue-500 text-white'} shadow-lg`
                      : `${actualTheme === 'dark' ? 'text-gray-200 hover:bg-gray-700 hover:text-blue-400' : 'text-gray-700 hover:bg-blue-50 hover:text-blue-600'}`
                  }`}
                >
                  <Icon className="w-5 h-5 mr-3" />
                  <span className="font-medium">{tab.name}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Main Content */}
        <div className="lg:w-3/4">
          {activeTab === 'personal' && (
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      First Name *
                    </label>
                    <Input
                      value={profile.first_name}
                      onChange={(e) => updateProfileField('first_name', e.target.value)}
                      placeholder="Enter first name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Last Name *
                    </label>
                    <Input
                      value={profile.last_name}
                      onChange={(e) => updateProfileField('last_name', e.target.value)}
                      placeholder="Enter last name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Role
                    </label>
                    <Input
                      value={profile.role}
                      disabled
                      className="bg-gray-50 capitalize"
                    />
                    <p className="text-xs text-gray-500 mt-1">Role cannot be changed</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone Number *
                    </label>
                    <Input
                      value={profile.phone}
                      onChange={(e) => updateProfileField('phone', e.target.value)}
                      placeholder="Enter phone number"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Date of Birth
                    </label>
                    <Input
                      type="date"
                      value={profile.date_of_birth}
                      onChange={(e) => updateProfileField('date_of_birth', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Gender
                    </label>
                    <select
                      value={profile.gender || ''}
                      onChange={(e) => updateProfileField('gender', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select Gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Blood Group
                    </label>
                    <select
                      value={profile.blood_group || ''}
                      onChange={(e) => updateProfileField('blood_group', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select Blood Group</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ABHA ID
                    </label>
                    <Input
                      value={profile.abha_id || ''}
                      onChange={(e) => updateProfileField('abha_id', e.target.value)}
                      placeholder="Enter ABHA ID"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Address
                  </label>
                  <textarea
                    value={profile.address || ''}
                    onChange={(e) => updateProfileField('address', e.target.value)}
                    placeholder="Enter complete address"
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Emergency Contact
                  </label>
                  <Input
                    value={profile.emergency_contact || ''}
                    onChange={(e) => updateProfileField('emergency_contact', e.target.value)}
                    placeholder="Emergency contact number"
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'professional' && profile.role !== 'patient' && (
            <Card>
              <CardHeader>
                <CardTitle>Professional Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <h4 className="font-medium text-blue-900 mb-2">📋 Professional Details</h4>
                  <p className="text-sm text-blue-700">
                    Professional information like specialization, license number, and qualifications 
                    are managed separately in your doctor profile. These cannot be edited from here.
                  </p>
                  <p className="text-sm text-blue-600 mt-2">
                    Contact your administrator to update professional credentials.
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Profile Photo URL
                  </label>
                  <Input
                    value={profile.profile_photo || ''}
                    onChange={(e) => updateProfileField('profile_photo', e.target.value)}
                    placeholder="Enter profile photo URL"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Timezone
                  </label>
                  <select
                    value={profile.timezone || 'Asia/Kolkata'}
                    onChange={(e) => updateProfileField('timezone', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                    <option value="America/New_York">America/New_York (EST)</option>
                    <option value="Europe/London">Europe/London (GMT)</option>
                    <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                    <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
                  </select>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'security' && (
            <Card>
              <CardHeader>
                <CardTitle>Security Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <h4 className="font-medium">Password</h4>
                    <p className="text-sm text-gray-600">Change your account password</p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => setShowChangePassword(!showChangePassword)}
                  >
                    {showChangePassword ? 'Cancel' : 'Change Password'}
                  </Button>
                </div>

                {showChangePassword && (
                  <div className="space-y-4 p-4 border border-gray-200 rounded-lg">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Current Password
                      </label>
                      <div className="relative">
                        <Input
                          type={showPasswords.current ? 'text' : 'password'}
                          value={passwordData.currentPassword}
                          onChange={(e) => setPasswordData({...passwordData, currentPassword: e.target.value})}
                          placeholder="Enter current password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasswords({...showPasswords, current: !showPasswords.current})}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                        >
                          {showPasswords.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        New Password
                      </label>
                      <div className="relative">
                        <Input
                          type={showPasswords.new ? 'text' : 'password'}
                          value={passwordData.newPassword}
                          onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                          placeholder="Enter new password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasswords({...showPasswords, new: !showPasswords.new})}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                        >
                          {showPasswords.new ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Confirm New Password
                      </label>
                      <div className="relative">
                        <Input
                          type={showPasswords.confirm ? 'text' : 'password'}
                          value={passwordData.confirmPassword}
                          onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                          placeholder="Confirm new password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasswords({...showPasswords, confirm: !showPasswords.confirm})}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                        >
                          {showPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <Button
                      onClick={handleChangePassword}
                      disabled={saving || !passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword}
                      className="w-full"
                    >
                      {saving ? 'Updating...' : 'Update Password'}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {activeTab === 'preferences' && (
            <Card>
              <CardHeader>
                <CardTitle>Preferences</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h4 className="font-medium mb-4 flex items-center">
                    <Palette className="w-5 h-5 mr-2" />
                    Theme
                  </h4>
                  <div className="grid grid-cols-3 gap-3">
                    {['light', 'dark', 'system'].map((theme) => (
                      <button
                        key={theme}
                        onClick={() => updatePreferences('theme', 'theme', theme)}
                        className={`p-3 border-2 rounded-lg text-center capitalize transition-all ${
                          profile.preferences?.theme === theme
                            ? 'border-blue-500 bg-blue-50 text-blue-700'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        {theme}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-4 flex items-center">
                    <Globe className="w-5 h-5 mr-2" />
                    Language
                  </h4>
                  <select
                    value={profile.preferences?.language || 'en'}
                    onChange={(e) => updatePreferences('language', 'language', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="en">English</option>
                    <option value="hi">हिंदी (Hindi)</option>
                    <option value="mr">मराठी (Marathi)</option>
                    <option value="gu">ગુજરાતી (Gujarati)</option>
                    <option value="ta">தமிழ் (Tamil)</option>
                    <option value="te">తెలుగు (Telugu)</option>
                    <option value="kn">ಕನ್ನಡ (Kannada)</option>
                    <option value="ml">മലയാളം (Malayalam)</option>
                  </select>
                </div>

                <div>
                  <h4 className="font-medium mb-4 flex items-center">
                    <Bell className="w-5 h-5 mr-2" />
                    Notifications
                  </h4>
                  <div className="space-y-3">
                    {['email', 'sms', 'push'].map((type) => (
                      <label key={type} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={profile.preferences?.notifications?.[type as keyof typeof profile.preferences.notifications] || false}
                          onChange={(e) => updatePreferences('notifications', type, e.target.checked)}
                          className="mr-3 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <span className="capitalize">{type} Notifications</span>
                      </label>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'privacy' && (
            <Card>
              <CardHeader>
                <CardTitle>Privacy Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h4 className="font-medium mb-4">Profile Visibility</h4>
                  <div className="space-y-3">
                    {[
                      { value: 'public', label: 'Public', desc: 'Anyone can see your profile' },
                      { value: 'restricted', label: 'Restricted', desc: 'Only healthcare professionals can see your profile' },
                      { value: 'private', label: 'Private', desc: 'Only you can see your profile' }
                    ].map((option) => (
                      <label key={option.value} className="flex items-center">
                        <input
                          type="radio"
                          name="profile_visibility"
                          value={option.value}
                          checked={profile.preferences?.privacy?.profile_visibility === option.value}
                          onChange={(e) => updatePreferences('privacy', 'profile_visibility', e.target.value)}
                          className="mr-3 h-4 w-4 text-blue-600 focus:ring-blue-500"
                        />
                        <div>
                          <div className="font-medium">{option.label}</div>
                          <div className="text-sm text-gray-600">{option.desc}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={profile.preferences?.privacy?.data_sharing || false}
                      onChange={(e) => updatePreferences('privacy', 'data_sharing', e.target.checked)}
                      className="mr-3 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <div>
                      <div className="font-medium">Allow Data Sharing</div>
                      <div className="text-sm text-gray-600">Share anonymized data for research and healthcare improvement</div>
                    </div>
                  </label>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Save Button */}
          <div className="mt-8 flex justify-end">
            <Button
              onClick={handleSaveProfile}
              disabled={saving}
              size="lg"
              className="min-w-32"
            >
              {saving ? (
                <>
                  <InlineSpinner size="sm" className="mr-2" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </ResponsiveContainer>
  );
};

export default ProfileSettings;