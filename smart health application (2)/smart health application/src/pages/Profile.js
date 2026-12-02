import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const Profile = () => {
  const { user, fetchProfile, updateProfile, loading } = useAuth();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    bloodGroup: '',
    allergies: '',
    chronicConditions: '',
    emergencyName: '',
    emergencyPhone: '',
    emergencyRelation: ''
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const u = await fetchProfile();
        setForm({
          name: u.name || '',
          email: u.email || '',
          phone: u.phone || '',
          bloodGroup: u.healthProfile?.bloodGroup || '',
          allergies: (u.healthProfile?.allergies || []).join(','),
          chronicConditions: (u.healthProfile?.chronicConditions || []).join(','),
          emergencyName: u.healthProfile?.emergencyContact?.name || '',
          emergencyPhone: u.healthProfile?.emergencyContact?.phone || '',
          emergencyRelation: u.healthProfile?.emergencyContact?.relation || ''
        });
      } catch (e) {
        setError('பயனர் விவரங்களை பெற முடியவில்லை.');
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const updates = {
        name: form.name,
        phone: form.phone,
        healthProfile: {
          bloodGroup: form.bloodGroup || undefined,
          allergies: form.allergies ? form.allergies.split(',').map(s => s.trim()).filter(Boolean) : [],
          chronicConditions: form.chronicConditions ? form.chronicConditions.split(',').map(s => s.trim()).filter(Boolean) : [],
          emergencyContact: (form.emergencyName || form.emergencyPhone || form.emergencyRelation) ? {
            name: form.emergencyName || undefined,
            phone: form.emergencyPhone || undefined,
            relation: form.emergencyRelation || undefined,
          } : undefined
        }
      };
      await updateProfile(updates);
      setSuccess('சுயவிவரம் வெற்றிகரமாக புதுப்பிக்கப்பட்டது');
    } catch (e) {
      setError('சுயவிவரத்தை சேமிக்க முடியவில்லை.');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !user) {
    return <div className="page"><p>ஏற்றுகிறது...</p></div>;
  }

  if (!user) {
    return <div className="page"><p>தொடர உள்நுழையவும்.</p></div>;
  }

  return (
    <div className="page" style={{ maxWidth: 720, margin: '0 auto' }}>
      <h2 className="section-title">சுயவிவரம்</h2>
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <form onSubmit={onSave} className="auth-form">
        <div className="form-group">
          <label className="form-label">பெயர்</label>
          <input className="form-input" name="name" value={form.name} onChange={onChange} required />
        </div>
        <div className="form-group">
          <label className="form-label">மின்னஞ்சல்</label>
          <input className="form-input" name="email" value={form.email} readOnly />
        </div>
        <div className="form-group">
          <label className="form-label">தொலைபேசி</label>
          <input className="form-input" name="phone" value={form.phone} onChange={onChange} required />
        </div>

        <h3 className="section-title" style={{ fontSize: '1.25rem' }}>மருத்துவ தகவல்</h3>
        <div className="form-group">
          <label className="form-label">இரத்த வகை</label>
          <input className="form-input" name="bloodGroup" value={form.bloodGroup} onChange={onChange} />
        </div>
        <div className="form-group">
          <label className="form-label">ஒவ்வாமைகள் (கமா பிரித்து)</label>
          <input className="form-input" name="allergies" value={form.allergies} onChange={onChange} />
        </div>
        <div className="form-group">
          <label className="form-label">நீடித்து வரும் நோய்கள் (கமா பிரித்து)</label>
          <input className="form-input" name="chronicConditions" value={form.chronicConditions} onChange={onChange} />
        </div>

        <h3 className="section-title" style={{ fontSize: '1.25rem' }}>அவசர தொடர்பு</h3>
        <div className="form-group">
          <label className="form-label">பெயர்</label>
          <input className="form-input" name="emergencyName" value={form.emergencyName} onChange={onChange} />
        </div>
        <div className="form-group">
          <label className="form-label">தொலைபேசி</label>
          <input className="form-input" name="emergencyPhone" value={form.emergencyPhone} onChange={onChange} />
        </div>
        <div className="form-group">
          <label className="form-label">உறவு</label>
          <input className="form-input" name="emergencyRelation" value={form.emergencyRelation} onChange={onChange} />
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'சேமிக்கிறது...' : 'சேமிக்கவும்'}
        </button>
      </form>
    </div>
  );
};

export default Profile;
