import { useState, useEffect } from 'react';
import { signOut } from 'firebase/auth';
import { collection, getDocs, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../../firebase';

export default function AdminDashboard() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  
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

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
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
  };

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

  const closePanel = () => {
    setIsPanelOpen(false);
    setTimeout(() => {
      setEditingId(null);
      setFormData(defaultForm);
      setErrorMsg('');
    }, 300); // Wait for slide animation
  };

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
    try {
      if (editingId) {
        const templateRef = doc(db, 'templates', editingId);
        await updateDoc(templateRef, formData);
      } else {
        await addDoc(collection(db, 'templates'), formData);
      }
      closePanel();
      fetchTemplates();
    } catch (error) {
      console.error("Error saving template: ", error);
      setErrorMsg(error.message || "An error occurred while saving to Firestore. Have you set it up?");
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
    } catch (error) {
      console.error("Error deleting template: ", error);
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

  const getNumericPrice = (priceStr) => {
    if (!priceStr) return 0;
    const match = String(priceStr).match(/\d+(\.\d+)?/);
    return match ? parseFloat(match[0]) : 0;
  };

  const numericPrice = getNumericPrice(formData.price);
  const discountAmount = formData.discount ? numericPrice * (parseFloat(formData.discount) / 100) : 0;
  const finalPrice = Math.max(0, numericPrice - discountAmount).toFixed(2);

  return (
    <div className="min-h-screen bg-transparent text-white font-sans selection:bg-[#EC4899]/30">
      {/* Top Navigation */}
      <nav className="sticky top-0 z-30 bg-[#0B0B0F]/80 backdrop-blur-xl border-b border-white/5 px-6 md:px-12 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-8">
            <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
              LinkLore Admin
            </h1>
            <div className="hidden md:flex items-center gap-1 bg-white/5 p-1 rounded-lg">
              <span className="px-4 py-1.5 rounded-md bg-white/10 text-sm font-medium">Templates</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button 
              onClick={openNewPanel}
              className="hidden md:flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-black font-medium text-sm transition-all hover:bg-gray-200 active:scale-95"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
              New Template
            </button>
            <button 
              onClick={handleLogout}
              className="p-2 md:px-4 md:py-2 rounded-xl text-white/50 hover:text-white hover:bg-white/5 transition-all active:scale-95 text-sm font-medium"
            >
              <span className="hidden md:inline">Logout</span>
              <svg className="w-5 h-5 md:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            </button>
          </div>
        </div>
      </nav>

      {/* Main Gallery Area */}
      <main className="max-w-7xl mx-auto px-6 md:px-12 py-12">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-xl font-medium">Your Gallery <span className="text-white/40 ml-2">({templates.length})</span></h2>
          <button 
            onClick={openNewPanel}
            className="md:hidden flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-black font-medium text-sm transition-all active:scale-95"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            New
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-pink-500 border-t-transparent" />
          </div>
        ) : templates.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 text-center border border-dashed border-white/10 rounded-3xl bg-white/[0.02]">
            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center text-white/30 mb-4">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            </div>
            <h3 className="text-lg font-medium mb-1">No templates yet</h3>
            <p className="text-white/40 text-sm mb-6 max-w-sm">Create your first template to start building your gallery. It will appear here and on your live site.</p>
            <button onClick={openNewPanel} className="px-6 py-2.5 rounded-xl bg-white text-black font-medium text-sm transition-all hover:bg-gray-200 active:scale-95">
              Create Template
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {templates.map((template) => (
              <div 
                key={template.id} 
                onClick={() => handleEdit(template)}
                className="group relative bg-[#12121A] rounded-2xl border border-white/5 hover:border-white/15 transition-all duration-300 overflow-visible flex flex-col h-full cursor-pointer"
              >
                {/* Image Section */}
                <div className="relative aspect-[4/3] rounded-t-2xl overflow-hidden bg-black/50 shrink-0">
                  {template.thumbnail ? (
                    <img src={template.thumbnail} alt={template.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                  ) : (
                    <div className={`w-full h-full bg-gradient-to-br ${template.gradient}`} />
                  )}
                  {template.accent && (
                    <div className="absolute top-3 left-3 px-2 py-1 bg-black/40 backdrop-blur-md rounded border border-white/10 text-[10px] uppercase tracking-wider text-white/90">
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
            ))}
          </div>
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
        className={`fixed inset-y-0 right-0 w-full max-w-md bg-[#12121A] border-l border-white/10 shadow-2xl z-50 transform transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] flex flex-col ${isPanelOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex items-center justify-between p-6 border-b border-white/5 shrink-0">
          <h2 className="text-lg font-semibold">{editingId ? 'Edit Template' : 'New Template'}</h2>
          <button onClick={closePanel} className="p-2 text-white/50 hover:text-white rounded-lg hover:bg-white/5 transition-colors active:scale-95">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
          {errorMsg && (
            <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              {errorMsg}
            </div>
          )}

          <form id="templateForm" onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs uppercase tracking-widest text-white/40 mb-1.5 font-medium">Title</label>
              <input required name="title" value={formData.title} onChange={handleInputChange} className="w-full bg-[#1A1A24] border border-white/5 hover:border-white/10 rounded-xl px-4 py-3 text-sm focus:border-pink-500/50 focus:bg-black/20 focus:outline-none transition-all" placeholder="E.g. Vintage Proposal" />
            </div>
            
            <div>
              <label className="block text-xs uppercase tracking-widest text-white/40 mb-1.5 font-medium">Description</label>
              <textarea required name="description" value={formData.description} onChange={handleInputChange} rows="3" className="w-full bg-[#1A1A24] border border-white/5 hover:border-white/10 rounded-xl px-4 py-3 text-sm focus:border-pink-500/50 focus:bg-black/20 focus:outline-none transition-all resize-none" placeholder="Describe the template..." />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-widest text-white/40 mb-1.5 font-medium">Price</label>
                <input required name="price" value={formData.price} onChange={handleInputChange} className="w-full bg-[#1A1A24] border border-white/5 hover:border-white/10 rounded-xl px-4 py-3 text-sm focus:border-pink-500/50 focus:bg-black/20 focus:outline-none transition-all" placeholder="$19.99" />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-widest text-white/40 mb-1.5 font-medium">Discount %</label>
                <input name="discount" value={formData.discount} onChange={handleInputChange} className="w-full bg-[#1A1A24] border border-white/5 hover:border-white/10 rounded-xl px-4 py-3 text-sm focus:border-pink-500/50 focus:bg-black/20 focus:outline-none transition-all" placeholder="20" />
                {formData.price && formData.discount && (
                  <p className="text-[10px] text-pink-400 mt-2 font-medium">Final Price: ${finalPrice}</p>
                )}
              </div>
            </div>

            <div className="relative">
              <label className="block text-xs uppercase tracking-widest text-white/40 mb-1.5 font-medium">Category</label>
              <button
                type="button"
                onClick={() => setIsCategoryDropdownOpen(!isCategoryDropdownOpen)}
                className="w-full bg-[#1A1A24] border border-white/5 hover:border-white/10 rounded-xl px-4 py-3 text-sm flex items-center justify-between focus:border-pink-500/50 transition-all text-left"
              >
                <span>{formData.category}</span>
                <svg className={`w-4 h-4 transition-transform duration-200 text-white/50 ${isCategoryDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
              </button>
              
              {isCategoryDropdownOpen && (
                <div className="absolute z-10 w-full mt-2 bg-[#232331] border border-white/10 rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                  {['Memories', 'Proposal', 'Valentine', 'Birthday'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => { setFormData({...formData, category: cat}); setIsCategoryDropdownOpen(false); }}
                      className={`w-full text-left px-4 py-3 text-sm transition-colors hover:bg-pink-500/20 hover:text-pink-300 ${formData.category === cat ? 'bg-white/5 text-pink-400 font-medium' : 'text-white/70'}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs uppercase tracking-widest text-white/40 mb-1.5 font-medium">Thumbnail URL</label>
              <input required name="thumbnail" value={formData.thumbnail} onChange={handleInputChange} className="w-full bg-[#1A1A24] border border-white/5 hover:border-white/10 rounded-xl px-4 py-3 text-sm focus:border-pink-500/50 focus:bg-black/20 focus:outline-none transition-all" placeholder="https://..." />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-widest text-white/40 mb-1.5 font-medium">Video Link (Optional)</label>
              <input name="videoLink" value={formData.videoLink} onChange={handleInputChange} className="w-full bg-[#1A1A24] border border-white/5 hover:border-white/10 rounded-xl px-4 py-3 text-sm focus:border-pink-500/50 focus:bg-black/20 focus:outline-none transition-all" placeholder="https://youtube.com/..." />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-widest text-white/40 mb-1.5 font-medium">Live Demo URL (Optional)</label>
              <input name="liveDemoUrl" value={formData.liveDemoUrl} onChange={handleInputChange} className="w-full bg-[#1A1A24] border border-white/5 hover:border-white/10 rounded-xl px-4 py-3 text-sm focus:border-pink-500/50 focus:bg-black/20 focus:outline-none transition-all" placeholder="https://your-demo.vercel.app" />
              <p className="text-[10px] text-white/30 mt-1.5">If set, a &ldquo;View Live Demo&rdquo; button will appear on the template page.</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-widest text-white/40 mb-1.5 font-medium">Badge Text</label>
                <input name="accent" value={formData.accent} onChange={handleInputChange} className="w-full bg-[#1A1A24] border border-white/5 hover:border-white/10 rounded-xl px-4 py-3 text-sm focus:border-pink-500/50 focus:bg-black/20 focus:outline-none transition-all" placeholder="New" />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-widest text-white/40 mb-1.5 font-medium">Gradient Fallback</label>
                <input name="gradient" value={formData.gradient} onChange={handleInputChange} className="w-full bg-[#1A1A24] border border-white/5 hover:border-white/10 rounded-xl px-4 py-3 text-sm focus:border-pink-500/50 focus:bg-black/20 focus:outline-none transition-all" />
              </div>
            </div>
          </form>
        </div>

        <div className="p-6 border-t border-white/5 shrink-0 bg-[#0B0B0F]/50 backdrop-blur-md">
          <button 
            type="submit" 
            form="templateForm"
            className="w-full rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 px-4 py-3.5 text-sm font-medium text-white shadow-[0_0_20px_rgba(236,72,153,0.2)] transition-all active:scale-95 hover:shadow-[0_0_30px_rgba(236,72,153,0.4)]"
          >
            {editingId ? 'Save Changes' : 'Publish Template'}
          </button>
        </div>
      </div>

      {/* Custom Delete Confirmation Modal */}
      {templateToDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" onClick={() => !isDeleting && setTemplateToDelete(null)} />
          <div className="relative w-full max-w-sm bg-[#1A1A24] border border-white/10 rounded-3xl p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200 text-center">
            <div className="w-14 h-14 rounded-2xl bg-red-500/10 text-red-400 flex items-center justify-center mx-auto mb-5">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            </div>
            <h3 className="text-xl font-bold mb-2">Delete Template</h3>
            <p className="text-white/50 text-sm mb-8 leading-relaxed">Are you sure you want to permanently delete this template? This action cannot be undone.</p>
            <div className="flex gap-3">
              <button 
                onClick={() => setTemplateToDelete(null)}
                disabled={isDeleting}
                className="flex-1 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-sm font-medium transition-all active:scale-95"
              >
                Cancel
              </button>
              <button 
                onClick={confirmDelete}
                disabled={isDeleting}
                className="flex-1 py-3 rounded-xl bg-red-500 hover:bg-red-600 shadow-[0_0_15px_rgba(239,68,68,0.3)] text-white font-medium text-sm transition-all active:scale-95 disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Yes, delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
