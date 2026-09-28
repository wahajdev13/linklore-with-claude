import { useState, useEffect, useCallback } from 'react';
import { signOut } from 'firebase/auth';
import { collection, getDocs, addDoc, deleteDoc, doc, updateDoc, query, orderBy } from 'firebase/firestore';
import { db } from '../../firebase';
import { auth } from '../../firebaseAuth';
import useScrollLock from '../../hooks/useScrollLock';
import { sanitizeExternalUrl } from '../../utils/externalUrl';
import { getYouTubeEmbedUrl } from '../../utils/video';

const ORDER_STATUSES = ['New', 'Contacted', 'Delivered'];
const CATEGORIES = ['Memories', 'Proposal', 'Valentine', 'Birthday', 'Anniversary', 'Apology'];

// Status carries the whole triage model, so each one owns its colour everywhere
// it appears: pink needs action, amber is waiting on them, emerald is finished.
const STATUS_STYLES = {
  New: { chip: 'bg-pink-500/12 text-pink-300 border-pink-400/30', dot: 'bg-pink-400' },
  Contacted: { chip: 'bg-amber-500/12 text-amber-300 border-amber-400/30', dot: 'bg-amber-400' },
  Delivered: { chip: 'bg-emerald-500/12 text-emerald-300 border-emerald-400/30', dot: 'bg-emerald-400' },
};

const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0F]';

const fieldClass = 'w-full bg-[#1A1A24] border border-white/[0.06] hover:border-white/[0.12] rounded-xl px-4 py-3 text-sm placeholder:text-white/25 focus:border-pink-400/50 focus:bg-black/25 focus:outline-none focus:ring-4 focus:ring-pink-500/10 transition-all';
const fieldLabelClass = 'block text-[11px] uppercase tracking-[0.16em] text-white/40 mb-2 font-medium';
const hintClass = 'text-[11px] text-white/28 mt-1.5 leading-relaxed';

function validateTemplateUrls({ thumbnail, liveDemoUrl, videoLink }) {
  if (!sanitizeExternalUrl(thumbnail)) {
    return 'Thumbnail URL must start with http:// or https://.';
  }

  if (liveDemoUrl && !sanitizeExternalUrl(liveDemoUrl)) {
    return 'Live demo URL must start with http:// or https://.';
  }

  if (videoLink && !getYouTubeEmbedUrl(videoLink)) {
    return 'Video link must be a valid YouTube URL.';
  }

  return '';
}

