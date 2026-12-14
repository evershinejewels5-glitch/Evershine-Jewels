import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Edit3,
  Loader2,
  Save,
  X,
} from 'lucide-react'
import { useSettings } from '../../contexts/SettingsContext'
import { adminApi, storefrontApi } from '../../services/jewelleryService'
import { getApiErrorMessage } from '../../services/api'
import {
  composeBusinessHoursString,
  isTabDirty,
  normalizeSettingsToForm,
  pickTabPayload,
  SETTINGS_TABS,
  validateTabForm,
} from '../../components/admin/settings/settingsConfig'
import {
  ContactTab,
  GeneralTab,
  LocationHoursTab,
} from '../../components/admin/settings/SettingsCoreTabs'

export default function AdminSettingsPage() {
  const { refreshSettings } = useSettings()
  const [activeTab, setActiveTab] = useState('general')
  const [form, setForm] = useState(() => normalizeSettingsToForm())
  const [savedForm, setSavedForm] = useState(() => normalizeSettingsToForm())
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingKey, setUploadingKey] = useState('')
  const [error, setError] = useState('')
  const [pendingTab, setPendingTab] = useState('')
  const [isEditing, setIsEditing] = useState(false)

  useEffect(() => {
    let active = true
    storefrontApi
      .getSettings()
      .then((data) => {
        if (!active) return
        const normalized = normalizeSettingsToForm(data)
        setForm(normalized)
        setSavedForm(normalized)
      })
      .catch((err) => {
        if (active) {
          setError(getApiErrorMessage(err, 'Unable to load website settings.'))
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const dirtyCurrentTab = useMemo(
    () => isTabDirty(form, savedForm, activeTab),
    [form, savedForm, activeTab]
  )

  useEffect(() => {
    if (!dirtyCurrentTab) return undefined
    const handleBeforeUnload = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [dirtyCurrentTab])

  const handleFieldChange = useCallback((field, value) => {
    setError('')
    setForm((prev) => ({ ...prev, [field]: value }))
  }, [])

  const handleUpload = useCallback(async (fieldPrefix, file) => {
    if (!file) return
    setError('')
    setUploadingKey(fieldPrefix)
    try {
      const folder = fieldPrefix === 'homepage_banner' ? 'banners' : 'branding'
      const urlField =
        fieldPrefix === 'homepage_banner'
          ? 'homepage_banner_image_url'
          : `${fieldPrefix}_url`
      const uploaded = await adminApi.uploadImage(file, { folder })
      setForm((prev) => ({
        ...prev,
        [urlField]: uploaded.image_url,
        [`${fieldPrefix}_public_id`]: uploaded.public_id,
      }))
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to upload image.'))
    } finally {
      setUploadingKey('')
    }
  }, [])

  const saveActiveTab = async () => {
    setError('')

    const validationError = validateTabForm(form, activeTab)
    if (validationError) {
      setError(validationError)
      return false
    }

    const payload = pickTabPayload(form, activeTab)
    if (activeTab === 'location') {
      const composed = composeBusinessHoursString(form)
      if (composed) {
        payload.business_hours = composed
      }
    }

    setSaving(true)
    try {
      const updated = await adminApi.updateSettings(payload)
      const normalized = normalizeSettingsToForm(updated)
      setSavedForm(normalized)
      setForm((prev) => ({
        ...prev,
        ...Object.fromEntries(
          (SETTINGS_TABS.find((t) => t.id === activeTab)?.fields || []).map((k) => [
            k,
            normalized[k],
          ])
        ),
        business_hours: normalized.business_hours,
      }))
      await refreshSettings()
      setIsEditing(false)
      return true
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save website settings.'))
      return false
    } finally {
      setSaving(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!isEditing) return
    await saveActiveTab()
  }

  const resetActiveTabFields = (tabId) => {
    const fields = SETTINGS_TABS.find((t) => t.id === tabId)?.fields || []
    setForm((prev) => {
      const next = { ...prev }
      for (const field of fields) {
        next[field] = savedForm[field]
      }
      return next
    })
  }

  const handleCancelEdit = () => {
    setError('')
    resetActiveTabFields(activeTab)
    setIsEditing(false)
  }

  const handleTabSelect = (nextTabId) => {
    if (nextTabId === activeTab) return
    if (dirtyCurrentTab) {
      setPendingTab(nextTabId)
      return
    }
    setError('')
    setIsEditing(false)
    setActiveTab(nextTabId)
  }

  const handleDiscardAndSwitch = () => {
    resetActiveTabFields(activeTab)
    const target = pendingTab
    setPendingTab('')
    setError('')
    setIsEditing(false)
    setActiveTab(target)
  }

  const handleSaveAndSwitch = async () => {
    const target = pendingTab
    const ok = await saveActiveTab()
    if (ok) {
      setPendingTab('')
      setIsEditing(false)
      setActiveTab(target)
    } else {
      setPendingTab('')
    }
  }

  if (loading) {
    return (
      <div className="bg-white border border-[#E8DDC8] rounded-2xl p-10 text-center text-sm text-[#77716A] flex flex-col items-center gap-3">
        <Loader2 className="w-6 h-6 text-[#C49A4A] animate-spin" />
        <span>Loading website settings...</span>
      </div>
    )
  }

  const currentTabMeta = SETTINGS_TABS.find((t) => t.id === activeTab)
  const pendingTabMeta = SETTINGS_TABS.find((t) => t.id === pendingTab)

  const tabEditAction = isEditing ? (
    <button
      type="button"
      onClick={handleCancelEdit}
      disabled={saving || Boolean(uploadingKey)}
      className="min-h-[38px] px-3.5 py-1.5 inline-flex items-center gap-1.5 bg-[#FAF5EB] border border-[#E8DDC8] hover:border-[#C49A4A] text-xs font-medium text-[#4A433B] rounded-xl disabled:opacity-50 transition-colors cursor-pointer"
    >
      <X className="w-3.5 h-3.5" />
      Cancel
    </button>
  ) : (
    <button
      type="button"
      onClick={() => {
        setError('')
        setIsEditing(true)
      }}
      className="min-h-[38px] px-4 py-1.5 inline-flex items-center gap-1.5 bg-[#FAF5EB] border border-[#C49A4A]/60 hover:bg-[#EFE7D6] text-xs font-semibold text-[#252525] rounded-xl transition-colors cursor-pointer"
    >
      <Edit3 className="w-3.5 h-3.5 text-[#9A742E]" />
      Edit
    </button>
  )

  return (
    <div className="space-y-5 sm:space-y-6">
      {dirtyCurrentTab && (
        <div className="flex justify-end">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
            Unsaved changes in {currentTabMeta?.shortLabel}
          </span>
        </div>
      )}

      {/* Seven Horizontal Settings Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Website settings sections"
        className="flex items-center gap-1.5 xl:gap-2 overflow-x-auto pb-1.5 -mx-4 px-4 sm:mx-0 sm:px-0"
      >
        {SETTINGS_TABS.map((tab) => {
          const Icon = tab.icon
          const isActive = tab.id === activeTab
          const hasDirty = isTabDirty(form, savedForm, tab.id)
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleTabSelect(tab.id)}
              className={`shrink-0 whitespace-nowrap min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border transition-all cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-[#D5AC5C] to-[#B78B36] text-white border-[#B78B36] shadow-sm'
                  : 'bg-[#FAF5EB] text-[#4A433B] border-[#E8DDC8] hover:border-[#C49A4A] hover:bg-white'
              }`}
            >
              <Icon
                className={`w-3.5 h-3.5 shrink-0 ${
                  isActive ? 'text-white' : 'text-[#9A742E]'
                }`}
                strokeWidth={1.8}
              />
              <span>{tab.label}</span>
              {hasDirty && (
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isActive ? 'bg-white' : 'bg-[#C49A4A]'
                  }`}
                  title="Unsaved changes"
                />
              )}
            </button>
          )
        })}
      </div>

      {/* Feedback Notifications */}
      {error && (
        <div
          role="alert"
          className="p-3.5 sm:p-4 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 flex items-start gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Content */}
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Active Settings Tab Card */}
        <div className="bg-white border border-[#E8DDC8] rounded-2xl shadow-sm p-5 sm:p-7">
          {activeTab === 'general' && (
            <GeneralTab
              form={form}
              onChange={handleFieldChange}
              uploadingKey={uploadingKey}
              onUpload={handleUpload}
              onError={setError}
              isEditing={isEditing}
              headerAction={tabEditAction}
            />
          )}
          {activeTab === 'contact' && (
            <ContactTab
              form={form}
              onChange={handleFieldChange}
              isEditing={isEditing}
              headerAction={tabEditAction}
            />
          )}
          {activeTab === 'location' && (
            <LocationHoursTab
              form={form}
              onChange={handleFieldChange}
              isEditing={isEditing}
              headerAction={tabEditAction}
            />
          )}
        </div>

        {/* Save Action (visible only in Edit mode) */}
        {isEditing && (
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving || Boolean(uploadingKey)}
              className="min-h-[48px] px-6 py-2.5 inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#D5AC5C] to-[#A8792E] hover:from-[#C99B47] hover:to-[#976B24] text-white text-sm font-semibold rounded-xl shadow-sm disabled:opacity-60 transition-all cursor-pointer"
            >
              {saving ? (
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
          </div>
        )}
      </form>

      {/* Unsaved Changes Protection Modal */}
      {pendingTab && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="unsaved-modal-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50"
        >
          <div className="bg-white rounded-t-2xl sm:rounded-2xl border border-[#E8DDC8] max-w-md w-full p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h3
                  id="unsaved-modal-title"
                  className="font-serif text-xl font-semibold text-[#252525]"
                >
                  Unsaved Changes
                </h3>
                <p className="text-xs sm:text-sm text-[#77716A] mt-1">
                  You have unsaved edits in{' '}
                  <strong className="text-[#252525]">{currentTabMeta?.label}</strong>.
                  Save them or discard before switching to{' '}
                  <strong className="text-[#252525]">{pendingTabMeta?.label}</strong>?
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:justify-end gap-2 pt-2 border-t border-[#E8DDC8]/60">
              <button
                type="button"
                onClick={() => setPendingTab('')}
                className="min-h-[42px] px-4 py-2 border border-[#E8DDC8] text-xs sm:text-sm font-medium rounded-xl text-[#252525] hover:bg-[#FAF5EB] cursor-pointer"
              >
                Stay Here
              </button>
              <button
                type="button"
                onClick={handleDiscardAndSwitch}
                className="min-h-[42px] px-4 py-2 border border-red-200 text-xs sm:text-sm font-medium rounded-xl text-red-700 hover:bg-red-50 cursor-pointer"
              >
                Discard &amp; Switch
              </button>
              <button
                type="button"
                onClick={handleSaveAndSwitch}
                disabled={saving}
                className="min-h-[42px] px-4 py-2 bg-gradient-to-r from-[#D5AC5C] to-[#A8792E] text-white text-xs sm:text-sm font-semibold rounded-xl hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save & Switch'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
