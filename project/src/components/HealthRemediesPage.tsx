import React, { useState, useEffect, useRef } from 'react';
import { Search, AlertTriangle, Stethoscope, Home, Eye, Filter, Volume2, VolumeX, CheckSquare, Square } from 'lucide-react';
import { useTamilTTS } from '../hooks/useTamilTTS';
import ChatBotButton from './ChatBotButton';
import diseasesData from '../data/diseases.json';

interface Disease {
  name: string;
  category: string;
  symptoms: string[];
  remedies: string[];
  doctor: string;
  prevention?: string[];
}

interface CommentEntry {
  text: string;
  createdAt: string; // ISO string
  id: string;
  username: string;
  imageDataUrl?: string;
  editedAt?: string;
}
// Global suggestion entry stored in localStorage
interface SuggestionEntry {
  id: string;
  disease: string;
  symptoms: string[]; // அடையாளங்கள்
  remedies: string[]; // வீட்டு வைத்தியம்
  createdAt: string;
  username?: string;
}

interface RemediesProps {
  onFeedbackRequest?: (diseaseName: string) => void;
}

const HealthRemediesPage: React.FC<RemediesProps> = ({ onFeedbackRequest }) => {
  const [diseases, setDiseases] = useState<Disease[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('அனைத்தும் / All');
  const [noMatchFound, setNoMatchFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const diseaseRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
  const feedbackFormRef = useRef<HTMLDivElement | null>(null);
  const [commentsByDisease, setCommentsByDisease] = useState<Record<string, CommentEntry[]>>({});
  const [newCommentInputs, setNewCommentInputs] = useState<Record<string, string>>({});
  const [newCommentImages, setNewCommentImages] = useState<Record<string, string | null>>({});
  const [editingByDisease, setEditingByDisease] = useState<Record<string, string | null>>({}); // diseaseName -> commentId
  const [editTextInputs, setEditTextInputs] = useState<Record<string, string>>({}); // commentId -> text
  const [username, setUsername] = useState<string>('');
  // Global suggestions (one common button)
  const [showSuggestionModal, setShowSuggestionModal] = useState(false);
  const [suggDisease, setSuggDisease] = useState('');
  const [suggSymptoms, setSuggSymptoms] = useState('');
  const [suggRemedies, setSuggRemedies] = useState('');
  const [globalSuggestions, setGlobalSuggestions] = useState<SuggestionEntry[]>([]);
  // 
  // Feedback form state
  const [fbName, setFbName] = useState('');
  const [fbPhone, setFbPhone] = useState('');
  const [fbType, setFbType] = useState<'positive' | 'problem' | ''>('');
  const [fbPositiveText, setFbPositiveText] = useState('');
  const [fbProblem, setFbProblem] = useState('');
  const [fbEmergency, setFbEmergency] = useState<'yes' | 'no' | ''>('');
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbMsg, setFbMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [fbDisease, setFbDisease] = useState('');
  const [fbVisible, setFbVisible] = useState(false);
  
  // Symptom Checker state
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [symptomCheckerResults, setSymptomCheckerResults] = useState<Disease[]>([]);
  const [showSymptomChecker, setShowSymptomChecker] = useState(false);
  const [symptomCheckerActive, setSymptomCheckerActive] = useState(false);
  
  // Tamil TTS functionality
  const { speakTamil, cleanup, isPlaying, currentDisease } = useTamilTTS();

  // Common symptoms for symptom checker
  const commonSymptoms = [
    "உயர் வெப்பம்",
    "சளி",
    "இருமல்", 
    "வயிற்று வலி",
    "தலைவலி",
    "சோர்வு",
    "காயம்",
    "சரும அரிப்பு",
    "வாந்தி",
    "குமட்டல்",
    "நடுக்கம்",
    "வியர்வை",
    "மூக்கடைப்பு",
    "தும்மல்",
    "கண் நீர்",
    "தொண்டை வலி",
    "மார்பு அழுத்தம்",
    "சுவாச சிரமம்",
    "அடிக்கடி மலம் கழித்தல்",
    "நீர்த்த மலம்",
    "நீரிழப்பு",
    "பலவீனம்",
    "வீக்கம்",
    "சிவப்பு தடிப்புகள்",
    "எரிச்சல்",
    "தோல் உரிதல்",
    "இரத்தப்போக்கு",
    "சீழ் வடிதல்",
    "தலையில் வலி",
    "கண் வலி",
    "மூட்டு வலி",
    "அசதி",
    "தலைச்சுற்றல்",
    "மயக்கம்",
    "அதிக தாகம்",
    "அடிக்கடி சிறுநீர்",
    "எடை குறைவு",
    "களைப்பு",
    "மெதுவாக ஆறும் காயங்கள்",
    "மூட்டுகளில் வலி",
    "கடினத்தன்மை",
    "அசைவில் சிரமம்",
    "காலை நேர வலி"
  ];

  useEffect(() => {
    const loadDiseases = async () => {
      try {
        // Load from imported JSON file (bundled with app)
        setDiseases(diseasesData as Disease[]);
      } catch (error) {
        console.error('Error loading diseases data:', error);
        // Fallback data if JSON file is not accessible
        const fallbackData: Disease[] = [
          {
            name: "காய்ச்சல் (Fever)",
            category: "காய்ச்சல் / Fever-related",
            symptoms: ["உயர் வெப்பம்", "சளி / நடுக்கம்", "உடல் வலி", "தலைவலி", "பசியின்மை"],
            remedies: ["துளசி + இஞ்சி கஷாயம் குடிக்கவும்", "பெருமளவு தண்ணீர் குடிக்கவும்", "ஓய்வு எடுக்கவும்", "வெந்நீர் கொப்பளிக்கவும்"],
            doctor: "காய்ச்சல் 3 நாட்களுக்கு மேல் நீடித்தால் மருத்துவரை அணுகவும்"
          },
          {
            name: "வயிற்றுப்போக்கு (Diarrhea)",
            category: "வயிறு / Stomach",
            symptoms: ["அடிக்கடி மலம் கழித்தல்", "நீர்த்த மலம்", "வயிற்று வலி", "நீரிழப்பு"],
            remedies: ["ORS கரைசல் குடிக்கவும்", "வாழைப்பழம் சாப்பிடவும்", "தயிர் சாதம் எடுத்துக்கொள்ளவும்", "எலுமிச்சை சாறு + உப்பு + சர்க்கரை கலவை"],
            doctor: "தொடர்ந்து 2 நாட்களுக்கு மேல் இருந்தால் மருத்துவரை பார்க்கவும்"
          }
        ];
        setDiseases(fallbackData);
      } finally {
        setLoading(false);
      }
    };

    loadDiseases();
  }, []);

  // Load stored comments from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem('diseaseComments');
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, CommentEntry[]>;
        setCommentsByDisease(parsed);
      }
      const nameRaw = localStorage.getItem('commentUsername');
      if (nameRaw) setUsername(nameRaw);
      const suggRaw = localStorage.getItem('globalSuggestions');
      if (suggRaw) setGlobalSuggestions(JSON.parse(suggRaw));
    } catch (err) {
      console.error('Failed to load comments from storage', err);
    }
  }, []);

  // Persist comments when they change
  useEffect(() => {
    try {
      localStorage.setItem('diseaseComments', JSON.stringify(commentsByDisease));
    } catch (err) {
      console.error('Failed to save comments to storage', err);
    }
  }, [commentsByDisease]);

  // Persist username
  useEffect(() => {
    try {
      localStorage.setItem('commentUsername', username);
    } catch (err) {
      console.error('Failed to save username', err);
    }
  }, [username]);

  // Persist global suggestions
  useEffect(() => {
    try { localStorage.setItem('globalSuggestions', JSON.stringify(globalSuggestions)); } catch {}
  }, [globalSuggestions]);

  // Load feedback drafts
  useEffect(() => {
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
        setFbDisease(d.fbDisease || '');
      }
    } catch {}
  }, []);

  // Persist feedback draft
  useEffect(() => {
    try {
      localStorage.setItem(
        'feedbackDraft',
        JSON.stringify({ fbName, fbPhone, fbType, fbPositiveText, fbProblem, fbEmergency, fbDisease })
      );
    } catch {}
  }, [fbName, fbPhone, fbType, fbPositiveText, fbProblem, fbEmergency, fbDisease]);

  const handleSubmitFeedback = () => {
    setFbMsg(null);
    // Basic validation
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
    // Simple phone validation (10-15 digits)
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
      };
      const raw = localStorage.getItem('feedbackSubmissions');
      const all = raw ? (JSON.parse(raw) as any[]) : [];
      all.push(submission);
      localStorage.setItem('feedbackSubmissions', JSON.stringify(all));

      setFbMsg({ type: 'success', text: 'Thank you! Your feedback was submitted.' });
      // Reset inputs
      setFbType('');
      setFbPositiveText('');
      setFbProblem('');
      setFbEmergency('');
      // Keep name/phone for convenience; keep disease empty after submit
      setFbDisease('');
    } catch (e) {
      setFbMsg({ type: 'error', text: 'Could not submit feedback. Please try again.' });
    } finally {
      setFbSubmitting(false);
    }
  };

  const jumpToFeedbackForDisease = (diseaseName: string) => {
    if (onFeedbackRequest) {
      onFeedbackRequest(diseaseName);
      return;
    }
    setFbDisease(diseaseName);
    setFbVisible(true);
    if (feedbackFormRef.current) {
      feedbackFormRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Cleanup TTS on component unmount
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  // Get unique categories from diseases
  const categories = ['அனைத்தும் / All', ...Array.from(new Set(diseases.map(disease => disease.category)))];

  // Filter diseases based on selected category
  const filteredDiseases = selectedCategory === 'அனைத்தும் / All' 
    ? diseases 
    : diseases.filter(disease => disease.category === selectedCategory);

  // Determine which diseases to display
  const displayDiseases = symptomCheckerActive ? symptomCheckerResults : filteredDiseases;

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    
    if (value.trim() === '') {
      setNoMatchFound(false);
      return;
    }

    // Find matching disease
    const matchingDisease = displayDiseases.find((disease) =>
      disease.name.toLowerCase().includes(value.toLowerCase()) ||
      disease.symptoms.some(symptom => 
        symptom.toLowerCase().includes(value.toLowerCase())
      )
    );

    if (matchingDisease) {
      setNoMatchFound(false);
      // Smooth scroll to the matching disease card
      const diseaseElement = diseaseRefs.current[matchingDisease.name];
      if (diseaseElement) {
        diseaseElement.scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        });
        
        // Add a subtle highlight effect
        diseaseElement.classList.add('ring-4', 'ring-green-300', 'ring-opacity-50');
        setTimeout(() => {
          diseaseElement.classList.remove('ring-4', 'ring-green-300', 'ring-opacity-50');
        }, 2000);
      }
    } else {
      setNoMatchFound(true);
    }
  };

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    setSearchTerm('');
    setNoMatchFound(false);
  };

  const handleSpeakDisease = (disease: Disease) => {
    speakTamil(disease);
  };

  // Symptom Checker functions
  const handleSymptomToggle = (symptom: string) => {
    setSelectedSymptoms(prev => 
      prev.includes(symptom) 
        ? prev.filter(s => s !== symptom)
        : [...prev, symptom]
    );
  };

  const handleSymptomSearch = () => {
    if (selectedSymptoms.length === 0) {
      setSymptomCheckerResults([]);
      setSymptomCheckerActive(false);
      return;
    }

    // Find diseases that match at least one selected symptom
    const matchingDiseases = diseases.filter(disease => 
      disease.symptoms.some(symptom => 
        selectedSymptoms.some(selectedSymptom => 
          symptom.toLowerCase().includes(selectedSymptom.toLowerCase()) ||
          selectedSymptom.toLowerCase().includes(symptom.toLowerCase())
        )
      )
    );

    setSymptomCheckerResults(matchingDiseases);
    setSymptomCheckerActive(true);
  };

  const clearSymptomChecker = () => {
    setSelectedSymptoms([]);
    setSymptomCheckerResults([]);
    setSymptomCheckerActive(false);
  };

  // Comment handlers
  const handleCommentInputChange = (diseaseName: string, value: string) => {
    setNewCommentInputs((prev) => ({ ...prev, [diseaseName]: value }));
  };

  // 

  const handleAddComment = (diseaseName: string) => {
    const text = (newCommentInputs[diseaseName] || '').trim();
    if (!text) return;
    const entry: CommentEntry = {
      id: `${diseaseName}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      username: (username || 'Guest').trim() || 'Guest',
      text,
      createdAt: new Date().toISOString(),
      imageDataUrl: newCommentImages[diseaseName] || undefined,
    };
    setCommentsByDisease((prev) => ({
      ...prev,
      [diseaseName]: [...(prev[diseaseName] || []), entry],
    }));
    setNewCommentInputs((prev) => ({ ...prev, [diseaseName]: '' }));
    setNewCommentImages((prev) => ({ ...prev, [diseaseName]: null }));
  };

  const handleClearComments = (diseaseName: string) => {
    setCommentsByDisease((prev) => ({
      ...prev,
      [diseaseName]: [],
    }));
  };

  const handleSelectImage = (diseaseName: string, file: File | null) => {
    if (!file) {
      setNewCommentImages((prev) => ({ ...prev, [diseaseName]: null }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setNewCommentImages((prev) => ({ ...prev, [diseaseName]: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteComment = (diseaseName: string, commentId: string) => {
    setCommentsByDisease((prev) => ({
      ...prev,
      [diseaseName]: (prev[diseaseName] || []).filter((c) => c.id !== commentId),
    }));
    setEditingByDisease((prev) => ({ ...prev, [diseaseName]: null }));
  };

  const handleStartEdit = (diseaseName: string, comment: CommentEntry) => {
    setEditingByDisease((prev) => ({ ...prev, [diseaseName]: comment.id }));
    setEditTextInputs((prev) => ({ ...prev, [comment.id]: comment.text }));
  };

  const handleCancelEdit = (diseaseName: string) => {
    setEditingByDisease((prev) => ({ ...prev, [diseaseName]: null }));
  };

  const handleSaveEdit = (diseaseName: string, commentId: string) => {
    const newText = (editTextInputs[commentId] || '').trim();
    if (!newText) return;
    setCommentsByDisease((prev) => ({
      ...prev,
      [diseaseName]: (prev[diseaseName] || []).map((c) =>
        c.id === commentId ? { ...c, text: newText, editedAt: new Date().toISOString() } : c
      ),
    }));
    setEditingByDisease((prev) => ({ ...prev, [diseaseName]: null }));
  };

  // Global suggestion handlers
  const handleSubmitSuggestion = () => {
    const diseaseVal = (suggDisease || '').trim();
    const symptomsArr = (suggSymptoms || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const remediesArr = (suggRemedies || '')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!diseaseVal || symptomsArr.length === 0 || remediesArr.length === 0) {
      return;
    }
    const entry: SuggestionEntry = {
      id: `sugg-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
      disease: diseaseVal,
      symptoms: symptomsArr,
      remedies: remediesArr,
      username: (username || 'Guest').trim() || 'Guest',
      createdAt: new Date().toISOString(),
    };
    setGlobalSuggestions((prev) => [entry, ...prev]);
    setSuggDisease('');
    setSuggSymptoms('');
    setSuggRemedies('');
    setShowSuggestionModal(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600">தகவல்கள் ஏற்றப்படுகின்றன...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Username for comments */}
        <div className="mb-6 bg-white rounded-xl shadow-lg p-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Your name (for comments)</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter your name (optional)"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none text-gray-700"
          />
        </div>

        {/* Feedback form (hidden until opened via Feedback button) */}
        {fbVisible && !onFeedbackRequest && (
        <div ref={feedbackFormRef} className="mb-8 bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Feedback</h3>
            <button
              onClick={() => setFbVisible(false)}
              className="text-sm text-gray-600 hover:text-red-600"
              aria-label="Close feedback"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Regarding disease (auto-filled when clicking Feedback on a card)</label>
              <input
                type="text"
                value={fbDisease}
                onChange={(e) => setFbDisease(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none text-gray-700"
                placeholder="Enter disease name"
              />
            </div>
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
        )}
        {/* Category Filter & View Options */}
        <div className="mb-6">
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center mb-3">
              <Filter className="w-5 h-5 text-gray-600 mr-2" />
              <h3 className="text-lg font-semibold text-gray-700">வகைகள் (Categories)</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => handleCategoryChange(category)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    selectedCategory === category
                      ? 'bg-green-600 text-white shadow-md'
                      : 'bg-white text-gray-700 border border-gray-300 hover:bg-green-50 hover:border-green-300'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
            
          </div>
        </div>

        {/* Search Bar */}
        <div className="mb-8">
          <div className="relative max-w-md mx-auto">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none text-gray-700 placeholder-gray-500"
              placeholder="நோய் பெயரை தேடவும்..."
              value={searchTerm}
              onChange={handleSearch}
            />
          </div>
        </div>

        {/* Symptom Checker Section */}
        <div className="mb-8">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-800">அறிகுறி சரிபார்ப்பு (Symptom Checker)</h3>
              <button
                onClick={() => setShowSymptomChecker(!showSymptomChecker)}
                className="text-green-600 hover:text-green-700 font-medium"
              >
                {showSymptomChecker ? 'மறைக்க' : 'திறக்க'}
              </button>
            </div>
            
            {showSymptomChecker && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {commonSymptoms.map((symptom) => (
                    <label
                      key={symptom}
                      className="flex items-center space-x-2 cursor-pointer p-2 rounded-lg hover:bg-green-50 transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={selectedSymptoms.includes(symptom)}
                        onChange={() => handleSymptomToggle(symptom)}
                        className="hidden"
                      />
                      {selectedSymptoms.includes(symptom) ? (
                        <CheckSquare className="w-5 h-5 text-green-600" />
                      ) : (
                        <Square className="w-5 h-5 text-gray-400" />
                      )}
                      <span className="text-sm text-gray-700">{symptom}</span>
                    </label>
                  ))}
                </div>
                
                <div className="flex space-x-3">
                  <button
                    onClick={handleSymptomSearch}
                    className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg font-medium transition-colors flex items-center space-x-2"
                  >
                    <Search className="w-4 h-4" />
                    <span>தேடுக</span>
                  </button>
                  
                  {symptomCheckerActive && (
                    <button
                      onClick={clearSymptomChecker}
                      className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-lg font-medium transition-colors"
                    >
                      அழிக்க
                    </button>
                  )}
                </div>
                
                {symptomCheckerActive && (
                  <div className="mt-4">
                    <p className="text-sm text-gray-600 mb-2">
                      தேர்ந்தெடுத்த அறிகுறிகள்: {selectedSymptoms.join(', ')}
                    </p>
                    {symptomCheckerResults.length === 0 ? (
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
                        <AlertTriangle className="w-6 h-6 text-yellow-500 mx-auto mb-2" />
                        <p className="text-yellow-700 font-medium">உங்களின் அறிகுறிகளுக்கு பொருந்தும் நோய் எதுவும் இல்லை.</p>
                      </div>
                    ) : (
                      <p className="text-green-600 font-medium">
                        {symptomCheckerResults.length} நோய்கள் கிடைத்தன
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* No Match Message */}
        {noMatchFound && searchTerm.trim() !== '' && (
          <div className="mb-8">
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 max-w-md mx-auto">
              <div className="text-center">
                <AlertTriangle className="w-6 h-6 text-red-500 mx-auto mb-2" />
                <p className="text-red-700 font-medium">தகவல் கிடைக்கவில்லை</p>
                <p className="text-red-600 text-sm mt-1">வேறு முக்கிய வார்த்தைகளை பயன்படுத்தி முயற்சி செய்யவும்</p>
              </div>
            </div>
          </div>
        )}

        {/* Disease Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {displayDiseases.map((disease, index) => (
            <div
              key={index}
              ref={(el) => (diseaseRefs.current[disease.name] = el)}
              className={`bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden relative ${
                isPlaying && currentDisease === disease.name 
                  ? 'ring-2 ring-green-400 ring-opacity-50 shadow-green-200' 
                  : ''
              }`}
            >
                {/* Tamil TTS Button - Top Right Corner */}
                <button
                  onClick={() => handleSpeakDisease(disease)}
                  className={`absolute top-4 right-4 z-10 flex items-center justify-center w-10 h-10 rounded-full transition-all duration-300 ${
                    isPlaying && currentDisease === disease.name
                      ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg animate-pulse'
                      : 'bg-green-100 hover:bg-green-200 text-green-600 hover:shadow-md'
                  }`}
                  title="அனைத்தையும் கேட்க"
                  aria-label={`${disease.name} நோய் பற்றி அனைத்தையும் குரலில் கேட்க`}
                >
                  {isPlaying && currentDisease === disease.name ? (
                    <VolumeX className="w-5 h-5" />
                  ) : (
                    <Volume2 className="w-5 h-5" />
                  )}
                </button>

                <div className="p-6">
                  {/* Disease Name */}
                  <div className="flex items-center mb-4">
                    <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mr-4">
                      <Stethoscope className="w-6 h-6 text-green-600" />
                    </div>
                    <h2 className="text-xl font-bold text-gray-800 pr-16">{disease.name}</h2>
                  </div>

                  {/* Symptoms */}
                  <div className="mb-6">
                    <div className="flex items-center mb-3">
                      <Eye className="w-5 h-5 text-orange-600 mr-2" />
                      <h3 className="text-lg font-semibold text-gray-700">அடையாளங்கள்</h3>
                    </div>
                    <ul className="space-y-1">
                      {disease.symptoms.map((symptom, idx) => (
                        <li key={idx} className="flex items-start">
                          <span className="w-2 h-2 bg-orange-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                          <span className="text-gray-600">{symptom}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Remedies */}
                  <div className="mb-6">
                    <div className="flex items-center mb-3">
                      <Home className="w-5 h-5 text-green-600 mr-2" />
                      <h3 className="text-lg font-semibold text-gray-700">வீட்டு வைத்தியம்</h3>
                    </div>
                    <ul className="space-y-1">
                      {disease.remedies.map((remedy, idx) => (
                        <li key={idx} className="flex items-start">
                          <span className="w-2 h-2 bg-green-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                          <span className="text-gray-600">{remedy}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Preventive Measures */}
                  {disease.prevention && disease.prevention.length > 0 && (
                    <div className="mb-6">
                      <div className="flex items-center mb-3">
                        <Stethoscope className="w-5 h-5 text-blue-600 mr-2" />
                        <h3 className="text-lg font-semibold text-gray-700">தடுப்பு வழிகள் (Preventive Measures)</h3>
                      </div>
                      <ul className="space-y-1">
                        {disease.prevention.map((prevention, idx) => (
                          <li key={idx} className="flex items-start">
                            <span className="w-2 h-2 bg-blue-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                            <span className="text-gray-600">{prevention}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Doctor Warning */}
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <div className="flex items-start">
                      <AlertTriangle className="w-5 h-5 text-red-600 mr-2 mt-0.5 flex-shrink-0" />
                      <div>
                        <h4 className="text-sm font-semibold text-red-800 mb-1">மருத்துவர் பார்க்க வேண்டிய சமயம்</h4>
                        <p className="text-sm text-red-700">{disease.doctor}</p>
                      </div>
                    </div>
                  </div>
                </div>

              {/* Comments & Feedback */}
              <div className="px-6 pb-6">
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-md font-semibold text-gray-800">கருத்துகள் / Comments</h4>
                    <button
                      onClick={() => jumpToFeedbackForDisease(disease.name)}
                      className="text-sm bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg transition-colors"
                      title="Give overall feedback about this disease"
                    >
                      Feedback
                    </button>
                  </div>
                  <div className="space-y-3">
                    {/* Image preview if selected */}
                    {newCommentImages[disease.name] && (
                      <div className="">
                        <img src={newCommentImages[disease.name] || ''} alt="Selected" className="max-h-40 rounded-lg border border-gray-200 mb-2" />
                      </div>
                    )}
                    <div className="flex items-center gap-3 flex-wrap">
                      <label className="cursor-pointer bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-3 py-2 rounded-lg text-sm font-medium transition-colors">
                        Upload image
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleSelectImage(disease.name, e.target.files && e.target.files[0] ? e.target.files[0] : null)}
                        />
                      </label>
                      {newCommentImages[disease.name] && (
                        <button
                          onClick={() => handleSelectImage(disease.name, null)}
                          className="text-sm text-gray-600 hover:text-red-600"
                        >
                          Remove image
                        </button>
                      )}
                    </div>
                    <textarea
                      value={newCommentInputs[disease.name] || ''}
                      onChange={(e) => handleCommentInputChange(disease.name, e.target.value)}
                      placeholder="உங்கள் கருத்தை இங்கே எழுதவும் (Write your feedback here)"
                      className="w-full rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none p-3 text-gray-700"
                      rows={3}
                    />
                    <div className="flex items-center justify-between">
                      <button
                        onClick={() => handleAddComment(disease.name)}
                        className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                      >
                        சேர்க்க (Add)
                      </button>
                      {(commentsByDisease[disease.name] || []).length > 0 && (
                        <button
                          onClick={() => handleClearComments(disease.name)}
                          className="text-gray-600 hover:text-red-600 text-sm"
                        >
                          Clear all
                        </button>
                      )}
                    </div>

                    <div className="mt-2 max-h-44 overflow-y-auto space-y-2 pr-1">
                      {(commentsByDisease[disease.name] || []).map((c) => {
                        const isEditing = editingByDisease[disease.name] === c.id;
                        return (
                          <div key={c.id} className="bg-white border border-gray-200 rounded-lg p-3">
                            <div className="flex items-center justify-between mb-2">
                              <div className="text-sm text-gray-600">
                                <span className="font-medium text-gray-800">{c.username || 'Guest'}</span>
                                <span className="ml-2 text-xs text-gray-400">{new Date(c.createdAt).toLocaleString()}</span>
                                {c.editedAt && (
                                  <span className="ml-2 text-xs text-gray-400">(edited {new Date(c.editedAt).toLocaleString()})</span>
                                )}
                              </div>
                              <div className="flex items-center gap-3">
                                {!isEditing ? (
                                  <button
                                    onClick={() => handleStartEdit(disease.name, c)}
                                    className="text-xs text-blue-600 hover:text-blue-700"
                                  >
                                    Edit
                                  </button>
                                ) : (
                                  <>
                                    <button
                                      onClick={() => handleSaveEdit(disease.name, c.id)}
                                      className="text-xs text-green-600 hover:text-green-700"
                                    >
                                      Save
                                    </button>
                                    <button
                                      onClick={() => handleCancelEdit(disease.name)}
                                      className="text-xs text-gray-600 hover:text-gray-700"
                                    >
                                      Cancel
                                    </button>
                                  </>
                                )}
                                <button
                                  onClick={() => handleDeleteComment(disease.name, c.id)}
                                  className="text-xs text-red-600 hover:text-red-700"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>

                            {c.imageDataUrl && !isEditing && (
                              <img src={c.imageDataUrl} alt="Attachment" className="max-h-48 rounded-lg border border-gray-200 mb-2" />
                            )}

                            {!isEditing ? (
                              <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">{c.text}</p>
                            ) : (
                              <textarea
                                value={editTextInputs[c.id] ?? c.text}
                                onChange={(e) => setEditTextInputs((prev) => ({ ...prev, [c.id]: e.target.value }))}
                                className="w-full rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none p-2 text-gray-700"
                                rows={3}
                              />
                            )}
                          </div>
                        );
                      })}
                      {(commentsByDisease[disease.name] || []).length === 0 && (
                        <p className="text-sm text-gray-500">இன்னும் கருத்துகள் இல்லை (No comments yet)</p>
                      )}
                    </div>
                  </div>
                </div>
                
                </div>
            </div>
          ))}
        </div>

        {/* Footer Disclaimer */}
        <div className="mt-12 bg-white rounded-xl shadow-lg p-6">
          <div className="text-center">
            <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-800 mb-2">முக்கிய குறிப்பு</h3>
            <p className="text-gray-600 text-sm leading-relaxed">
              இந்த தகவல்கள் பொதுவான வீட்டு வைத்தியம் மட்டுமே. தீவிர நோய்களுக்கு தகுந்த மருத்துவரை அணுகவும். 
              எந்த வீட்டு வைத்தியமும் மருத்துவ ஆலோசனைக்கு மாற்றாகாது.
            </p>
          </div>
        </div>
      </div>
      
      {/* Floating ChatBot Button */}
      <ChatBotButton chatbotUrl={import.meta.env.VITE_CHATBOT_URL || 'http://localhost:8501'} />
      {/* Global Suggestion Button */}
      <button
        onClick={() => setShowSuggestionModal(true)}
        className="fixed bottom-20 right-6 z-50 bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 font-medium text-sm md:text-base"
        aria-label="Add suggestion"
      >
        💡 Suggest a remedy/tip
      </button>

      {showSuggestionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-2xl w-[90%] max-w-xl p-6">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-lg font-semibold text-gray-800">Share your suggestion</h4>
              <button onClick={() => setShowSuggestionModal(false)} className="text-gray-500 hover:text-red-600">Close</button>
            </div>
            <p className="text-sm text-gray-600 mb-3">Give a structured suggestion with disease type, symptoms and home remedies.</p>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Disease (நோய்)</label>
                <input
                  type="text"
                  value={suggDisease}
                  onChange={(e) => setSuggDisease(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none p-2 text-gray-700"
                  placeholder="e.g., காய்ச்சல் (Fever)"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">அடையாளங்கள் (Symptoms) — comma separated</label>
                <input
                  type="text"
                  value={suggSymptoms}
                  onChange={(e) => setSuggSymptoms(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none p-2 text-gray-700"
                  placeholder="e.g., உயர் வெப்பம், உடல் வலி, தலைவலி"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">வீட்டு வைத்தியம் (Home remedies) — one per line</label>
                <textarea
                  value={suggRemedies}
                  onChange={(e) => setSuggRemedies(e.target.value)}
                  rows={4}
                  className="w-full rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none p-3 text-gray-700"
                  placeholder={"e.g.\nஇஞ்சி + தேன் சூடான பானம்\nவெந்நீர் கொப்பளிக்கவும்"}
                />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <div className="text-xs text-gray-500">Posted as: <span className="font-medium text-gray-700">{username || 'Guest'}</span></div>
              <div className="space-x-2">
                <button onClick={() => setShowSuggestionModal(false)} className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50">Cancel</button>
                <button onClick={handleSubmitSuggestion} className="px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white">Submit</button>
              </div>
            </div>
            {globalSuggestions.length > 0 && (
              <div className="mt-5 max-h-56 overflow-y-auto space-y-2 pr-1">
                {globalSuggestions.map((s) => (
                  <div key={s.id} className="border border-gray-200 rounded-lg p-3 bg-gray-50">
                    <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
                      <div><span className="font-medium text-gray-700">{s.username || 'Guest'}</span></div>
                      <div>{new Date(s.createdAt).toLocaleString()}</div>
                    </div>
                    <div className="text-sm">
                      <div className="font-semibold text-gray-800">நோய்: <span className="font-normal">{s.disease}</span></div>
                      <div className="mt-1">
                        <div className="font-semibold text-gray-800">அடையாளங்கள்:</div>
                        <ul className="list-disc list-inside text-gray-700">
                          {s.symptoms.map((sym, i) => (<li key={i}>{sym}</li>))}
                        </ul>
                      </div>
                      <div className="mt-1">
                        <div className="font-semibold text-gray-800">வீட்டு வைத்தியம்:</div>
                        <ul className="list-disc list-inside text-gray-700">
                          {s.remedies.map((r, i) => (<li key={i}>{r}</li>))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default HealthRemediesPage;