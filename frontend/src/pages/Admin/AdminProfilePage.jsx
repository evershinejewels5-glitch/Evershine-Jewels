import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  Save,
  User,
  X,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { adminApi } from '../../services/jewelleryService'
import { getApiErrorMessage } from '../../services/api'
import { optimizeImageUrl } from '../../utils/formatters'

function PasswordInput({ label, value, onChange, placeholder, autoComplete }) {
  const [visible, setVisible] = useState(false)
  return (
    <div>
      <label className="block text-xs font-semibold tracking-wide text-[#3D352C] mb-1.5">
        {label}
      </label>
      <div className="relative flex items-center">
        <KeyRound
          className="w-4 h-4 text-[#9A742E] absolute left-3.5 pointer-events-none shrink-0"
          strokeWidth={1.75}
        />
        <input
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className="w-full min-h-[44px] pl-10 pr-10 py-2 bg-[#FCF9F3] border border-[#E8DDC8] rounded-xl text-base sm:text-sm text-[#252525] placeholder:text-[#9D9386] focus:outline-none focus:border-[#C49A4A] focus:bg-white transition-colors"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          className="absolute right-2.5 p-1.5 text-[#77716A] hover:text-[#252525] cursor-pointer"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  )
}

export default function AdminProfilePage() {
  const { admin, updateAdmin } = useAuth()

  const [isEditingProfile, setIsEditingProfile] = useState(false)
  const [name, setName] = useState(admin?.name || '')
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [profileStatus, setProfileStatus] = useState('')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordStatus, setPasswordStatus] = useState('')

  useEffect(() => {
    if (!isEditingProfile && admin) {
      setName(admin.name || '')
    }
  }, [admin, isEditingProfile])

  const adminInitial = (admin?.name || 'A').trim().charAt(0).toUpperCase()
  const avatarSrc = admin?.profile_image_url
    ? optimizeImageUrl(admin.profile_image_url)
    : ''

  const handleProfileSave = async (e) => {
    e.preventDefault()
    setProfileError('')
    setProfileStatus('')

    const trimmedName = name.trim()
    if (trimmedName.length < 2) {
      setProfileError('Admin name must be at least 2 characters.')
      return
    }

    setSavingProfile(true)
    try {
      const updated = await adminApi.updateProfile({
        name: trimmedName,
      })
      updateAdmin(updated)
      setIsEditingProfile(false)
      setProfileStatus('Profile updated.')
    } catch (err) {
      setProfileError(getApiErrorMessage(err, 'Failed to update profile.'))
    } finally {
      setSavingProfile(false)
    }
  }

  const handleCancelProfileEdit = () => {
    setProfileError('')
    setName(admin?.name || '')
    setIsEditingProfile(false)
  }

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    setPasswordError('')
    setPasswordStatus('')

    if (!currentPassword) {
      setPasswordError('Please enter your current password.')
      return
    }
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.')
      return
    }
    if (newPassword === currentPassword) {
      setPasswordError('New password must be different from your current password.')
      return
    }

    setSavingPassword(true)
    try {
      await adminApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordStatus('Password updated.')
    } catch (err) {
      setPasswordError(getApiErrorMessage(err, 'Failed to update password.'))
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Profile Details Card */}
      <form
        onSubmit={handleProfileSave}
        className="bg-white border border-[#E8DDC8] rounded-2xl shadow-sm p-5 sm:p-7 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E8DDC8]/80">
          <div className="flex items-center gap-3.5 min-w-0">
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={admin?.name || 'Admin'}
                className="w-12 h-12 rounded-full object-cover border border-[#D5AC5C] shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#D5AC5C] to-[#A8792E] text-white text-base font-semibold flex items-center justify-center shrink-0">
                {adminInitial}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-serif text-xl sm:text-2xl font-semibold text-[#252525] leading-tight">
                My Profile
              </h1>
              <p className="text-xs sm:text-sm text-[#77716A] mt-0.5 truncate">
                Manage your administrator profile details
              </p>
            </div>
          </div>

          <div className="shrink-0">
            {isEditingProfile ? (
              <button
                type="button"
                onClick={handleCancelProfileEdit}
                disabled={savingProfile}
                className="min-h-[38px] px-3.5 py-1.5 inline-flex items-center gap-1.5 bg-[#FAF5EB] border border-[#E8DDC8] hover:border-[#C49A4A] text-xs font-medium text-[#4A433B] rounded-xl disabled:opacity-50 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Cancel
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setProfileError('')
                  setProfileStatus('')
                  setIsEditingProfile(true)
                }}
                className="min-h-[38px] px-4 py-1.5 inline-flex items-center gap-1.5 bg-[#FAF5EB] border border-[#C49A4A]/60 hover:bg-[#EFE7D6] text-xs font-semibold text-[#252525] rounded-xl transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#9A742E]" />
                Edit
              </button>
            )}
          </div>
        </div>

        {profileError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 flex items-start gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{profileError}</span>
          </div>
        )}

        <fieldset disabled={!isEditingProfile} className="min-w-0 border-0 p-0 m-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold tracking-wide text-[#3D352C] mb-1.5">
                Admin Name <span className="text-red-600">*</span>
              </label>
              <div className="relative flex items-center">
                <User
                  className="w-4 h-4 text-[#9A742E] absolute left-3.5 pointer-events-none shrink-0"
                  strokeWidth={1.75}
                />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setProfileError('')
                    setName(e.target.value)
                  }}
                  placeholder="EVERSHINE JEWELS Admin"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 bg-[#FCF9F3] border border-[#E8DDC8] rounded-xl text-base sm:text-sm text-[#252525] placeholder:text-[#9D9386] focus:outline-none focus:border-[#C49A4A] focus:bg-white transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold tracking-wide text-[#3D352C] mb-1.5">
                Email Address
              </label>
              <div className="relative flex items-center">
                <Mail
                  className="w-4 h-4 text-[#9A742E] absolute left-3.5 pointer-events-none shrink-0"
                  strokeWidth={1.75}
                />
                <input
                  type="email"
                  value={admin?.email || ''}
                  disabled
                  readOnly
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 bg-[#F5EFE2]/70 border border-[#E8DDC8] rounded-xl text-base sm:text-sm text-[#6B645C] cursor-not-allowed"
                />
              </div>
            </div>
          </div>
        </fieldset>

        {(isEditingProfile || profileStatus) && (
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs font-medium text-[#9A742E]">
              {profileStatus}
            </span>
            {isEditingProfile && (
              <button
                type="submit"
                disabled={savingProfile}
                className="min-h-[44px] px-5 py-2 inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#D5AC5C] to-[#A8792E] hover:from-[#C99B47] hover:to-[#976B24] text-white text-sm font-semibold rounded-xl shadow-sm disabled:opacity-60 transition-all cursor-pointer"
              >
                {savingProfile ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Changes
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </form>

      {/* Change Password Card */}
      <form
        onSubmit={handlePasswordSubmit}
        className="bg-white border border-[#E8DDC8] rounded-2xl shadow-sm p-5 sm:p-7 space-y-5"
      >
        <div className="flex items-start gap-3 pb-4 border-b border-[#E8DDC8]/80">
          <div className="w-10 h-10 rounded-xl bg-[#FAF5EB] border border-[#E8DDC8] flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5 text-[#B78B36]" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#252525] leading-tight">
              Change Password
            </h2>
            <p className="text-xs sm:text-sm text-[#77716A] mt-0.5">
              Choose a strong password of at least 8 characters
            </p>
          </div>
        </div>

        {passwordError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 flex items-start gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{passwordError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <PasswordInput
            label="Current Password"
            value={currentPassword}
            onChange={(e) => {
              setPasswordError('')
              setPasswordStatus('')
              setCurrentPassword(e.target.value)
            }}
            placeholder="Enter current password"
            autoComplete="current-password"
          />
          <PasswordInput
            label="New Password"
            value={newPassword}
            onChange={(e) => {
              setPasswordError('')
              setPasswordStatus('')
              setNewPassword(e.target.value)
            }}
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
          />
          <PasswordInput
            label="Confirm New Password"
            value={confirmPassword}
            onChange={(e) => {
              setPasswordError('')
              setPasswordStatus('')
              setConfirmPassword(e.target.value)
            }}
            placeholder="Re-enter new password"
            autoComplete="new-password"
          />
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="text-xs font-medium text-[#9A742E]">
            {passwordStatus}
          </span>
          <button
            type="submit"
            disabled={savingPassword}
            className="min-h-[44px] px-5 py-2 inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#D5AC5C] to-[#A8792E] hover:from-[#C99B47] hover:to-[#976B24] text-white text-sm font-semibold rounded-xl shadow-sm disabled:opacity-60 transition-all cursor-pointer"
          >
            {savingPassword ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Updating...
              </>
            ) : (
              <>
                <KeyRound className="w-4 h-4" />
                Update Password
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
