import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import Masonry from 'react-masonry-css';
import Header from './components/Header';
import PinCard from './components/PinCard';
import PinModal from './components/PinModal';
import { categories, generatePins } from './data/pins';
import { apiRequest } from './api/client';

const breakpointColumns = {
  default: 6,
  1800: 5,
  1400: 4,
  1000: 3,
  700: 2,
};

const sampleComments = [
  { name: 'Sarah M.', text: 'This is absolutely gorgeous!', color: '#4a90d9' },
  { name: 'Tom K.', text: 'Love the composition here!', color: '#e8a838' },
  { name: 'Lisa R.', text: 'Saving this for later', color: '#7b68ee' },
];

function App() {
  const [currentUser, setCurrentUser] = useState({
    id: '',
    name: 'You',
    avatar: 'https://i.pravatar.cc/100?img=5',
    followers: '0',
  });
  const [authToken, setAuthToken] = useState('');

  const [pins, setPins] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPinId, setSelectedPinId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const toastTimerRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(t);
  }, []);
  const showToast = useCallback((message) => {
    setToast(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => setToast(''), 2000);
  }, []);

  const updatePin = useCallback((pinId, updater) => {
    setPins((prev) => prev.map((pin) => (pin.id === pinId ? updater(pin) : pin)));
  }, []);

  useEffect(() => {
    const bootstrapAuth = async () => {
      const storedToken = localStorage.getItem('pinterest_token');
      const storedUser = localStorage.getItem('pinterest_user');

      if (storedToken && storedUser) {
        setAuthToken(storedToken);
        try {
          setCurrentUser(JSON.parse(storedUser));
        } catch {
          // ignore parse errors
        }
        return;
      }

      const demoEmail = import.meta.env.VITE_DEMO_EMAIL || 'demo@pinterest.local';
      const demoPassword = import.meta.env.VITE_DEMO_PASSWORD || 'demo12345';
      const demoName = import.meta.env.VITE_DEMO_NAME || 'Demo User';

      try {
        const register = await apiRequest('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: demoName,
            email: demoEmail,
            password: demoPassword,
            avatarUrl: 'https://i.pravatar.cc/100?img=5',
          }),
        });

        localStorage.setItem('pinterest_token', register.token);
        localStorage.setItem('pinterest_user', JSON.stringify(register.user));
        setAuthToken(register.token);
        setCurrentUser({
          id: register.user.id,
          name: register.user.name,
          avatar: register.user.avatarUrl,
          followers: '0',
        });
      } catch (err) {
        try {
          const login = await apiRequest('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: demoEmail, password: demoPassword }),
          });

          localStorage.setItem('pinterest_token', login.token);
          localStorage.setItem('pinterest_user', JSON.stringify(login.user));
          setAuthToken(login.token);
          setCurrentUser({
            id: login.user.id,
            name: login.user.name,
            avatar: login.user.avatarUrl,
            followers: '0',
          });
        } catch {
          showToast('Auth not configured. Using local demo data.');
        }
      }
    };

    bootstrapAuth();
  }, [showToast]);

  const normalizePin = useCallback((pin) => {
    const seededComments = sampleComments.slice(0, 2).map((comment, idx) => ({
      id: `${pin.id}-seed-${idx}`,
      ...comment,
    }));

    return {
      id: pin._id || pin.id,
      imageUrl: pin.imageUrl,
      title: pin.title,
      description: pin.description || '',
      category: pin.category || 'All',
      height: pin.height || 360,
      saved: false,
      liked: false,
      likesCount: pin.likesCount || 0,
      savesCount: pin.savesCount || 0,
      commentsCount: pin.commentsCount || 0,
      commentsList: pin.commentsList || seededComments,
      author: {
        id: pin.author?._id || pin.author?.id || '',
        name: pin.author?.name || 'Unknown',
        avatar: pin.author?.avatarUrl || pin.author?.avatar || '',
        followers: pin.author?.followersCount ? `${pin.author.followersCount}` : pin.author?.followers || '0',
        following: false,
      },
    };
  }, []);

  useEffect(() => {
    const loadPins = async () => {
      try {
        const payload = await apiRequest('/api/pins');
        const normalized = payload.items.map((pin) => normalizePin(pin));
        setPins(normalized);
      } catch {
        const fallback = generatePins(60).map((pin) => normalizePin(pin));
        setPins(fallback);
      }
    };

    loadPins();
  }, [normalizePin]);

  // Close modal on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') setSelectedPinId(null); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // Prevent body scroll when modal open
  useEffect(() => {
    document.body.style.overflow = selectedPinId ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [selectedPinId]);

  const filteredPins = useMemo(() => {
    let filtered = pins;
    if (activeCategory !== 'All') {
      filtered = filtered.filter(p => p.category === activeCategory);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(p =>
        p.title.toLowerCase().includes(q) ||
        p.author.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    }
    return filtered;
  }, [pins, activeCategory, searchQuery]);

  const handleSearch = useCallback((val) => setSearchQuery(val), []);

  const selectedPin = useMemo(
    () => pins.find((pin) => pin.id === selectedPinId) || null,
    [pins, selectedPinId]
  );

  const handleToggleSave = useCallback(async (pinId) => {
    updatePin(pinId, (pin) => ({
      ...pin,
      saved: !pin.saved,
      savesCount: pin.saved ? Math.max(pin.savesCount - 1, 0) : pin.savesCount + 1,
    }));

    if (!authToken) {
      showToast('Sign in to save pins');
      return;
    }

    try {
      const data = await apiRequest(`/api/pins/${pinId}/save`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      updatePin(pinId, (pin) => ({
        ...pin,
        saved: data.saved,
        savesCount: data.savesCount,
      }));
    } catch {
      showToast('Save failed');
    }
  }, [authToken, showToast, updatePin]);

  const handleToggleLike = useCallback(async (pinId) => {
    updatePin(pinId, (pin) => ({
      ...pin,
      liked: !pin.liked,
      likesCount: pin.liked ? Math.max(pin.likesCount - 1, 0) : pin.likesCount + 1,
    }));

    if (!authToken) {
      showToast('Sign in to like pins');
      return;
    }

    try {
      const data = await apiRequest(`/api/pins/${pinId}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      updatePin(pinId, (pin) => ({
        ...pin,
        liked: data.liked,
        likesCount: data.likesCount,
      }));
    } catch {
      showToast('Like failed');
    }
  }, [authToken, showToast, updatePin]);

  const handleToggleFollow = useCallback(async (pinId) => {
    updatePin(pinId, (pin) => ({
      ...pin,
      author: { ...pin.author, following: !pin.author.following },
    }));

    const pin = pins.find((item) => item.id === pinId);
    if (!pin?.author?.id) return;
    if (!authToken) {
      showToast('Sign in to follow');
      return;
    }

    try {
      const data = await apiRequest(`/api/users/${pin.author.id}/follow`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      updatePin(pinId, (item) => ({
        ...item,
        author: {
          ...item.author,
          following: data.following,
          followers: `${data.followersCount}`,
        },
      }));
    } catch {
      showToast('Follow failed');
    }
  }, [authToken, pins, showToast, updatePin]);

  const handleAddComment = useCallback(async (pinId, text) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    if (!authToken) {
      showToast('Sign in to comment');
      return;
    }

    try {
      const data = await apiRequest(`/api/pins/${pinId}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ text: trimmed }),
      });

      updatePin(pinId, (pin) => ({
        ...pin,
        commentsList: [
          {
            id: data.comment._id || data.comment.id,
            name: data.comment.author?.name || currentUser.name,
            text: data.comment.text,
            color: '#0074e8',
          },
          ...pin.commentsList,
        ],
        commentsCount: pin.commentsCount + 1,
      }));
    } catch {
      showToast('Comment failed');
    }
  }, [authToken, currentUser.name, showToast, updatePin]);

  const loadComments = useCallback(async (pinId) => {
    try {
      const data = await apiRequest(`/api/pins/${pinId}/comments`);
      updatePin(pinId, (pin) => ({
        ...pin,
        commentsList: data.items.map((comment) => ({
          id: comment._id || comment.id,
          name: comment.author?.name || 'Anonymous',
          text: comment.text,
          color: '#0074e8',
        })),
        commentsCount: data.total,
      }));
    } catch {
      // keep current comments
    }
  }, [updatePin]);

  const handleShare = useCallback(async (pin) => {
    const url = `${window.location.origin}/?pin=${pin.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: pin.title, text: pin.description, url });
        showToast('Shared');
        return;
      }
      await navigator.clipboard?.writeText(url);
      showToast('Link copied');
    } catch {
      showToast('Could not share');
    }
  }, [showToast]);

  const handleCopyLink = useCallback(async (pin) => {
    const url = `${window.location.origin}/?pin=${pin.id}`;
    try {
      await navigator.clipboard?.writeText(url);
      showToast('Link copied');
    } catch {
      showToast('Copy failed');
    }
  }, [showToast]);

  const handleCreatePin = useCallback(async () => {
    const title = window.prompt('Pin title');
    if (!title) return;
    const imageUrl = window.prompt('Image URL (https://...)');
    if (!imageUrl) return;
    const description = window.prompt('Description (optional)') || '';
    const categoryInput = window.prompt(`Category (${categories.join(', ')})`, 'All') || 'All';
    const normalizedCategory = categories.includes(categoryInput) ? categoryInput : 'All';

    if (!authToken) {
      showToast('Sign in to create pins');
      return;
    }

    try {
      const payload = await apiRequest('/api/pins', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          title,
          description,
          category: normalizedCategory,
          imageUrl,
        }),
      });

      const newPin = normalizePin(payload.pin);
      setPins((prev) => [newPin, ...prev]);
      setActiveCategory('All');
      setSearchQuery('');
      showToast('Pin created');
    } catch {
      showToast('Create failed');
    }
  }, [authToken, normalizePin, showToast]);

  const handleHeaderAction = useCallback((action) => {
    const messages = {
      notifications: 'No new notifications',
      messages: 'No new messages',
      profile: 'Profile menu coming soon',
      account: 'Account options coming soon',
    };
    showToast(messages[action] || 'Action not available');
  }, [showToast]);

  return (
    <>
      <Header
        onSearch={handleSearch}
        onCreate={handleCreatePin}
        onNavChange={() => setActiveCategory('All')}
        onAction={handleHeaderAction}
      />
      <main className="main-content">
        <div className="category-pills">
          {categories.map(cat => (
            <button
              key={cat}
              className={`category-pill ${activeCategory === cat ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat)}
              style={activeCategory !== cat ? { background: '#e0e0e0', color: '#111' } : {}}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="loading-container">
            <div className="spinner" />
          </div>
        ) : (
          <Masonry
            breakpointCols={breakpointColumns}
            className="masonry-grid"
            columnClassName="masonry-grid_column"
          >
            {filteredPins.map(pin => (
              <PinCard
                key={pin.id}
                pin={pin}
                onClick={(id) => {
                  setSelectedPinId(id);
                  loadComments(id);
                }}
                onSave={handleToggleSave}
                onShare={handleShare}
                onMore={() => showToast('More actions coming soon')}
              />
            ))}
          </Masonry>
        )}

        {filteredPins.length === 0 && !loading && (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#767676' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🔍</div>
            <div style={{ fontSize: 20, fontWeight: 600 }}>No pins found</div>
            <div style={{ fontSize: 14, marginTop: 8 }}>Try a different search or category</div>
          </div>
        )}
      </main>

      {selectedPin && (
        <PinModal
          pin={selectedPin}
          onClose={() => setSelectedPinId(null)}
          onSave={handleToggleSave}
          onLike={handleToggleLike}
          onFollow={handleToggleFollow}
          onShare={handleShare}
          onCopyLink={handleCopyLink}
          onAddComment={handleAddComment}
          onMore={() => showToast('More actions coming soon')}
        />
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </>
  );
}

export default App;