// Pure module-level helpers — no component state, no hooks.
// Defined here so Date.now() is not called inside a component body during
// render (which triggers react-hooks/purity).
function formatOrderDate(createdAt) {
  if (!createdAt?.toDate) return 'Just now';
  const date = createdAt.toDate();
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  if (minutes < 10080) return `${Math.floor(minutes / 1440)}d ago`;
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatExactDate(createdAt) {
  if (!createdAt?.toDate) return '';
  return createdAt.toDate().toLocaleString(undefined, {
    weekday: 'short', day: 'numeric', month: 'short',
    hour: '2-digit', minute: '2-digit',
  });
}

function Detail({ label, value, copyable }) {
  const [copied, setCopied] = useState(false);
  const text = String(value ?? '');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // Clipboard can be blocked; the value is on screen either way.
    }
  };

  return (
    <div className="min-w-0">
      <p className="text-[10px] uppercase tracking-[0.18em] text-white/35 mb-1.5">{label}</p>
      <div className="flex items-start gap-2">
        <p className="text-sm text-white/80 break-words whitespace-pre-wrap min-w-0">{text}</p>
        {copyable && text && (
          <button
            type="button"
            onClick={copy}
            title={`Copy ${label.toLowerCase()}`}
            className={`shrink-0 rounded-md p-1 text-white/30 transition-colors hover:bg-white/8 hover:text-white/80 ${focusRing}`}
          >
            {copied ? (
              <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
            ) : (
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2v-2m-6-9h6a2 2 0 012 2v6m-8-8V5a2 2 0 012-2h2.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V13" /></svg>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Orders
  const [activeTab, setActiveTab] = useState('templates');
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState('');
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState(null);

  // UI States
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Form State
  const defaultForm = {
    title: '', description: '', price: '', discount: '', category: 'Memories',
    thumbnail: '', videoLink: '', liveDemoUrl: '', gradient: 'from-pink-500/30 via-rose-400/20 to-purple-500/30', accent: 'New'
  };
  const [formData, setFormData] = useState(defaultForm);
  const [editingId, setEditingId] = useState(null);

  const showToast = useCallback((message, tone = 'success') => {
    setToast({ message, tone });
    setTimeout(() => setToast(null), 2600);
  }, []);

  const fetchOrders = useCallback(async ({ autoRoute = false } = {}) => {
    setOrdersLoading(true);
    setOrdersError('');
    try {
      const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const fetched = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      setOrders(fetched);
      // On first load, open on Orders when something is waiting, so the first
      // screen you see is the work that needs doing.
      if (autoRoute && fetched.some((o) => (o.status || 'New') === 'New')) {
        setActiveTab('orders');
      }
    } catch (error) {
      console.error('Error fetching orders: ', error);
      setOrdersError(
        error.code === 'permission-denied'
          ? 'Firestore denied access to orders. Check that the orders rule allows your admin account to read.'
          : error.message || 'Could not load orders.'
      );
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const updateOrderStatus = async (orderId, status) => {
    const previous = orders;
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    try {
      await updateDoc(doc(db, 'orders', orderId), { status });
      showToast(`Marked ${status.toLowerCase()}`);
    } catch (error) {
      console.error('Error updating order status: ', error);
      setOrders(previous);
      showToast('Could not update status', 'error');
    }
  };

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const querySnapshot = await getDocs(collection(db, 'templates'));
      const fetchedTemplates = [];
      querySnapshot.forEach((doc) => {
        fetchedTemplates.push({ id: doc.id, ...doc.data() });
      });
      setTemplates(fetchedTemplates);
    } catch (error) {
      console.error("Error fetching templates: ", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchTemplates();
    fetchOrders({ autoRoute: true });
  }, [fetchTemplates, fetchOrders]);

  const handleLogout = async () => {
    await signOut(auth);
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const openNewPanel = () => {
    setEditingId(null);
    setFormData(defaultForm);
    setIsPanelOpen(true);
    setActiveDropdownId(null);
  };

  const closePanel = useCallback(() => {
    setIsPanelOpen(false);
    setIsCategoryDropdownOpen(false);
    setTimeout(() => {
      setEditingId(null);
      setFormData(defaultForm);
      setErrorMsg('');
    }, 300); // Wait for slide animation
    // defaultForm is a stable literal for reset purposes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleEdit = (template) => {
    setFormData({
      title: template.title || '',
      description: template.description || '',
      price: template.price || '',
      discount: template.discount || '',
      category: template.category || 'Memories',
      thumbnail: template.thumbnail || '',
      videoLink: template.videoLink || '',
      liveDemoUrl: template.liveDemoUrl || '',
      gradient: template.gradient || 'from-pink-500/30 via-rose-400/20 to-purple-500/30',
      accent: template.accent || 'New'
    });
    setEditingId(template.id);
    setIsPanelOpen(true);
    setActiveDropdownId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const urlError = validateTemplateUrls(formData);
    if (urlError) {
      setErrorMsg(urlError);
      return;
    }
    setIsSaving(true);
    try {
      if (editingId) {
        const templateRef = doc(db, 'templates', editingId);
        await updateDoc(templateRef, formData);
      } else {
        await addDoc(collection(db, 'templates'), formData);
      }
      const wasEditing = Boolean(editingId);
      closePanel();
      fetchTemplates();
      showToast(wasEditing ? 'Changes saved' : 'Template published');
    } catch (error) {
      console.error("Error saving template: ", error);
      setErrorMsg(
        error.code === 'permission-denied'
          ? 'Firestore denied the write. Check that your templates rule allows your admin account.'
          : error.message || 'Could not save the template.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteClick = (id) => {
    setTemplateToDelete(id);
    setActiveDropdownId(null);
  };

  const confirmDelete = async () => {
    if (!templateToDelete) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, 'templates', templateToDelete));
      fetchTemplates();
      showToast('Template deleted');
    } catch (error) {
      console.error("Error deleting template: ", error);
      showToast('Could not delete template', 'error');
    } finally {
      setIsDeleting(false);
      setTemplateToDelete(null);
    }
  };

  const toggleDropdown = (id, e) => {
    e.stopPropagation();
    setActiveDropdownId(activeDropdownId === id ? null : id);
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setActiveDropdownId(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  // Escape backs out of whatever is open, innermost first, and the page behind
  // the slide-over stays put instead of scrolling.
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (templateToDelete) { if (!isDeleting) setTemplateToDelete(null); return; }
      if (isCategoryDropdownOpen) { setIsCategoryDropdownOpen(false); return; }
      if (isPanelOpen) closePanel();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [templateToDelete, isDeleting, isCategoryDropdownOpen, isPanelOpen, closePanel]);

  // useScrollLock handles body overflow AND wheel/touch cancellation — plain
  // `overflow: hidden` on body alone doesn't stop wheel gestures because the
  // viewport scrolls on <html>, not <body>. See hooks/useScrollLock.js.
  useScrollLock(isPanelOpen || Boolean(templateToDelete));

  const getNumericPrice = (priceStr) => {
    if (!priceStr) return 0;
    const match = String(priceStr).match(/\d+(\.\d+)?/);
    return match ? parseFloat(match[0]) : 0;
  };

  const numericPrice = getNumericPrice(formData.price);
  const discountAmount = formData.discount ? numericPrice * (parseFloat(formData.discount) / 100) : 0;
  const finalPrice = Math.max(0, numericPrice - discountAmount).toFixed(2);

  const newOrderCount = orders.filter((o) => (o.status || 'New') === 'New').length;

  const statusCounts = ORDER_STATUSES.reduce((acc, s) => {
    acc[s] = orders.filter((o) => (o.status || 'New') === s).length;
    return acc;
  }, {});

  const visibleOrders = statusFilter === 'All'
    ? orders
    : orders.filter((o) => (o.status || 'New') === statusFilter);

  return (
    <div className="min-h-screen bg-transparent text-white font-sans selection:bg-[#EC4899]/30">
      {/* Top Navigation */}
      <nav className="sticky top-0 z-30 bg-[#0B0B0F]/85 backdrop-blur-xl border-b border-white/[0.06] px-5 md:px-12 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 md:gap-8 min-w-0">
            <h1 className="text-lg md:text-2xl font-bold tracking-tight bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent shrink-0">
              LinkLore
              <span className="hidden sm:inline"> Admin</span>
            </h1>
            <div className="flex items-center gap-1 bg-white/[0.04] p-1 rounded-xl border border-white/[0.06]">
              {[
                { key: 'templates', label: 'Templates', count: templates.length },
                { key: 'orders', label: 'Orders', badge: newOrderCount },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  aria-current={activeTab === tab.key ? 'page' : undefined}
                  className={`relative px-3 md:px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2 ${focusRing} ${
                    activeTab === tab.key
                      ? 'bg-white/[0.10] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                      : 'text-white/45 hover:text-white/80'
                  }`}
                >
                  {tab.label}
                  {tab.badge > 0 && (
                    <span className="min-w-[18px] px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-pink-500 text-white leading-none flex items-center justify-center">
                      {tab.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeTab === 'templates' && (
              <button
                onClick={openNewPanel}
                className={`hidden md:flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-black font-medium text-sm transition-all hover:bg-white/90 active:scale-95 ${focusRing}`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                New template
              </button>
            )}
            <button
              onClick={handleLogout}
              title="Log out"
              className={`p-2 md:px-4 md:py-2 rounded-xl text-white/45 hover:text-white hover:bg-white/[0.06] transition-all active:scale-95 text-sm font-medium ${focusRing}`}
            >
              <span className="hidden md:inline">Log out</span>
              <svg className="w-5 h-5 md:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            </button>
          </div>
        </div>
      </nav>

      {/* Main Gallery Area */}
      <main className="max-w-7xl mx-auto px-6 md:px-12 py-12">
        {activeTab === 'templates' && (
        <>
        <div className="flex items-end justify-between mb-8 gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-[-0.02em]">Templates</h2>
            <p className="text-white/40 text-sm mt-1">
              {loading ? 'Loading…' : `${templates.length} live on your site`}
            </p>
          </div>
          <button
            onClick={openNewPanel}
            className={`md:hidden flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-black font-medium text-sm transition-all active:scale-95 shrink-0 ${focusRing}`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            New
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-white/5 bg-[#12121A] overflow-hidden animate-pulse">
                <div className="aspect-[4/3] bg-white/[0.04]" />
                <div className="p-5 space-y-3">
                  <div className="h-4 w-2/3 rounded bg-white/[0.06]" />
                  <div className="h-3 w-full rounded bg-white/[0.04]" />
                  <div className="h-3 w-4/5 rounded bg-white/[0.04]" />
                </div>
              </div>
            ))}
          </div>
        ) : templates.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 text-center border border-dashed border-white/10 rounded-3xl bg-white/[0.02]">
            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center text-white/30 mb-4">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            </div>
            <h3 className="text-lg font-medium mb-1.5">No templates yet</h3>
            <p className="text-white/40 text-sm mb-6 max-w-xs leading-relaxed">Your first template will show up here and on your live site.</p>
            <button onClick={openNewPanel} className={`px-6 py-2.5 rounded-xl bg-white text-black font-medium text-sm transition-all hover:bg-white/90 active:scale-95 ${focusRing}`}>
              Create your first template
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {templates.map((template) => (
              (() => {
                const safeThumbnail = sanitizeExternalUrl(template.thumbnail);
                return (
              <div
                key={template.id}
                onClick={() => handleEdit(template)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleEdit(template); }}
                role="button"
                tabIndex={0}
                aria-label={`Edit ${template.title}`}
                className={`group relative bg-[#12121A] rounded-2xl border border-white/5 hover:border-white/[0.14] hover:-translate-y-0.5 hover:shadow-[0_20px_50px_rgba(0,0,0,0.35)] transition-all duration-300 overflow-visible flex flex-col h-full cursor-pointer ${focusRing}`}
              >
                {/* Image Section */}
                <div className="relative aspect-[4/3] rounded-t-2xl overflow-hidden bg-black/50 shrink-0">
                  {safeThumbnail ? (
                    <img src={safeThumbnail} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                  ) : (
                    <div className={`w-full h-full bg-gradient-to-br ${template.gradient}`} />
                  )}

                  {/* Hover hint — makes the whole card's click target explicit. */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center pointer-events-none">
                    <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 backdrop-blur-md border border-white/20 text-xs font-medium">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                      Edit
                    </span>
                  </div>

                  {template.accent && (
                    <div className="absolute top-3 left-3 px-2 py-1 bg-black/50 backdrop-blur-md rounded border border-white/10 text-[10px] uppercase tracking-wider text-white/90">
                      {template.accent}
                    </div>
                  )}

                  {/* Action Menu (...) */}
                  <div className="absolute top-3 right-3">
                    <button
                      onClick={(e) => toggleDropdown(template.id, e)}
                      className="p-1.5 rounded-lg bg-black/40 backdrop-blur-md border border-white/10 text-white hover:bg-black/60 transition-colors"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h.01M12 12h.01M19 12h.01M6 12a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0z" /></svg>
                    </button>

                    {activeDropdownId === template.id && (
                      <div className="absolute right-0 mt-2 w-36 bg-[#1A1A24] border border-white/10 rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 z-20">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleEdit(template); }}
                          className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-left text-white/80 hover:text-white hover:bg-white/5 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                          Edit
                        </button>
                        <div className="h-px w-full bg-white/5" />
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDeleteClick(template.id); }}
                          className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-left text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Details Section */}
                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <h3 className="font-semibold text-base line-clamp-1">{template.title}</h3>
                    <div className="flex flex-col items-end shrink-0">
                      <span className="font-medium text-sm">{template.price}</span>
                      {template.discount && (
                        <span className="text-[10px] text-pink-400 font-medium bg-pink-500/10 px-1.5 py-0.5 rounded mt-0.5">{template.discount}% OFF</span>
                      )}
                    </div>
                  </div>
                  <p className="text-white/40 text-xs line-clamp-2 mb-4 flex-1">{template.description}</p>
                  <div className="flex items-center gap-2 pt-4 border-t border-white/5">
                    <div className="w-2 h-2 rounded-full bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.5)]" />
                    <span className="text-[11px] uppercase tracking-widest text-white/50">{template.category}</span>
                  </div>
                </div>
              </div>
                );
              })()
            ))}
          </div>
        )}
        </>
        )}

        {activeTab === 'orders' && (
          <>
            <div className="flex items-end justify-between mb-6 gap-4">
              <div>
                <h2 className="text-2xl font-semibold tracking-[-0.02em]">Orders</h2>
                <p className="text-white/40 text-sm mt-1">
                  {ordersLoading
                    ? 'Loading…'
                    : newOrderCount > 0
                      ? `${newOrderCount} waiting on you`
                      : orders.length > 0 ? 'All caught up' : 'No orders yet'}
                </p>
              </div>
              <button
                onClick={fetchOrders}
                disabled={ordersLoading}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white/60 hover:text-white hover:bg-white/[0.08] font-medium text-sm transition-all active:scale-95 disabled:opacity-40 shrink-0 ${focusRing}`}
              >
                <svg className={`w-4 h-4 ${ordersLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>

            {/* Status is how you triage, so it doubles as the filter. */}
            {orders.length > 0 && (
              <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1">
                {['All', ...ORDER_STATUSES].map((s) => {
                  const count = s === 'All' ? orders.length : statusCounts[s];
                  const active = statusFilter === s;
                  return (
                    <button
                      key={s}
                      onClick={() => setStatusFilter(s)}
                      className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-medium whitespace-nowrap transition-all active:scale-95 ${focusRing} ${
                        active
                          ? 'bg-white/[0.10] border-white/20 text-white'
                          : 'bg-white/[0.02] border-white/[0.08] text-white/45 hover:text-white/80 hover:border-white/15'
                      }`}
                    >
                      {s !== 'All' && <span className={`w-1.5 h-1.5 rounded-full ${STATUS_STYLES[s].dot}`} />}
                      {s}
                      <span className={active ? 'text-white/50' : 'text-white/25'}>{count}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {ordersError && (
              <div className="mb-6 rounded-xl border border-red-500/25 bg-red-500/[0.08] px-4 py-3.5 text-sm text-red-300 flex items-start gap-3">
                <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <div className="min-w-0">
                  <p>{ordersError}</p>
                  <button onClick={fetchOrders} className={`mt-1.5 underline underline-offset-2 hover:text-red-200 ${focusRing}`}>
                    Try again
                  </button>
                </div>
              </div>
            )}

            {ordersLoading ? (
              <div className="flex flex-col gap-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="rounded-2xl border border-white/5 bg-[#12121A] p-5 animate-pulse flex items-center gap-4">
                    <div className="h-5 w-16 rounded-full bg-white/[0.06]" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-1/3 rounded bg-white/[0.06]" />
                      <div className="h-3 w-1/2 rounded bg-white/[0.04]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : orders.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-28 text-center border border-dashed border-white/10 rounded-3xl bg-white/[0.02]">
                <div className="w-16 h-16 rounded-2xl bg-white/[0.04] flex items-center justify-center text-white/25 mb-5">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
                </div>
                <h3 className="text-lg font-medium mb-1.5">No orders yet</h3>
                <p className="text-white/40 text-sm max-w-xs leading-relaxed">
                  When someone submits the order form on a template page, they&rsquo;ll show up here.
                </p>
              </div>
            ) : visibleOrders.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-white/10 rounded-3xl bg-white/[0.02]">
                <h3 className="text-base font-medium mb-1.5">Nothing marked {statusFilter.toLowerCase()}</h3>
                <button onClick={() => setStatusFilter('All')} className={`text-pink-300 text-sm hover:text-pink-200 underline underline-offset-2 ${focusRing}`}>
                  Show all orders
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {visibleOrders.map((order) => {
                  const status = order.status || 'New';
                  const isOpen = expandedOrderId === order.id;
                  const style = STATUS_STYLES[status] || STATUS_STYLES.New;

                  return (
                    <div
                      key={order.id}
                      className={`rounded-2xl border bg-[#12121A] overflow-hidden transition-all duration-300 ${isOpen ? 'border-white/[0.14] shadow-[0_20px_50px_rgba(0,0,0,0.3)]' : 'border-white/5 hover:border-white/10'}`}
                    >
                      <button
                        onClick={() => setExpandedOrderId(isOpen ? null : order.id)}
                        aria-expanded={isOpen}
                        className={`w-full flex items-center gap-3 sm:gap-4 p-4 sm:p-5 text-left hover:bg-white/[0.02] transition-colors ${focusRing}`}
                      >
                        <span className={`px-2.5 py-1 rounded-full border text-[10px] uppercase tracking-[0.12em] font-semibold shrink-0 ${style.chip}`}>
                          {status}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-[15px] truncate">{order.fullName}</p>
                          <p className="text-white/40 text-xs truncate mt-0.5">
                            {order.templateName || 'Template'}
                            {order.phone && <span className="text-white/25"> · {order.phone}</span>}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-medium tabular-nums">{order.displayedPrice || '—'}</p>
                          <p className="text-white/35 text-xs mt-0.5" title={formatExactDate(order.createdAt)}>
                            {formatOrderDate(order.createdAt)}
                          </p>
                        </div>
                        <svg className={`w-4 h-4 text-white/25 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                      </button>

                      {isOpen && (
                        <div className="px-4 sm:px-5 pb-5 border-t border-white/5 animate-in fade-in slide-in-from-top-1 duration-200">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 pt-5">
                            <Detail label="Phone" value={order.phone || '—'} copyable />
                            <Detail label="Email" value={order.email || 'Not provided'} copyable={Boolean(order.email)} />
                            <Detail label="Country" value={order.country || '—'} />
                            <Detail label="Option" value={order.option === 'custom' ? 'With customization' : 'No customization'} />
                            {order.option === 'custom' ? (
                              <>
                                <Detail label="Images to send" value={order.imageCount ?? '—'} />
                                <Detail label="Colour theme" value={order.colorTheme || 'Not specified'} />
                                <div className="sm:col-span-2">
                                  <Detail label="Special request" value={order.specialRequest || 'None'} />
                                </div>
                                <div className="sm:col-span-2">
                                  <Detail label="Message / letter" value={order.message || '—'} copyable={Boolean(order.message)} />
                                </div>
                              </>
                            ) : (
                              <Detail label="Recipient" value={order.recipientName || '—'} />
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 pt-5 mt-5 border-t border-white/5">
                            <a
                              href={`https://wa.me/${(order.phone || '').replace(/[^\d]/g, '')}?text=${encodeURIComponent(`Hi ${order.fullName}, about your LinkLore order for ${order.templateName || 'your template'}...`)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-disabled={!order.phone}
                              className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-all active:scale-95 ${focusRing} ${
                                order.phone
                                  ? 'bg-emerald-500/[0.10] border-emerald-400/25 text-emerald-300 hover:bg-emerald-500/[0.18]'
                                  : 'pointer-events-none opacity-35 bg-white/[0.04] border-white/[0.08] text-white/40'
                              }`}
                            >
                              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" /></svg>
                              {order.phone ? 'Message on WhatsApp' : 'No number on file'}
                            </a>
                            {order.email && (
                              <a
                                href={`mailto:${order.email}`}
                                className={`px-4 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white/60 hover:text-white hover:bg-white/[0.08] text-sm font-medium transition-all active:scale-95 ${focusRing}`}
                              >
                                Email
                              </a>
                            )}
                            <div className="flex items-center gap-1 sm:ml-auto bg-white/[0.04] p-1 rounded-xl border border-white/[0.06]">
                              {ORDER_STATUSES.map((s) => (
                                <button
                                  key={s}
                                  onClick={() => updateOrderStatus(order.id, s)}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${focusRing} ${
                                    status === s ? 'bg-white/[0.12] text-white' : 'text-white/40 hover:text-white/80'
                                  }`}
                                >
                                  {s}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>

      {/* Slide-over Form Panel */}
      {/* Backdrop */}
      {isPanelOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity duration-300"
          onClick={closePanel}
        />
      )}

      {/* Panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editingId ? 'Edit template' : 'New template'}
        className={`fixed inset-y-0 right-0 w-full max-w-md bg-[#12121A] border-l border-white/10 shadow-2xl z-50 transform transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] flex flex-col ${isPanelOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/[0.06] shrink-0">
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.01em]">{editingId ? 'Edit template' : 'New template'}</h2>
            <p className="text-white/35 text-xs mt-0.5">
              {editingId ? 'Changes go live immediately' : 'It appears on your site once published'}
            </p>
          </div>
          <button
            onClick={closePanel}
            title="Close"
            className={`p-2 text-white/45 hover:text-white rounded-lg hover:bg-white/[0.06] transition-colors active:scale-95 ${focusRing}`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 scrollbar-hide">
          {errorMsg && (
            <div className="mb-6 p-4 rounded-xl bg-red-500/[0.08] border border-red-500/25 text-red-300 text-sm flex items-start gap-3">
              <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              <span className="min-w-0">{errorMsg}</span>
            </div>
          )}

          <form id="templateForm" onSubmit={handleSubmit} className="space-y-5">
            {/* Live preview — confirms the thumbnail URL actually resolves
                before you publish it to the storefront. */}
            <div>
              <label className={fieldLabelClass}>Preview</label>
              <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-black/40 border border-white/[0.06]">
                {sanitizeExternalUrl(formData.thumbnail) ? (
                  <img
                    src={sanitizeExternalUrl(formData.thumbnail)}
                    alt=""
                    className="w-full h-full object-cover"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    onLoad={(e) => { e.currentTarget.style.display = 'block'; }}
                  />
                ) : (
                  <div className={`w-full h-full bg-gradient-to-br ${formData.gradient}`} />
                )}
                {formData.accent && (
                  <div className="absolute top-3 left-3 px-2 py-1 bg-black/50 backdrop-blur-md rounded border border-white/10 text-[10px] uppercase tracking-wider text-white/90">
                    {formData.accent}
                  </div>
                )}
                {!formData.thumbnail && (
                  <div className="absolute inset-0 flex items-center justify-center text-white/30 text-xs">
                    Add a thumbnail URL below
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className={fieldLabelClass}>Title</label>
              <input required name="title" value={formData.title} onChange={handleInputChange} className={fieldClass} placeholder="E.g. Vintage Proposal" />
            </div>

            <div>
              <label className={fieldLabelClass}>Description</label>
              <textarea required name="description" value={formData.description} onChange={handleInputChange} rows="3" className={`${fieldClass} resize-none`} placeholder="Describe the template..." />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={fieldLabelClass}>Price</label>
                <input required name="price" value={formData.price} onChange={handleInputChange} className={fieldClass} placeholder="$19.99" />
              </div>
              <div>
                <label className={fieldLabelClass}>Discount %</label>
                <input name="discount" value={formData.discount} onChange={handleInputChange} className={fieldClass} placeholder="20" inputMode="numeric" />
                {formData.price && formData.discount && (
                  <p className="text-[11px] text-pink-300 mt-2 font-medium tabular-nums">Sells for ${finalPrice}</p>
                )}
              </div>
            </div>

            <div className="relative">
              <label className={fieldLabelClass}>Category</label>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setIsCategoryDropdownOpen(!isCategoryDropdownOpen); }}
                aria-expanded={isCategoryDropdownOpen}
                className={`w-full bg-[#1A1A24] border border-white/[0.06] hover:border-white/[0.12] rounded-xl px-4 py-3 text-sm flex items-center justify-between transition-all text-left ${focusRing}`}
              >
                <span>{formData.category}</span>
                <svg className={`w-4 h-4 transition-transform duration-200 text-white/45 ${isCategoryDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
              </button>

              {isCategoryDropdownOpen && (
                <div className="absolute z-10 w-full mt-2 bg-[#232331] border border-white/10 rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => { setFormData({ ...formData, category: cat }); setIsCategoryDropdownOpen(false); }}
                      className={`w-full text-left px-4 py-3 text-sm transition-colors hover:bg-pink-500/20 hover:text-pink-200 ${formData.category === cat ? 'bg-white/[0.06] text-pink-300 font-medium' : 'text-white/70'}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
              <p className={hintClass}>Customers filter by this on the storefront.</p>
            </div>

            <div>
              <label className={fieldLabelClass}>Thumbnail URL</label>
              <input required name="thumbnail" value={formData.thumbnail} onChange={handleInputChange} className={fieldClass} placeholder="https://..." />
            </div>

            <div>
              <label className={fieldLabelClass}>Video link <span className="normal-case tracking-normal text-white/25">(optional)</span></label>
              <input name="videoLink" value={formData.videoLink} onChange={handleInputChange} className={fieldClass} placeholder="https://youtube.com/..." />
            </div>

            <div>
              <label className={fieldLabelClass}>Live demo URL <span className="normal-case tracking-normal text-white/25">(optional)</span></label>
              <input name="liveDemoUrl" value={formData.liveDemoUrl} onChange={handleInputChange} className={fieldClass} placeholder="https://your-demo.vercel.app" />
              <p className={hintClass}>Adds a &ldquo;View live demo&rdquo; button to the template page.</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={fieldLabelClass}>Badge text</label>
                <input name="accent" value={formData.accent} onChange={handleInputChange} className={fieldClass} placeholder="New" />
              </div>
              <div>
                <label className={fieldLabelClass}>Gradient fallback</label>
                <input name="gradient" value={formData.gradient} onChange={handleInputChange} className={fieldClass} />
                <p className={hintClass}>Shown if the thumbnail fails to load.</p>
              </div>
            </div>
          </form>
        </div>

        <div className="px-6 py-5 border-t border-white/[0.06] shrink-0 bg-[#0B0B0F]/60 backdrop-blur-md flex gap-3">
          <button
            type="button"
            onClick={closePanel}
            className={`px-4 py-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-sm font-medium text-white/60 hover:text-white hover:bg-white/[0.08] transition-all active:scale-95 ${focusRing}`}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="templateForm"
            disabled={isSaving}
            className={`flex-1 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 px-4 py-3.5 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(236,72,153,0.22)] transition-all active:scale-95 hover:shadow-[0_14px_40px_rgba(236,72,153,0.35)] disabled:opacity-60 disabled:cursor-not-allowed ${focusRing}`}
          >
            {isSaving && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
            {isSaving ? 'Saving…' : editingId ? 'Save changes' : 'Publish template'}
          </button>
        </div>
      </div>

      {/* Delete confirmation */}
      {templateToDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/65 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => !isDeleting && setTemplateToDelete(null)} />
          <div role="dialog" aria-modal="true" className="relative w-full max-w-sm bg-[#1A1A24] border border-white/10 rounded-3xl p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200 text-center">
            <div className="w-14 h-14 rounded-2xl bg-red-500/10 text-red-400 flex items-center justify-center mx-auto mb-5">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            </div>
            <h3 className="text-xl font-bold mb-2 tracking-[-0.01em]">Delete this template?</h3>
            <p className="text-white/50 text-sm mb-7 leading-relaxed">
              <span className="text-white/80 font-medium">
                {templates.find((t) => t.id === templateToDelete)?.title || 'This template'}
              </span>{' '}
              will be removed from your site right away. This can&rsquo;t be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setTemplateToDelete(null)}
                disabled={isDeleting}
                className={`flex-1 py-3 rounded-xl bg-white/[0.04] border border-white/[0.08] hover:bg-white/[0.08] text-sm font-medium transition-all active:scale-95 disabled:opacity-50 ${focusRing}`}
              >
                Keep it
              </button>
              <button
                onClick={confirmDelete}
                disabled={isDeleting}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-red-500 hover:bg-red-600 shadow-[0_10px_25px_rgba(239,68,68,0.25)] text-white font-medium text-sm transition-all active:scale-95 disabled:opacity-50 ${focusRing}`}
              >
                {isDeleting && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
                {isDeleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast — confirms writes that would otherwise be silent. */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] animate-in fade-in slide-in-from-bottom-3 duration-200"
        >
          <div className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border backdrop-blur-xl shadow-[0_18px_40px_rgba(0,0,0,0.4)] text-sm font-medium ${
            toast.tone === 'error'
              ? 'bg-red-500/[0.14] border-red-400/30 text-red-200'
              : 'bg-emerald-500/[0.14] border-emerald-400/30 text-emerald-200'
          }`}>
            {toast.tone === 'error' ? (
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            ) : (
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
            )}
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}
