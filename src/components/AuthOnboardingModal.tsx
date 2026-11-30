import React, { useState } from 'react';
import { signInWithPopup, type User } from 'firebase/auth';
import { ShieldCheck, Sprout, ShoppingBag, X, AlertCircle } from 'lucide-react';
import { auth, googleProvider, ADMIN_EMAIL } from '../lib/firebase';
import { registerOrUpdateUserProfile } from '../lib/agriService';
import type { Language, UserProfile, UserRole } from '../types/agri';

interface AuthOnboardingModalProps {
  initialRole: UserRole;
  language: Language;
  firebaseUser: User | null;
  existingProfile: UserProfile | null;
  onClose: () => void;
  onCompleted: () => void;
}

export const AuthOnboardingModal: React.FC<AuthOnboardingModalProps> = ({
  initialRole,
  language,
  firebaseUser,
  existingProfile,
  onClose,
  onCompleted,
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const [fullName, setFullName] = useState(
    existingProfile?.fullName || firebaseUser?.displayName || '',
  );
  const [phone, setPhone] = useState(existingProfile?.phone || '');
  const [villageDistrict, setVillageDistrict] = useState(
    existingProfile?.villageDistrict || 'Mandya',
  );
  const [stateName, setStateName] = useState(existingProfile?.state || 'Karnataka');
  const [location, setLocation] = useState(existingProfile?.location || 'Bengaluru, Karnataka');
  const [preferredLanguage, setPreferredLanguage] = useState<Language>(
    existingProfile?.preferredLanguage || language,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isKn = preferredLanguage === 'kn';

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!fullName && cred.user.displayName) {
        setFullName(cred.user.displayName);
      }
      if (selectedRole === 'admin') {
        if (cred.user.email !== ADMIN_EMAIL) {
          setError(
            `Administrator access is restricted to authorized admin accounts (${ADMIN_EMAIL}). Signed in as ${cred.user.email || 'unknown'}.`,
          );
        } else {
          await registerOrUpdateUserProfile({
            uid: cred.user.uid,
            role: 'admin',
            fullName: cred.user.displayName || 'AgriConnect Admin',
            phone: phone || '9900000000',
            email: cred.user.email,
            location: 'Bengaluru HQ',
            preferredLanguage,
          });
          onCompleted();
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!firebaseUser) {
      setError('Please sign in with Google first.');
      return;
    }

    if (selectedRole === 'admin' && firebaseUser.email !== ADMIN_EMAIL) {
      setError(`Unauthorized: Administrator portal is restricted to ${ADMIN_EMAIL}.`);
      return;
    }

    if (fullName.trim().length < 2) {
      setError('Please enter your full name or business name (at least 2 characters).');
      return;
    }
    if (phone.trim().length < 6) {
      setError('Please enter a valid contact phone number.');
      return;
    }
    if (selectedRole === 'farmer' && (!villageDistrict.trim() || !stateName.trim())) {
      setError('Please enter your village/district and state.');
      return;
    }
    if (selectedRole === 'buyer' && !location.trim()) {
      setError('Please enter your trading location.');
      return;
    }

    setLoading(true);
    try {
      await registerOrUpdateUserProfile({
        uid: firebaseUser.uid,
        role: selectedRole,
        fullName,
        phone,
        email: firebaseUser.email || '',
        villageDistrict: selectedRole === 'farmer' ? villageDistrict : undefined,
        state: selectedRole === 'farmer' ? stateName : undefined,
        location: selectedRole === 'buyer' ? location : undefined,
        preferredLanguage,
      });
      onCompleted();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#11261B]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-[#E3DDD0] rounded-xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#11261B]">
              {isKn ? 'AgriConnect AI ಖಾತೆ ಪ್ರವೇಶ' : 'AgriConnect AI Account Portal'}
            </h2>
            <p className="text-sm text-[#4A5E52] mt-1">
              {isKn
                ? 'ನಿಮ್ಮ ಪಾತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ ಮತ್ತು ಗೂಗಲ್ ಮೂಲಕ ನೋಂದಾಯಿಸಿ.'
                : 'Select your portal role and sign in securely with Firebase Authentication.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-[#4A5E52] hover:text-[#11261B] rounded-lg hover:bg-[#FAF8F3] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Role Selector Tabs */}
        <div className="grid grid-cols-3 gap-2 p-1 bg-[#FAF8F3] border border-[#E3DDD0] rounded-lg mb-6">
          <button
            type="button"
            onClick={() => {
              setSelectedRole('farmer');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              selectedRole === 'farmer'
                ? 'bg-[#1B4D3E] text-white'
                : 'text-[#4A5E52] hover:text-[#11261B]'
            }`}
          >
            <Sprout className="w-3.5 h-3.5" />
            {isKn ? 'ರೈತ' : 'Farmer'}
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedRole('buyer');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              selectedRole === 'buyer'
                ? 'bg-[#1B4D3E] text-white'
                : 'text-[#4A5E52] hover:text-[#11261B]'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {isKn ? 'ಖರೀದಿದಾರ' : 'Buyer'}
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedRole('admin');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              selectedRole === 'admin'
                ? 'bg-[#1B4D3E] text-white'
                : 'text-[#4A5E52] hover:text-[#11261B]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            {isKn ? 'ನಿರ್ವಾಹಕ' : 'Admin'}
          </button>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {!firebaseUser ? (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-[#FAF8F3] border border-[#E3DDD0] text-xs text-[#4A5E52] leading-relaxed">
              {selectedRole === 'farmer' &&
                (isKn
                  ? 'ರೈತ ಪೋರ್ಟಲ್: ಬೆಳೆಗಳನ್ನು ಪಟ್ಟಿ ಮಾಡಿ, ಬಿಡ್‌ಗಳನ್ನು ಪರಿಶೀಲಿಸಿ, ವಹಿವಾಟು ದೃಢೀಕರಿಸಿ ಮತ್ತು ಬಹುಮಾನ ಅಂಕಗಳನ್ನು ಗಳಿಸಿ.'
                  : 'Farmer Portal: List harvests, review competitive buyer bids, confirm sales, and earn demo reward points.')}
              {selectedRole === 'buyer' &&
                (isKn
                  ? 'ಖರೀದಿದಾರ ಪೋರ್ಟಲ್: ನೇರ ರೈತ ಬೆಳೆಗಳನ್ನು ಹುಡುಕಿ, ಬಿಡ್ ಸಲ್ಲಿಸಿ ಮತ್ತು ಡೆಮೊ ವ್ಯಾಲೆಟ್ ನಿರ್ವಹಿಸಿ.'
                  : 'Buyer Portal: Browse direct farm crops, submit competitive bids, and manage your demonstration prepaid wallet.')}
              {selectedRole === 'admin' &&
                `Administrator Portal: Restricted to authorized admin account (${ADMIN_EMAIL}) for user and listing oversight.`}
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="w-full py-3 px-4 bg-[#1B4D3E] text-white text-sm font-semibold rounded-lg hover:bg-[#143D29] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading
                ? isKn
                  ? 'ಸೈನ್ ಇನ್ ಆಗುತ್ತಿದೆ...'
                  : 'Signing in...'
                : isKn
                  ? 'ಗೂಗಲ್ ಮೂಲಕ ಮುಂದುವರಿಸಿ'
                  : 'Continue with Google'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmitProfile} className="space-y-4">
            <div className="p-3 rounded-lg bg-[#F0F7F2] border border-[#CFE4D5] text-xs text-[#143D29] flex items-center justify-between">
              <span>
                Signed in: <strong>{firebaseUser.email}</strong>
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2F4A3B] mb-1.5">
                {selectedRole === 'buyer'
                  ? isKn
                    ? 'ಹೆಸರು ಅಥವಾ ವ್ಯಾಪಾರದ ಹೆಸರು'
                    : 'Full Name or Business Name'
                  : isKn
                    ? 'ಪೂರ್ಣ ಹೆಸರು'
                    : 'Full Name'}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={selectedRole === 'buyer' ? 'e.g. FreshHarvest Agro Traders' : 'e.g. Ramesh Gowda'}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D5CEBE] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#2F4A3B] mb-1.5">
                  {isKn ? 'ಫೋನ್ ಸಂಖ್ಯೆ' : 'Phone Number'}
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98450 12345"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D5CEBE] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2F4A3B] mb-1.5">
                  {isKn ? 'ಇಮೇಲ್' : 'Email'}
                </label>
                <input
                  type="email"
                  disabled
                  value={firebaseUser.email || ''}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E3DDD0] text-[#5C7064] rounded-lg"
                />
              </div>
            </div>

            {selectedRole === 'farmer' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#2F4A3B] mb-1.5">
                    {isKn ? 'ಗ್ರಾಮ ಮತ್ತು ಜಿಲ್ಲೆ' : 'Village & District'}
                  </label>
                  <input
                    type="text"
                    required
                    value={villageDistrict}
                    onChange={(e) => setVillageDistrict(e.target.value)}
                    placeholder="e.g. Maddur, Mandya"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D5CEBE] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2F4A3B] mb-1.5">
                    {isKn ? 'ರಾಜ್ಯ' : 'State'}
                  </label>
                  <input
                    type="text"
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="Karnataka"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D5CEBE] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                  />
                </div>
              </div>
            )}

            {selectedRole === 'buyer' && (
              <div>
                <label className="block text-xs font-semibold text-[#2F4A3B] mb-1.5">
                  {isKn ? 'ಸ್ಥಳ' : 'Business Location'}
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Yeshwanthpur APMC, Bengaluru"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D5CEBE] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#2F4A3B] mb-1.5">
                {isKn ? 'ಆದ್ಯತೆಯ ಭಾಷೆ' : 'Preferred Language'}
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as Language)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D5CEBE] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
              >
                <option value="en">English</option>
                <option value="kn">ಕನ್ನಡ (Kannada)</option>
              </select>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-[#4A5E52] hover:text-[#11261B] cursor-pointer"
              >
                {isKn ? 'ರದ್ದುಮಾಡಿ' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2.5 bg-[#1B4D3E] text-white text-sm font-semibold rounded-lg hover:bg-[#143D29] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {loading
                  ? isKn
                    ? 'ಉಳಿಸಲಾಗುತ್ತಿದೆ...'
                    : 'Saving...'
                  : isKn
                    ? 'ಪ್ರೊಫೈಲ್ ಉಳಿಸಿ ಮತ್ತು ಪ್ರವೇಶಿಸಿ'
                    : 'Save & Enter Workspace'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
