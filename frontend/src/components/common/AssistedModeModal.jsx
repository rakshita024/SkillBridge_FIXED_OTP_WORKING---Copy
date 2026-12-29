import React, { useState, useEffect } from 'react';
import { UserCheck, ShieldAlert, X, Check, Lock, AlertTriangle, KeyRound } from 'lucide-react';

export const AssistedModeModal = ({ isOpen, onClose, token, API_BASE, currentAssistedMode, onUpdate }) => {
  const [enabled, setEnabled] = useState(false);
  const [helperName, setHelperName] = useState('');
  const [helperPhone, setHelperPhone] = useState('');
  const [helperRelationship, setHelperRelationship] = useState('Family Member');
  const [permissions, setPermissions] = useState({
    helpEditProfile: true,
    helpUploadEvidence: true,
    helpSearchJobs: true,
    helpReadNotifications: true,
    helpManageApplications: false
  });
  const [confirmationPin, setConfirmationPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (currentAssistedMode) {
      setEnabled(Boolean(currentAssistedMode.enabled));
      setHelperName(currentAssistedMode.helperName || '');
      setHelperPhone(currentAssistedMode.helperPhone || '');
      setHelperRelationship(currentAssistedMode.helperRelationship || 'Family Member');
      if (currentAssistedMode.permissions) {
        setPermissions(currentAssistedMode.permissions);
      }
    }
  }, [currentAssistedMode]);

  if (!isOpen) return null;

  const handlePermissionToggle = (key) => {
    setPermissions((prev) => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (enabled && (!helperName.trim() || !helperPhone.trim())) {
      return setError('Helper name and phone number are required when Assisted Mode is enabled.');
    }
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch(`${API_BASE}/assisted-mode/delegate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          enabled,
          helperName: helperName.trim(),
          helperPhone: helperPhone.trim(),
          helperRelationship,
          permissions,
          confirmationPin: confirmationPin.trim()
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update Assisted Mode settings.');

      setSuccess('Assisted Mode settings updated successfully!');
      if (onUpdate) onUpdate();
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async () => {
    if (!window.confirm('Are you sure you want to revoke helper access immediately?')) return;
    setLoading(true);
    setError('');

    try {
      const res = await fetch(`${API_BASE}/assisted-mode/revoke`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to revoke access.');

      setEnabled(false);
      setHelperName('');
      setHelperPhone('');
      setSuccess('Helper access revoked!');
      if (onUpdate) onUpdate();
      setTimeout(() => onClose(), 1000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl relative animate-in fade-in zoom-in duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-1">
          <UserCheck className="w-6 h-6 text-indigo-600" />
          <h3 className="font-heading font-bold text-lg text-slate-900">
            Assisted / Family Mode Control
          </h3>
        </div>
        <p className="text-xs text-slate-500 mb-4 leading-relaxed">
          Authorize a trusted family member or caregiver to assist you. You remain the full owner of your SkillBridge account.
        </p>

        {error && (
          <div className="mb-3 bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs p-3 rounded-xl flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          {/* ENABLE TOGGLE */}
          <div className="flex items-center justify-between bg-indigo-50/70 p-3 rounded-xl border border-indigo-100">
            <div>
              <span className="font-bold text-indigo-950 block">Enable Helper Assistance</span>
              <span className="text-[11px] text-indigo-700">Allow delegated access for selected tasks</span>
            </div>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="w-5 h-5 accent-indigo-600 rounded cursor-pointer"
            />
          </div>

          {enabled && (
            <>
              <div className="space-y-3 pt-1">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Helper Full Name *</label>
                  <input
                    type="text"
                    required
                    value={helperName}
                    onChange={(e) => setHelperName(e.target.value)}
                    placeholder="e.g. Ramesh Kumar Jr."
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Helper Phone *</label>
                    <input
                      type="tel"
                      required
                      value={helperPhone}
                      onChange={(e) => setHelperPhone(e.target.value)}
                      placeholder="9876543210"
                      className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Relationship</label>
                    <select
                      value={helperRelationship}
                      onChange={(e) => setHelperRelationship(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    >
                      <option value="Family Member">Family Member</option>
                      <option value="Son / Daughter">Son / Daughter</option>
                      <option value="Spouse">Spouse</option>
                      <option value="Caregiver">Caregiver</option>
                      <option value="Community Helper">Community Helper</option>
                    </select>
                  </div>
                </div>

                {/* PERMISSION CHECKBOXES */}
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Permitted Helper Actions</label>
                  <div className="space-y-1.5 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={permissions.helpEditProfile}
                        onChange={() => handlePermissionToggle('helpEditProfile')}
                        className="accent-indigo-600 rounded"
                      />
                      <span>Help edit profile & details</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={permissions.helpUploadEvidence}
                        onChange={() => handlePermissionToggle('helpUploadEvidence')}
                        className="accent-indigo-600 rounded"
                      />
                      <span>Help upload work evidence photos</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={permissions.helpSearchJobs}
                        onChange={() => handlePermissionToggle('helpSearchJobs')}
                        className="accent-indigo-600 rounded"
                      />
                      <span>Help search for matching jobs</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={permissions.helpReadNotifications}
                        onChange={() => handlePermissionToggle('helpReadNotifications')}
                        className="accent-indigo-600 rounded"
                      />
                      <span>Help read notifications</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer text-amber-900 font-semibold">
                      <input
                        type="checkbox"
                        checked={permissions.helpManageApplications}
                        onChange={() => handlePermissionToggle('helpManageApplications')}
                        className="accent-amber-600 rounded"
                      />
                      <span>Help submit job applications</span>
                    </label>
                  </div>
                </div>

                {/* SENSITIVE ACTION SECURITY NOTICE */}
                <div className="bg-amber-50 border border-amber-200 p-2.5 rounded-xl text-[11px] text-amber-900 flex items-start gap-2">
                  <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Security Protection:</strong> Job acceptance, phone/email changes, financial actions, and account deletion always require direct worker confirmation.
                  </span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <KeyRound className="w-3.5 h-3.5 text-slate-400" /> Set 4-Digit Worker Confirmation PIN (Optional)
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    value={confirmationPin}
                    onChange={(e) => setConfirmationPin(e.target.value)}
                    placeholder="e.g. 1234"
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono text-center tracking-widest text-sm"
                  />
                </div>
              </div>
            </>
          )}

          <div className="pt-2 flex items-center justify-between gap-2 border-t border-slate-100">
            {currentAssistedMode?.enabled ? (
              <button
                type="button"
                onClick={handleRevoke}
                disabled={loading}
                className="text-xs font-bold text-rose-600 hover:text-rose-800 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg transition-colors"
              >
                Revoke Helper
              </button>
            ) : <div />}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-xs transition-colors"
              >
                {loading ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
