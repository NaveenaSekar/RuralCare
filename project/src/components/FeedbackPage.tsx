import React, { useEffect, useRef, useState } from 'react';

interface FeedbackPageProps {
  initialDisease?: string;
  onBack?: () => void;
}

const FeedbackPage: React.FC<FeedbackPageProps> = ({ initialDisease = '', onBack }) => {
  const topRef = useRef<HTMLDivElement | null>(null);
  const [fbName, setFbName] = useState('');
  const [fbPhone, setFbPhone] = useState('');
  const [fbType, setFbType] = useState<'positive' | 'problem' | ''>('');
  const [fbPositiveText, setFbPositiveText] = useState('');
  const [fbProblem, setFbProblem] = useState('');
  const [fbEmergency, setFbEmergency] = useState<'yes' | 'no' | ''>('');
  const [fbDisease, setFbDisease] = useState(initialDisease || '');
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbMsg, setFbMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [fbImageDataUrl, setFbImageDataUrl] = useState<string | null>(null);
  const [fbAddress, setFbAddress] = useState('');

  useEffect(() => {
    // Prefill from localStorage draft if exists
    try {
      const raw = localStorage.getItem('feedbackDraft');
      if (raw) {
        const d = JSON.parse(raw) as any;
        setFbName(d.fbName || '');
        setFbPhone(d.fbPhone || '');
        setFbType(d.fbType || '');
        setFbPositiveText(d.fbPositiveText || '');
        setFbProblem(d.fbProblem || '');
        setFbEmergency(d.fbEmergency || '');
        setFbDisease(d.fbDisease || initialDisease || '');
        setFbImageDataUrl(d.fbImageDataUrl || null);
        setFbAddress(d.fbAddress || '');
      }
    } catch {}
  }, [initialDisease]);

  useEffect(() => {
    if (topRef.current) {
      topRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        'feedbackDraft',
        JSON.stringify({ fbName, fbPhone, fbType, fbPositiveText, fbProblem, fbEmergency, fbDisease, fbImageDataUrl, fbAddress })
      );
    } catch {}
  }, [fbName, fbPhone, fbType, fbPositiveText, fbProblem, fbEmergency, fbDisease, fbImageDataUrl, fbAddress]);

  const handleSelectImage = (file: File | null) => {
    if (!file) {
      setFbImageDataUrl(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setFbImageDataUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmitFeedback = () => {
    setFbMsg(null);
    if (!fbName.trim() || !fbPhone.trim() || !fbType || !fbDisease.trim()) {
      setFbMsg({ type: 'error', text: 'Please fill all required fields.' });
      return;
    }
    if (fbType === 'positive' && !fbPositiveText.trim()) {
      setFbMsg({ type: 'error', text: 'Please write your positive feedback.' });
      return;
    }
    if (fbType === 'problem' && !fbProblem.trim()) {
      setFbMsg({ type: 'error', text: 'Please describe the problem.' });
      return;
    }
    if (fbType === 'problem' && !fbEmergency) {
      setFbMsg({ type: 'error', text: 'Please choose emergency contact preference.' });
      return;
    }
    if (fbType === 'problem' && fbEmergency === 'yes' && !fbAddress.trim()) {
      setFbMsg({ type: 'error', text: 'Please provide address for emergency contact.' });
      return;
    }
    if (!/^\+?[0-9]{10,15}$/.test(fbPhone.trim())) {
      setFbMsg({ type: 'error', text: 'Please enter a valid phone number.' });
      return;
    }

    setFbSubmitting(true);
    try {
      const submission = {
        id: `fb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: fbName.trim(),
        phone: fbPhone.trim(),
        disease: fbDisease.trim(),
        type: fbType,
        positiveText: fbType === 'positive' ? fbPositiveText.trim() : '',
        problem: fbType === 'problem' ? fbProblem.trim() : '',
        emergency: fbType === 'problem' ? fbEmergency : '',
        createdAt: new Date().toISOString(),
        imageDataUrl: fbType === 'problem' ? (fbImageDataUrl || '') : '',
        address: fbType === 'problem' && fbEmergency === 'yes' ? fbAddress.trim() : '',
      };
      const raw = localStorage.getItem('feedbackSubmissions');
      const all = raw ? (JSON.parse(raw) as any[]) : [];
      all.push(submission);
      localStorage.setItem('feedbackSubmissions', JSON.stringify(all));

      setFbMsg({ type: 'success', text: 'Thank you! Your feedback was submitted.' });
      setFbType('');
      setFbPositiveText('');
      setFbProblem('');
      setFbEmergency('');
      setFbDisease('');
      setFbImageDataUrl(null);
      setFbAddress('');
    } catch (e) {
      setFbMsg({ type: 'error', text: 'Could not submit feedback. Please try again.' });
    } finally {
      setFbSubmitting(false);
    }
  };

  return (
    <div ref={topRef} className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-800">Feedback</h2>
          <button
            onClick={onBack}
            className="text-sm bg-gray-200 hover:bg-gray-300 text-gray-800 px-3 py-1.5 rounded-lg"
          >
            Back
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Order: name, phone, disease, type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input
                type="text"
                value={fbName}
                onChange={(e) => setFbName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none text-gray-700"
                placeholder="Your name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone number</label>
              <input
                type="tel"
                value={fbPhone}
                onChange={(e) => setFbPhone(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none text-gray-700"
                placeholder="e.g. +919876543210"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Regarding disease</label>
              <input
                type="text"
                value={fbDisease}
                onChange={(e) => setFbDisease(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none text-gray-700"
                placeholder="Enter disease name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Feedback type</label>
              <select
                value={fbType}
                onChange={(e) => setFbType(e.target.value as 'positive' | 'problem' | '')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none text-gray-700 bg-white"
              >
                <option value="">Select</option>
                <option value="positive">Positive</option>
                <option value="problem">Problem</option>
              </select>
            </div>

            {fbType === 'problem' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Emergency - connect with doctor?</label>
                <div className="flex items-center gap-4 mt-2">
                  <label className="flex items-center gap-2 text-gray-700">
                    <input
                      type="radio"
                      checked={fbEmergency === 'yes'}
                      onChange={() => setFbEmergency('yes')}
                    />
                    <span>Yes</span>
                  </label>
                  <label className="flex items-center gap-2 text-gray-700">
                    <input
                      type="radio"
                      checked={fbEmergency === 'no'}
                      onChange={() => setFbEmergency('no')}
                    />
                    <span>No</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {fbType === 'positive' && (
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Share your positive feedback</label>
              <textarea
                value={fbPositiveText}
                onChange={(e) => setFbPositiveText(e.target.value)}
                className="w-full rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none p-3 text-gray-700"
                rows={4}
                placeholder="Tell us what you liked"
              />
            </div>
          )}

          {fbType === 'problem' && (
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Describe the problem</label>
              <textarea
                value={fbProblem}
                onChange={(e) => setFbProblem(e.target.value)}
                className="w-full rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none p-3 text-gray-700"
                rows={4}
                placeholder="Tell us what went wrong"
              />
              {/* Optional image for problem feedback */}
              <div className="mt-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">Add image (optional)</label>
                <div className="flex items-center gap-3">
                  <label className="cursor-pointer bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-3 py-2 rounded-lg text-sm font-medium transition-colors">
                    Upload image
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleSelectImage(e.target.files && e.target.files[0] ? e.target.files[0] : null)}
                    />
                  </label>
                  {fbImageDataUrl && (
                    <button
                      onClick={() => handleSelectImage(null)}
                      className="text-sm text-gray-600 hover:text-red-600"
                    >
                      Remove image
                    </button>
                  )}
                </div>
                {fbImageDataUrl && (
                  <div className="mt-2">
                    <img src={fbImageDataUrl} alt="Attachment" className="max-h-48 rounded-lg border border-gray-200" />
                  </div>
                )}
              </div>
            </div>
          )}

          {fbType === 'problem' && fbEmergency === 'yes' && (
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Address for doctor to contact</label>
              <textarea
                value={fbAddress}
                onChange={(e) => setFbAddress(e.target.value)}
                className="w-full rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none p-3 text-gray-700"
                rows={3}
                placeholder="House no / Street / Village / Landmark / Pincode"
              />
            </div>
          )}

          {fbMsg && (
            <div className={`mt-4 ${fbMsg.type === 'success' ? 'text-green-700 bg-green-50 border border-green-200' : 'text-red-700 bg-red-50 border border-red-200'} rounded-lg p-3`}>
              {fbMsg.text}
            </div>
          )}

          <div className="mt-4">
            <button
              onClick={handleSubmitFeedback}
              disabled={fbSubmitting}
              className={`px-6 py-2 rounded-lg text-white font-medium transition-colors ${fbSubmitting ? 'bg-gray-400' : 'bg-green-600 hover:bg-green-700'}`}
            >
              {fbSubmitting ? 'Submitting...' : 'Submit feedback'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FeedbackPage;


