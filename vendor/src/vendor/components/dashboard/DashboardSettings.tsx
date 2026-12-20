/* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  User, ChevronRight, MapPin,
  Sparkles, Building2, Users, Wind, Car, Wifi, Utensils, Music, 
  Image as ImageIcon, CheckCircle2, IndianRupee,
  Plus, Zap, Trees, ChefHat,
  Palette, Heart, ShieldCheck, Building, Trash2, Target, TrendingUp, Camera, Video, PlayCircle, Clock, X,
  Coffee, GlassWater, Landmark, Waves, Tent, Hotel, Beer, ChevronDown, Check, Navigation, Loader2
} from 'lucide-react';
import Image from 'next/image';

interface DashboardSettingsProps {
  settingsSection: string;
  setSettingsSection: (section: string) => void;
  venueProfile: any;
  handleProfileUpdate: (field: string, value: any) => void;
  handleAmenityToggle: (amenityId: string) => void;
  handleEventTypeToggle: (eventTypeId: string) => void;
  isUpdatingProfile: boolean;
  saveProfileSettings: () => void;
  showToast: (message: string, type: 'success' | 'error') => void;
}

const DashboardSettings = ({
  settingsSection,
  setSettingsSection,
  venueProfile,
  handleProfileUpdate,
  handleAmenityToggle,
  handleEventTypeToggle,
  isUpdatingProfile,
  saveProfileSettings,
  showToast
}: DashboardSettingsProps) => {

  const eventTypesList = [
    "Birthday Party", "Wedding Events", "Pre-Wedding Events", "Anniversary Party",
    "Corporate Events", "Kitty Party", "Family Functions", "Festival Parties",
    "Social Gatherings", "Kids Parties", "Bachelor / Bachelorette Party",
    "Housewarming Party", "Baby Shower", "Engagement Ceremony", "Entertainment / Theme Parties"
  ];

  const amenities = React.useMemo(() => {
    try {
       if (!venueProfile?.amenities) return [];
       return typeof venueProfile.amenities === 'string' ? JSON.parse(venueProfile.amenities) : (Array.isArray(venueProfile?.amenities) ? venueProfile.amenities : []); 
    } catch (e) { return []; } 
  }, [venueProfile?.amenities]); 

  const eventTypes = React.useMemo(() => {
    try {
       if (!venueProfile?.eventTypes) return [];
       return typeof venueProfile.eventTypes === 'string' ? JSON.parse(venueProfile.eventTypes) : (Array.isArray(venueProfile?.eventTypes) ? venueProfile.eventTypes : []); 
    } catch (e) { return []; } 
  }, [venueProfile?.eventTypes]); 

  const photoIds = React.useMemo(() => { 
     try { 
        if (!venueProfile?.photos) return []; 
        const parsed = typeof venueProfile.photos === 'string' ? JSON.parse(venueProfile.photos) : (Array.isArray(venueProfile?.photos) ? venueProfile.photos : []); 
        return parsed.map((p: any) => {
           if (typeof p === 'string') {
               try {
                   const obj = JSON.parse(p);
                   if (obj && typeof obj === 'object') return obj;
               } catch (e) {}
               return { id: p, category: 'All Photos' };
           }
           return p;
        });
     } catch (e) { return []; } 
  }, [venueProfile?.photos]);

  const [isUploadingPhoto, setIsUploadingPhoto] = React.useState(false);
  const [uploadProgress, setUploadProgress] = React.useState({ current: 0, total: 0 });
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0 || !venueProfile?.$id) return;

    setIsUploadingPhoto(true);
    setUploadProgress({ current: 0, total: files.length });

    try {
      const { storage, databases, DATABASE_ID, VENUES_COLLECTION_ID, STORAGE_BUCKET_ID, ID } = await import('@/lib/appwrite');
      const category = activeGalleryCategory === 'All Photos' ? 'Interior' : activeGalleryCategory;

      const newPhotos: { id: string; category: string }[] = [];
      for (let i = 0; i < files.length; i++) {
        setUploadProgress({ current: i + 1, total: files.length });
        try {
          const uploaded = await storage.createFile(STORAGE_BUCKET_ID, ID.unique(), files[i]);
          newPhotos.push({ id: uploaded.$id, category });
        } catch (err) {
          console.error(`Failed to upload file ${i + 1}:`, err);
          showToast(`Failed to upload ${files[i].name}. Skipping.`, 'error');
        }
      }

      if (newPhotos.length === 0) {
        showToast('No photos were uploaded successfully.', 'error');
        return;
      }

      const updatedPhotos = [...photoIds, ...newPhotos];
      await databases.updateDocument(
        DATABASE_ID,
        VENUES_COLLECTION_ID,
        venueProfile.$id,
        { photos: JSON.stringify(updatedPhotos) }
      );

      handleProfileUpdate('photos', JSON.stringify(updatedPhotos));
      showToast(
        newPhotos.length === files.length
          ? `${newPhotos.length} photo${newPhotos.length > 1 ? 's' : ''} uploaded to ${category}!`
          : `${newPhotos.length} of ${files.length} photos uploaded.`,
        'success'
      );
    } catch (err) {
      console.error('Bulk photo upload failed:', err);
      showToast('Upload failed. Please try again.', 'error');
    } finally {
      setIsUploadingPhoto(false);
      setUploadProgress({ current: 0, total: 0 });
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const [isUploadingAvatar, setIsUploadingAvatar] = React.useState(false);
  const [uploadingHallId, setUploadingHallId] = React.useState<string | null>(null);
  const avatarInputRef = React.useRef<HTMLInputElement>(null);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !venueProfile?.$id) return;

    setIsUploadingAvatar(true);
    try {
      const { storage, databases, DATABASE_ID, VENUES_COLLECTION_ID, STORAGE_BUCKET_ID, ID } = await import('@/lib/appwrite');
      
      const uploadedFile = await storage.createFile(
        STORAGE_BUCKET_ID,
        ID.unique(),
        file
      );

      const otherPhotos = photoIds.filter((p: any) => p.category !== 'Profile');
      const newProfilePhoto = { id: uploadedFile.$id, category: 'Profile' };
      const updatedPhotos = [newProfilePhoto, ...otherPhotos];

      await databases.updateDocument(
        DATABASE_ID,
        VENUES_COLLECTION_ID,
        venueProfile.$id,
        {
          photos: JSON.stringify(updatedPhotos)
        }
      );

      handleProfileUpdate('photos', JSON.stringify(updatedPhotos));
      showToast('Profile picture updated successfully!', 'success');
    } catch (err) {
      console.error('Avatar upload failed:', err);
      showToast('Failed to update profile picture.', 'error');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const removePhoto = async (idToRemove: string) => {
    if (!venueProfile?.$id) return;
    setDeleteConfirm({ show: true, photoId: idToRemove });
  };

  const confirmDeletePhoto = async () => {
    const idToRemove = deleteConfirm.photoId;
    setDeleteConfirm({ show: false, photoId: '' });
    if (!idToRemove || !venueProfile?.$id) return;

    try {
      const { databases, DATABASE_ID, VENUES_COLLECTION_ID } = await import('@/lib/appwrite');
      const updatedPhotos = photoIds.filter((p: any) => p.id !== idToRemove);
      
      await databases.updateDocument(
        DATABASE_ID,
        VENUES_COLLECTION_ID,
        venueProfile.$id,
        {
          photos: JSON.stringify(updatedPhotos)
        }
      );
      handleProfileUpdate('photos', JSON.stringify(updatedPhotos));
      showToast('Photo removed successfully.', 'success');
    } catch (err) {
      console.error('Failed to remove photo:', err);
      showToast('Failed to remove photo. Try again.', 'error');
    }
  };

  const galleryCategories = ["All Photos", "Interior", "Decoration", "Food & Dining", "Exterior", "Event Setups"];
  const [activeGalleryCategory, setActiveGalleryCategory] = React.useState("All Photos");
  const [deleteConfirm, setDeleteConfirm] = React.useState({ show: false, photoId: '' });
  const [isDetectingLocation, setIsDetectingLocation] = React.useState(false);
  const [isLookingUpPin, setIsLookingUpPin] = React.useState(false);
  const [citySuggestions, setCitySuggestions] = React.useState<Array<{ name: string; state: string }>>([]);
  const [showCitySuggestions, setShowCitySuggestions] = React.useState(false);
  const cityBoxRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (cityBoxRef.current && !cityBoxRef.current.contains(e.target as Node)) {
        setShowCitySuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  React.useEffect(() => {
    const q = String(venueProfile?.city || '').trim();
    if (!showCitySuggestions || q.length < 2) {
      setCitySuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=en&format=json&countryCode=IN`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const json = await res.json();
        const results = Array.isArray(json?.results) ? json.results : [];
        const unique = new Map<string, { name: string; state: string }>();
        for (const r of results) {
          const name = String(r.name || '').trim();
          const state = String(r.admin1 || '').trim();
          if (!name) continue;
          const key = `${name.toLowerCase()}|${state.toLowerCase()}`;
          if (!unique.has(key)) unique.set(key, { name, state });
        }
        setCitySuggestions(Array.from(unique.values()));
      } catch {
        // Ignore aborted or offline suggestion lookups
      }
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [venueProfile?.city, showCitySuggestions]);

  const handleDetectCurrentLocation = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      showToast('Browser geolocation is not supported on this device.', 'error');
      return;
    }
    setIsDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&addressdetails=1`
          );
          if (!res.ok) throw new Error('Reverse geocoding failed');
          const data = await res.json();
          const addr = data?.address || {};
          const detectedCity = addr.city || addr.town || addr.village || addr.state_district || addr.county || '';
          const detectedState = addr.state || '';
          const detectedPin = String(addr.postcode || '').replace(/\D/g, '').slice(0, 6);
          const streetParts = [addr.house_number, addr.road, addr.suburb || addr.neighbourhood, addr.locality].filter(Boolean);
          const detectedAddress = streetParts.join(', ') || data?.display_name || '';

          if (detectedAddress) handleProfileUpdate('address', detectedAddress);
          if (detectedCity) handleProfileUpdate('city', detectedCity);
          if (detectedState) handleProfileUpdate('state', detectedState);
          if (detectedPin) handleProfileUpdate('pincode', detectedPin);
          if (!venueProfile?.landmark && (addr.suburb || addr.neighbourhood || addr.road)) {
            handleProfileUpdate('landmark', addr.suburb || addr.neighbourhood || addr.road);
          }
          showToast('Location detected! Click Save Profile Changes to apply.', 'success');
        } catch (err) {
          console.error('Reverse geocoding error:', err);
          showToast('Could not fetch address from GPS coordinates. Please enter manually.', 'error');
        } finally {
          setIsDetectingLocation(false);
        }
      },
      (err) => {
        setIsDetectingLocation(false);
        if (err.code === err.PERMISSION_DENIED) {
          showToast('Location permission denied. Please allow browser location access or enter manually.', 'error');
        } else {
          showToast('Unable to detect current location. Please enter manually.', 'error');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  };

  const handlePincodeLookup = async (rawPin: string) => {
    const cleanPin = rawPin.replace(/\D/g, '').slice(0, 6);
    handleProfileUpdate('pincode', cleanPin);
    if (cleanPin.length !== 6) return;
    setIsLookingUpPin(true);
    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${cleanPin}`);
      if (!res.ok) return;
      const json = await res.json();
      const postOffice = json?.[0]?.PostOffice?.[0];
      if (postOffice) {
        const pinCity = postOffice.Block && postOffice.Block !== 'NA' ? postOffice.Block : postOffice.District;
        if (pinCity) handleProfileUpdate('city', pinCity);
        if (postOffice.State) handleProfileUpdate('state', postOffice.State);
      }
    } catch {
      // Non-blocking pincode assist
    } finally {
      setIsLookingUpPin(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="w-full max-w-6xl mx-auto space-y-6">

      {/* Delete Confirmation Popup */}
      <AnimatePresence>
        {deleteConfirm.show && (
          <div
            className="fixed inset-0 z-999 flex items-center justify-center p-4"
            style={{ backgroundColor: 'rgba(15,23,42,0.4)', backdropFilter: 'blur(4px)' }}
            onClick={() => setDeleteConfirm({ show: false, photoId: '' })}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-xl p-8 shadow-2xl border border-slate-100 max-w-sm w-full text-center"
            >
              <div className="w-16 h-16 mx-auto mb-5 rounded-full bg-red-50 flex items-center justify-center border border-red-100 shadow-sm">
                <Trash2 size={24} className="text-red-500" />
              </div>
              <h3 className="text-lg font-bold font-heading text-slate-900 mb-2">
                Remove Photo?
              </h3>
              <p className="text-sm text-slate-500 font-medium mb-8">
                This photo will be permanently removed from your gallery. This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteConfirm({ show: false, photoId: '' })}
                  className="flex-1 py-3 bg-slate-50 hover:bg-slate-100 rounded-xl text-sm font-bold text-slate-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDeletePhoto}
                  className="flex-1 py-3 bg-red-500 hover:bg-red-600 rounded-xl text-white text-sm font-bold shadow-sm transition-colors"
                >
                  Delete Photo
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Header + Horizontal Section Tabs (Full-Width Clean SaaS Layout) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight m-0">Venue Settings</h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 m-0">
              Configure your venue profile, categories, spaces, pricing, and media
            </p>
          </div>

          {venueProfile?.status && (
            <div
              className={`shrink-0 inline-flex items-center gap-2.5 px-4 py-2 rounded-xl border self-start sm:self-auto ${
                venueProfile.status === 'approved' || venueProfile.status === 'active' || venueProfile.status === 'ACTIVE'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : venueProfile.status === 'rejected'
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : 'bg-amber-50 border-amber-200 text-amber-700'
              }`}
            >
              {venueProfile.status === 'approved' || venueProfile.status === 'active' || venueProfile.status === 'ACTIVE' ? (
                <ShieldCheck size={17} className="shrink-0" />
              ) : venueProfile.status === 'rejected' ? (
                <X size={17} className="shrink-0" />
              ) : (
                <Clock size={17} className="shrink-0" />
              )}
              <span className="text-xs font-medium capitalize">
                {venueProfile.status} Profile
              </span>
            </div>
          )}
        </div>

        <nav className="px-4 sm:px-6 py-3 bg-slate-50/70 flex items-center gap-2 overflow-x-auto scrollbar-hide">
          {[
            { id: 'profile', label: 'Venue Identity', icon: <Building2 size={15} /> },
            { id: 'photos', label: 'Media Gallery', icon: <ImageIcon size={15} /> },
            { id: 'halls_section', label: 'Venue Spaces', icon: <Building size={15} /> },
            { id: 'pricing_section', label: 'Event Pricing', icon: <IndianRupee size={15} /> },
            { id: 'videos_section', label: 'Venue Videos', icon: <Video size={15} /> },
          ].map((section) => {
            const isActive = settingsSection === section.id;
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => setSettingsSection(section.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'grad-brand text-white shadow-sm'
                    : 'bg-white border border-slate-200/80 text-slate-600 hover:text-[#9d50bb] hover:border-purple-200'
                }`}
              >
                {section.icon}
                <span>{section.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Full-Width Content Area */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-7 relative">
         <AnimatePresence mode="wait">
            {settingsSection === 'profile' && (
               <motion.div
                 key="profile"
                 initial={{ opacity: 0, y: 8 }}
                 animate={{ opacity: 1, y: 0 }}
                 exit={{ opacity: 0, y: -8 }}
                 transition={{ duration: 0.2 }}
                 className="space-y-8"
               >
                  {/* 1. Brand Logo & Core Identity */}
                  <section className="p-5 sm:p-6 rounded-2xl bg-slate-50/60 border border-slate-200/70 space-y-6">
                     <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-5 border-b border-slate-200/70">
                        <div className="relative group shrink-0 self-start sm:self-center">
                           <div className="w-20 h-20 rounded-2xl bg-white border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden">
                              {photoIds.find((p: any) => p.category === 'Profile') ? (
                                 <Image
                                   src={`https://sgp.cloud.appwrite.io/v1/storage/buckets/venues_photos/files/${photoIds.find((p: any) => p.category === 'Profile').id}/view?project=69ae84bc001ca4edf8c2`}
                                   alt="Profile"
                                   width={80}
                                   height={80}
                                   className="object-cover w-full h-full"
                                 />
                              ) : (
                                 <Camera className="text-slate-300" size={28} />
                              )}
                           </div>
                           <button
                             type="button"
                             onClick={() => avatarInputRef.current?.click()}
                             className="absolute -bottom-1.5 -right-1.5 w-7 h-7 bg-slate-900 text-white shadow-md rounded-lg flex items-center justify-center hover:bg-[#9d50bb] transition-colors cursor-pointer"
                             title="Upload logo"
                           >
                              <ImageIcon size={13} />
                           </button>
                           <input type="file" hidden ref={avatarInputRef} accept="image/*" onChange={handleAvatarUpload} />
                        </div>
                        <div className="flex-1">
                           <h3 className="text-base font-semibold text-slate-900 m-0">Brand Logo &amp; Basic Identity</h3>
                           <p className="text-xs text-slate-500 mt-1 mb-0">
                             Update your primary logo, venue name, owner name, and key landmark shown on listings.
                           </p>
                        </div>
                     </div>

                     <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                           <label className="text-xs font-medium text-slate-700">Display Name</label>
                           <div className="relative">
                              <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                              <input
                                type="text"
                                value={venueProfile?.venueName || ''}
                                onChange={(e) => handleProfileUpdate('venueName', e.target.value)}
                                className="w-full bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-[#9d50bb] focus:ring-2 focus:ring-purple-500/10 transition-all"
                              />
                           </div>
                        </div>

                        <div className="space-y-1.5">
                           <label className="text-xs font-medium text-slate-700">Owner Name</label>
                           <div className="relative">
                              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                              <input
                                type="text"
                                placeholder="e.g. Rahul Sharma"
                                value={venueProfile?.ownerName || ''}
                                onChange={(e) => handleProfileUpdate('ownerName', e.target.value)}
                                className="w-full bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-[#9d50bb] focus:ring-2 focus:ring-purple-500/10 transition-all"
                              />
                           </div>
                        </div>

                        <div className="space-y-1.5">
                           <label className="text-xs font-medium text-slate-700">Landmark</label>
                           <div className="relative">
                              <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                              <input
                                type="text"
                                placeholder="e.g. Near City Center"
                                value={venueProfile?.landmark || ''}
                                onChange={(e) => handleProfileUpdate('landmark', e.target.value)}
                                className="w-full bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-[#9d50bb] focus:ring-2 focus:ring-purple-500/10 transition-all"
                              />
                           </div>
                        </div>
                     </div>
                  </section>

                  {/* 2. Venue Categories (Clean Full-Text Chips — Zero Truncation) */}
                  <section className="space-y-3">
                     <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div>
                           <h3 className="text-base font-semibold text-slate-900 m-0">Venue Categories</h3>
                           <p className="text-xs text-slate-500 mt-0.5 m-0">Select all property types that describe your venue.</p>
                        </div>
                        <span className="text-xs font-medium text-[#9d50bb] bg-purple-50 px-3 py-1 rounded-full border border-purple-100">
                          {venueProfile?.venueType || 'Banquet Hall'}
                        </span>
                     </div>

                     <div className="flex flex-wrap gap-2.5 pt-1">
                       {[
                         { label: 'Banquet Hall', icon: Building2 },
                         { label: 'Hotel', icon: Hotel },
                         { label: 'Resort', icon: Waves },
                         { label: 'Party Lawn', icon: Trees },
                         { label: 'Farmhouse', icon: Landmark },
                         { label: 'Restaurant', icon: Utensils },
                         { label: 'Lounge / Bar', icon: Beer },
                         { label: 'Club', icon: Music },
                         { label: 'Café', icon: Coffee },
                         { label: 'Villa', icon: Building },
                         { label: 'Convention Centre', icon: Building2 },
                         { label: 'Community Hall', icon: Users },
                         { label: 'Rooftop Venue', icon: Wind },
                         { label: 'Wedding Garden', icon: Heart },
                         { label: 'Tent / Mandap', icon: Tent },
                       ].map((item) => {
                         const selectedCats = String(venueProfile?.venueType || 'Banquet Hall')
                           .split(',')
                           .map((s) => s.trim())
                           .filter(Boolean);
                         const isSelected = selectedCats.some(
                           (c) => c.toLowerCase() === item.label.toLowerCase()
                         );
                         const Icon = item.icon;

                         return (
                           <button
                             type="button"
                             key={item.label}
                             onClick={() => {
                               const next = isSelected
                                 ? selectedCats.filter((c) => c.toLowerCase() !== item.label.toLowerCase())
                                 : [...selectedCats, item.label];
                               handleProfileUpdate('venueType', next.join(', ') || item.label);
                             }}
                             className={`px-3.5 py-2 rounded-xl border inline-flex items-center gap-2 transition-all text-xs font-medium whitespace-nowrap cursor-pointer ${
                               isSelected
                                 ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                                 : 'bg-slate-50 border-slate-200/80 text-slate-700 hover:bg-white hover:border-purple-200'
                             }`}
                           >
                             <Icon size={14} className={isSelected ? 'text-pd-pink' : 'text-slate-400'} />
                             <span>{item.label}</span>
                           </button>
                         );
                       })}
                     </div>
                  </section>

                  {/* 3. Capacity & Location Address (Balanced 2-Column Row) */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                     <section className="p-5 sm:p-6 rounded-2xl border border-slate-200/80 bg-white space-y-4">
                        <div className="flex items-center justify-between">
                           <h3 className="text-base font-semibold text-slate-900 m-0">Guest Capacity</h3>
                           <span className="text-xs font-medium text-slate-500">
                             {venueProfile?.minCapacity || 50} – {venueProfile?.maxCapacity || venueProfile?.capacity || 500} Guests
                           </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3.5">
                           <div className="space-y-1.5">
                              <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                                <Users size={13} className="text-slate-400" /> Min Guests
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={venueProfile?.minCapacity ?? 50}
                                onChange={(e) => handleProfileUpdate('minCapacity', e.target.value)}
                                placeholder="50"
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 text-sm font-medium text-slate-900 outline-none focus:bg-white focus:border-[#9d50bb]"
                              />
                           </div>

                           <div className="space-y-1.5">
                              <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                                <Users size={13} className="text-slate-400" /> Max Guests
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={venueProfile?.maxCapacity ?? (venueProfile?.capacity || 500)}
                                onChange={(e) => {
                                  handleProfileUpdate('maxCapacity', e.target.value);
                                  handleProfileUpdate('capacity', e.target.value);
                                }}
                                placeholder="500"
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 text-sm font-medium text-slate-900 outline-none focus:bg-white focus:border-[#9d50bb]"
                              />
                           </div>
                        </div>

                        <div className="flex flex-wrap gap-2 pt-1">
                          {[
                            { label: '50–100', min: 50, max: 100 },
                            { label: '100–200', min: 100, max: 200 },
                            { label: '200–500', min: 200, max: 500 },
                            { label: '500–1000', min: 500, max: 1000 },
                            { label: '1000–2500', min: 1000, max: 2500 },
                            { label: '2500+', min: 2500, max: 5000 },
                          ].map((range) => {
                            const isActive =
                              Number(venueProfile?.minCapacity) === range.min &&
                              Number(venueProfile?.maxCapacity || venueProfile?.capacity) === range.max;
                            return (
                              <button
                                type="button"
                                key={range.label}
                                onClick={() => {
                                  handleProfileUpdate('minCapacity', range.min);
                                  handleProfileUpdate('maxCapacity', range.max);
                                  handleProfileUpdate('capacity', range.max);
                                }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border cursor-pointer ${
                                  isActive
                                    ? 'bg-slate-900 text-white border-slate-900'
                                    : 'bg-slate-50 border-slate-200/80 text-slate-600 hover:border-slate-300'
                                }`}
                              >
                                {range.label}
                              </button>
                            );
                          })}
                        </div>
                     </section>

                     <section className="p-5 sm:p-6 rounded-2xl border border-slate-200/80 bg-white space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                           <h3 className="text-base font-semibold text-slate-900 m-0">Address &amp; Billing Location</h3>
                           <button
                             type="button"
                             onClick={handleDetectCurrentLocation}
                             disabled={isDetectingLocation}
                             className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200/80 hover:bg-indigo-100 transition-colors disabled:opacity-60 cursor-pointer"
                           >
                             {isDetectingLocation ? (
                               <><Loader2 size={13} className="animate-spin" /> Detecting...</>
                             ) : (
                               <><Navigation size={13} /> Use Current Location</>
                             )}
                           </button>
                        </div>
                        <div className="space-y-3.5">
                           <div className="space-y-1.5">
                              <label className="text-xs font-medium text-slate-600">Street Address</label>
                              <textarea
                                rows={2}
                                placeholder="Building / street / locality address"
                                value={venueProfile?.address || ''}
                                onChange={(e) => handleProfileUpdate('address', e.target.value)}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm outline-none focus:bg-white focus:border-[#9d50bb] resize-none"
                              />
                           </div>
                           <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                              <div className="space-y-1.5 relative" ref={cityBoxRef}>
                                 <label className="text-xs font-medium text-slate-600">City *</label>
                                 <input
                                   type="text"
                                   placeholder="e.g. Haldwani"
                                   value={venueProfile?.city || ''}
                                   onFocus={() => setShowCitySuggestions(true)}
                                   onChange={(e) => {
                                     handleProfileUpdate('city', e.target.value);
                                     setShowCitySuggestions(true);
                                   }}
                                   className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 text-sm outline-none focus:bg-white focus:border-[#9d50bb]"
                                 />
                                 {showCitySuggestions && citySuggestions.length > 0 && (
                                   <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-30 max-h-44 overflow-y-auto py-1">
                                     {citySuggestions.map((item) => (
                                       <button
                                         type="button"
                                         key={`${item.name}-${item.state}`}
                                         onClick={() => {
                                           handleProfileUpdate('city', item.name);
                                           if (item.state) handleProfileUpdate('state', item.state);
                                           setShowCitySuggestions(false);
                                         }}
                                         className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50 flex items-center justify-between gap-2 cursor-pointer"
                                       >
                                         <span className="font-medium text-slate-900">{item.name}</span>
                                         {item.state && <span className="text-slate-400 truncate">{item.state}</span>}
                                       </button>
                                     ))}
                                   </div>
                                 )}
                              </div>
                              <div className="space-y-1.5">
                                 <label className="text-xs font-medium text-slate-600">State *</label>
                                 <input
                                   type="text"
                                   placeholder="e.g. Uttarakhand"
                                   value={venueProfile?.state || ''}
                                   onChange={(e) => handleProfileUpdate('state', e.target.value)}
                                   className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 text-sm outline-none focus:bg-white focus:border-[#9d50bb]"
                                 />
                              </div>
                              <div className="space-y-1.5">
                                 <label className="text-xs font-medium text-slate-600 flex items-center justify-between">
                                   <span>Pincode *</span>
                                   {isLookingUpPin && <Loader2 size={11} className="animate-spin text-indigo-500" />}
                                 </label>
                                 <input
                                   type="text"
                                   inputMode="numeric"
                                   maxLength={6}
                                   placeholder="e.g. 263139"
                                   value={venueProfile?.pincode || ''}
                                   onChange={(e) => handlePincodeLookup(e.target.value)}
                                   className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 text-sm outline-none focus:bg-white focus:border-[#9d50bb]"
                                 />
                              </div>
                           </div>
                        </div>
                     </section>
                  </div>

                  {/* 4. About the Venue (Full-Width Comfortable Textarea) */}
                  <section className="space-y-2">
                     <div className="flex items-center justify-between">
                        <h3 className="text-base font-semibold text-slate-900 m-0">About the Venue</h3>
                        <span className={`text-xs font-medium ${(venueProfile?.description?.length || 0) >= 1000 ? 'text-pd-red' : 'text-slate-400'}`}>
                          {venueProfile?.description?.length || 0} / 1000
                        </span>
                     </div>
                     <textarea
                       rows={5}
                       value={venueProfile?.description || ''}
                       maxLength={1000}
                       onChange={(e) => handleProfileUpdate('description', e.target.value)}
                       placeholder="Tell customers about your venue's ambiance, hospitality, and highlights..."
                       className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm leading-relaxed focus:bg-white focus:border-[#9d50bb] focus:ring-2 focus:ring-purple-500/10 transition-all outline-none resize-y"
                     />
                  </section>

                  {/* 5. Supported Events & Amenities (Clean Side-by-Side Grid) */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                     <section className="p-5 sm:p-6 rounded-2xl border border-slate-200/80 bg-white space-y-4">
                        <h3 className="text-base font-semibold text-slate-900 m-0">Supported Events</h3>
                        <div className="flex flex-wrap gap-2">
                           {eventTypesList.map((type) => {
                              const isActive = eventTypes.includes(type);
                              return (
                                 <button
                                   type="button"
                                   key={type}
                                   onClick={() => handleEventTypeToggle(type)}
                                   className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
                                     isActive
                                       ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                                       : 'bg-slate-50 border-slate-200/80 text-slate-600 hover:border-slate-300'
                                   }`}
                                 >
                                    {type}
                                 </button>
                              );
                           })}
                        </div>
                     </section>

                     <section className="p-5 sm:p-6 rounded-2xl border border-slate-200/80 bg-white space-y-4">
                        <h3 className="text-base font-semibold text-slate-900 m-0">Amenities</h3>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                           {[
                              { id: 'ac', label: 'Air Conditioning', icon: <Wind size={15} /> },
                              { id: 'parking', label: 'Parking Available', icon: <Car size={15} /> },
                              { id: 'power', label: 'Power Backup', icon: <Zap size={15} /> },
                              { id: 'indoor', label: 'Indoor Hall', icon: <Building size={15} /> },
                              { id: 'outdoor', label: 'Outdoor Lawn', icon: <Trees size={15} /> },
                              { id: 'catering_in', label: 'In-house Catering', icon: <Utensils size={15} /> },
                              { id: 'catering_out', label: 'Outside Catering', icon: <ChefHat size={15} /> },
                              { id: 'dj', label: 'DJ Allowed', icon: <Music size={15} /> },
                              { id: 'decoration', label: 'Decoration', icon: <Palette size={15} /> },
                              { id: 'bridal', label: 'Bridal Room', icon: <Heart size={15} /> },
                              { id: 'security', label: 'Security', icon: <ShieldCheck size={15} /> },
                              { id: 'wifi', label: 'Wi-Fi', icon: <Wifi size={15} /> },
                           ].map((amenity) => {
                              const isActive = amenities.includes(amenity.id);
                              return (
                                 <button
                                   type="button"
                                   key={amenity.id}
                                   onClick={() => handleAmenityToggle(amenity.id)}
                                   className={`flex items-center gap-2 p-2.5 rounded-xl border transition-all text-left cursor-pointer ${
                                     isActive
                                       ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                       : 'bg-slate-50 border-slate-200/80 text-slate-600 hover:border-slate-300'
                                   }`}
                                 >
                                    <span className={isActive ? 'text-emerald-600 shrink-0' : 'text-slate-400 shrink-0'}>
                                      {amenity.icon}
                                    </span>
                                    <span className="text-xs font-medium leading-tight">{amenity.label}</span>
                                 </button>
                              );
                           })}
                        </div>
                     </section>
                  </div>

                  {/* Save Bar */}
                  <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                     <div className="flex items-center gap-2.5">
                        <CheckCircle2 size={17} className="text-emerald-500 shrink-0" />
                        <p className="text-xs sm:text-sm text-slate-500 m-0">Changes reflect immediately on your live listing.</p>
                     </div>
                     <button
                       type="button"
                       onClick={saveProfileSettings}
                       disabled={isUpdatingProfile}
                       className="w-full sm:w-auto px-7 py-3 grad-brand text-white rounded-xl text-xs sm:text-sm font-medium shadow-sm hover:opacity-95 transition-opacity disabled:opacity-50 cursor-pointer"
                     >
                        {isUpdatingProfile ? 'Saving...' : 'Save Profile Changes'}
                     </button>
                  </div>
               </motion.div>
            )}

                {settingsSection === 'halls_section' && (
                   <motion.div 
                     key="halls"
                     initial={{ opacity: 0, x: 20 }}
                     animate={{ opacity: 1, x: 0 }}
                     exit={{ opacity: 0, x: -20 }}
                     transition={{ duration: 0.3 }}
                     className="space-y-6"
                   >
                      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                         <div>
                            <h3 className="text-lg font-semibold text-slate-900">Venue Spaces</h3>
                            <p className="text-sm text-slate-500 mt-0.5">List and manage individual halls, lawns, or dining areas.</p>
                         </div>
                         <button 
                           onClick={() => {
                              const current = Array.isArray(venueProfile?.halls) ? venueProfile.halls : [];
                              const updated = [...current, { id: Date.now(), name: 'New Space', capacity: venueProfile.capacity || '500', area: '5000 SQ FT', image: '' }];
                              handleProfileUpdate('halls', updated);
                           }}
                           className="grad-brand text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:opacity-95 transition-all flex items-center justify-center gap-2 shadow-sm shrink-0"
                         >
                            <Plus size={16} /> Add Space
                         </button>
                      </header>
 
                      <div className="space-y-4">
                         {(() => {
                            const halls = Array.isArray(venueProfile?.halls) ? venueProfile.halls : [];
                            
                            if (halls.length === 0) {
                               return (
                                  <div className="py-16 text-center bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
                                     <Building className="mx-auto text-slate-300 mb-3" size={38} />
                                     <h4 className="text-base font-semibold text-slate-900">No spaces defined</h4>
                                     <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">Add your banquet halls, lawns, or specific event areas here.</p>
                                  </div>
                               );
                            }
 
                            return halls.map((hall: any) => (
                               <div key={hall.id} className="p-5 sm:p-6 bg-slate-50/80 border border-slate-200/80 rounded-2xl flex flex-col md:flex-row md:items-end justify-between gap-5 group hover:border-slate-300 transition-all">
                                  <div className="flex-1 flex flex-col gap-4">
                                     <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="space-y-1.5">
                                           <label className="text-xs font-medium text-slate-600">Space Name</label>
                                           <input 
                                              value={hall.name}
                                              onChange={(e) => {
                                                 const updated = halls.map((h: any) => h.id === hall.id ? { ...h, name: e.target.value } : h);
                                                 handleProfileUpdate('halls', updated);
                                              }}
                                              className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10"
                                              placeholder="e.g. Royal Ballroom"
                                           />
                                        </div>
                                        <div className="space-y-1.5">
                                           <label className="text-xs font-medium text-slate-600">Capacity (Guests)</label>
                                           <div className="relative">
                                              <Users size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                              <input 
                                                 value={hall.capacity}
                                                 onChange={(e) => {
                                                    const updated = halls.map((h: any) => h.id === hall.id ? { ...h, capacity: e.target.value } : h);
                                                    handleProfileUpdate('halls', updated);
                                                 }}
                                                 className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10"
                                                 placeholder="500"
                                              />
                                           </div>
                                        </div>
                                        <div className="space-y-1.5">
                                           <label className="text-xs font-medium text-slate-600">Area (Size)</label>
                                           <input 
                                              value={hall.area}
                                              onChange={(e) => {
                                                 const updated = halls.map((h: any) => h.id === hall.id ? { ...h, area: e.target.value } : h);
                                                 handleProfileUpdate('halls', updated);
                                              }}
                                              className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10"
                                              placeholder="12,000 SQ FT"
                                           />
                                        </div>
                                     </div>
                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                           <label className="text-xs font-medium text-slate-600">Short Description (Optional)</label>
                                           <input 
                                              value={hall.description || ''}
                                              onChange={(e) => {
                                                 const updated = halls.map((h: any) => h.id === hall.id ? { ...h, description: e.target.value } : h);
                                                 handleProfileUpdate('halls', updated);
                                              }}
                                              className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10"
                                              placeholder="e.g. Perfect for intimate gatherings"
                                           />
                                        </div>
                                        <div className="space-y-1.5 flex flex-col">
                                           <label className="text-xs font-medium text-slate-600">Space Image</label>
                                           <div className="flex-1 flex items-center gap-3">
                                              {hall.image && (
                                                 <img src={hall.image} alt="" className="w-11 h-11 rounded-xl object-cover border border-slate-200" />
                                              )}
                                              <label className={`flex-1 h-11 border border-slate-200 rounded-xl flex items-center justify-center gap-2 text-xs font-medium cursor-pointer transition-all ${uploadingHallId === hall.id ? 'bg-slate-100 text-slate-400' : 'bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300'}`}>
                                                 {uploadingHallId === hall.id ? (
                                                    <><div className="w-4 h-4 border-2 border-slate-300 border-t-slate-500 rounded-full animate-spin" /> Uploading...</>
                                                 ) : (
                                                    <><Camera size={16} /> {hall.image ? 'Change Photo' : 'Upload Photo'}</>
                                                 )}
                                                 <input 
                                                    type="file"
                                                    accept="image/*"
                                                    className="hidden"
                                                    disabled={uploadingHallId === hall.id}
                                                    onChange={async (e) => {
                                                       const file = e.target.files?.[0];
                                                       if (!file) return;
                                                       setUploadingHallId(hall.id);
                                                       try {
                                                          const { storage, STORAGE_BUCKET_ID, ID, ENDPOINT, PROJECT_ID } = await import('@/lib/appwrite');
                                                          const uploadedFile = await storage.createFile(STORAGE_BUCKET_ID, ID.unique(), file);
                                                          const imageUrl = `${ENDPOINT}/storage/buckets/${STORAGE_BUCKET_ID}/files/${uploadedFile.$id}/view?project=${PROJECT_ID}`;
                                                          const updated = halls.map((h: any) => h.id === hall.id ? { ...h, image: imageUrl } : h);
                                                          handleProfileUpdate('halls', updated);
                                                          showToast('Space image uploaded successfully!', 'success');
                                                       } catch (err) {
                                                          console.error(err);
                                                          showToast('Failed to upload space image.', 'error');
                                                       } finally {
                                                          setUploadingHallId(null);
                                                          e.target.value = '';
                                                       }
                                                    }}
                                                 />
                                              </label>
                                              {hall.image && (
                                                 <button 
                                                   onClick={() => {
                                                      const updated = halls.map((h: any) => h.id === hall.id ? { ...h, image: '' } : h);
                                                      handleProfileUpdate('halls', updated);
                                                   }}
                                                   className="w-11 h-11 rounded-xl bg-white border border-slate-200/60 text-slate-400 flex items-center justify-center hover:bg-red-50 hover:text-red-500 hover:border-red-200 transition-all shrink-0"
                                                   title="Remove Image"
                                                 >
                                                    <Trash2 size={16} />
                                                 </button>
                                              )}
                                           </div>
                                        </div>
                                     </div>
                                  </div>
                                  <button 
                                     onClick={() => {
                                        const updated = halls.filter((h: any) => h.id !== hall.id);
                                        handleProfileUpdate('halls', updated);
                                     }}
                                     className="w-10 h-10 rounded-xl bg-white border border-slate-200/60 text-slate-400 flex items-center justify-center hover:bg-red-50 hover:text-red-500 hover:border-red-200 transition-all shrink-0"
                                  >
                                     <Trash2 size={16} />
                                  </button>
                               </div>
                            ));
                         })()}
                      </div>
 
                      <div className="pt-5 border-t border-slate-100 flex items-center justify-end">
                         <button 
                           onClick={saveProfileSettings}
                           disabled={isUpdatingProfile}
                           className="px-6 py-2.5 grad-brand text-white rounded-xl text-sm font-medium shadow-sm hover:opacity-95 transition-all disabled:opacity-50"
                         >
                            {isUpdatingProfile ? 'Saving...' : 'Save Spaces'}
                         </button>
                      </div>
                   </motion.div>
                )}

                {settingsSection === 'photos' && (
                   <motion.div 
                     key="photos"
                     initial={{ opacity: 0, x: 20 }}
                     animate={{ opacity: 1, x: 0 }}
                     exit={{ opacity: 0, x: -20 }}
                     transition={{ duration: 0.3 }}
                     className="space-y-6"
                   >
                      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                         <div>
                            <h3 className="text-lg font-semibold text-slate-900">Venue Media Gallery</h3>
                            <p className="text-sm text-slate-500 mt-0.5">Upload and manage high-quality photos to attract customers.</p>
                         </div>
                         <div className="flex items-center gap-3 shrink-0">
                           <button 
                             onClick={() => fileInputRef.current?.click()}
                             disabled={isUploadingPhoto}
                             className="grad-brand text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:opacity-95 transition-all flex items-center gap-2 disabled:opacity-60 shadow-sm"
                           >
                             {isUploadingPhoto ? (
                               <>
                                 <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                 {uploadProgress.total > 0 ? `Uploading ${uploadProgress.current}/${uploadProgress.total}` : 'Uploading...'}
                               </>
                             ) : (
                               <><Plus size={16} /> Upload Photos</>
                             )}
                           </button>
                         </div>
                         <input type="file" hidden ref={fileInputRef} accept="image/*" multiple onChange={handlePhotoUpload} />
                      </header>

                      {/* Gallery Category Filter */}
                      <div className="flex bg-slate-100/80 p-1 rounded-xl w-fit overflow-x-auto border border-slate-200/80 max-w-full no-scrollbar">
                         {galleryCategories.map((cat: string) => (
                            <button
                               key={cat}
                               onClick={() => setActiveGalleryCategory(cat)}
                               className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${activeGalleryCategory === cat ? 'bg-white text-slate-900 shadow-sm border border-slate-200/60' : 'text-slate-600 hover:text-slate-900'}`}
                            >
                               {cat}
                            </button>
                         ))}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                         {photoIds
                           .filter((p: any) => p.category !== 'Profile')
                           .filter((p: any) => activeGalleryCategory === "All Photos" || p.category === activeGalleryCategory)
                           .map((p: any) => (
                            <div key={p.id} className="aspect-square relative rounded-2xl overflow-hidden border border-slate-200/80 group shadow-sm">
                               <Image 
                                  src={`https://sgp.cloud.appwrite.io/v1/storage/buckets/venues_photos/files/${p.id}/view?project=69ae84bc001ca4edf8c2`} 
                                  alt="Gallery" 
                                  fill 
                                  className="object-cover group-hover:scale-105 transition-transform duration-500" 
                               />
                               <div className="absolute top-2.5 left-2.5">
                                  <span className="px-2.5 py-1 bg-white/95 backdrop-blur-sm rounded-lg text-[11px] font-medium text-slate-700 border border-slate-200/60 shadow-sm">
                                    {p.category}
                                  </span>
                               </div>
                               <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                  <button 
                                    onClick={() => removePhoto(p.id)}
                                    className="w-10 h-10 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-all shadow-md transform scale-90 group-hover:scale-100"
                                  >
                                     <Trash2 size={18} />
                                  </button>
                               </div>
                            </div>
                         ))}
                         
                         {(photoIds.filter((p: any) => activeGalleryCategory === "All Photos" || p.category === activeGalleryCategory).length === 0) && !isUploadingPhoto && (
                            <div className="col-span-full py-16 text-center bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
                               <ImageIcon className="mx-auto text-slate-300 mb-3" size={38} />
                               <h4 className="text-base font-semibold text-slate-900">No photos in {activeGalleryCategory}</h4>
                               <p className="text-sm text-slate-500 mt-1 mb-5">Upload photos here to showcase your venue&apos;s aesthetic.</p>
                               <button 
                                 onClick={() => fileInputRef.current?.click()}
                                 className="px-5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 transition-all shadow-sm"
                               >
                                  Select Photos
                               </button>
                            </div>
                         )}

                         {isUploadingPhoto && (
                            <div className="aspect-square relative rounded-2xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center animate-pulse gap-2">
                               <div className="w-6 h-6 border-2 border-slate-300 border-t-slate-500 rounded-full animate-spin" />
                               <span className="text-xs font-medium text-slate-500">Uploading...</span>
                            </div>
                         )}
                      </div>
                   </motion.div>
                )}

                 {settingsSection === 'pricing_section' && (
                    <motion.div 
                      key="pricing"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.3 }}
                      className="space-y-6"
                    >
                       <section className="space-y-6">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                             <div>
                                <h3 className="text-lg font-semibold text-slate-900">Event Pricing & Food Rates</h3>
                                <p className="text-sm text-slate-500 mt-0.5">Define your starting food rates and whether charges are calculated per plate, per person, or per package.</p>
                             </div>
                             <span className="text-xs font-medium text-pink-700 bg-pink-50 px-3 py-1.5 rounded-full border border-pink-100 w-fit shrink-0">
                               Model: {venueProfile?.pricingType === 'per_person' ? 'Per Person' : venueProfile?.pricingType === 'rental_package' ? 'Rental / Package' : 'Per Plate'}
                             </span>
                          </div>
                          
                          {/* Pricing Rate Model Selector */}
                          <div className="p-5 bg-slate-50/80 rounded-2xl border border-slate-200/80">
                             <label className="text-xs font-medium text-slate-600 block mb-3">
                               Pricing Calculation Basis
                             </label>
                             <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                               {[
                                 { id: 'per_plate', label: 'Per Plate', sub: 'Standard Catering' },
                                 { id: 'per_person', label: 'Per Person', sub: 'Buffet / Guests' },
                                 { id: 'rental_package', label: 'Fixed / Package', sub: 'Per Day / Event' }
                               ].map((unit) => {
                                 const isSelected = (venueProfile?.pricingType || 'per_plate') === unit.id;
                                 return (
                                   <button
                                     type="button"
                                     key={unit.id}
                                     onClick={() => handleProfileUpdate('pricingType', unit.id)}
                                     className={`p-3.5 rounded-xl border text-left transition-all ${
                                       isSelected 
                                         ? 'bg-slate-900 border-slate-900 text-white shadow-sm' 
                                         : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                                     }`}
                                   >
                                     <p className="text-sm font-medium">{unit.label}</p>
                                     <p className={`text-xs mt-0.5 ${isSelected ? 'text-slate-300' : 'text-slate-400'}`}>{unit.sub}</p>
                                   </button>
                                 );
                               })}
                             </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                             <div className="space-y-2">
                                {(() => {
                                  const parseFoodList = (raw: unknown): string[] => {
                                    if (Array.isArray(raw)) return raw;
                                    if (typeof raw === 'string') {
                                      try {
                                        const parsed = JSON.parse(raw);
                                        if (Array.isArray(parsed)) return parsed;
                                      } catch {}
                                      return raw.split(',').map((s) => s.trim()).filter(Boolean);
                                    }
                                    return [];
                                  };
                                  const hasVeg = parseFoodList(venueProfile?.foodTypes).includes('Veg');
                                  return (
                                    <>
                                      <button 
                                         onClick={() => {
                                            const current = parseFoodList(venueProfile?.foodTypes);
                                            handleProfileUpdate('foodTypes', current.includes('Veg') ? current.filter((t:string) => t !== 'Veg') : [...current, 'Veg']);
                                         }}
                                         className="text-sm font-medium text-slate-700 flex items-center gap-2.5 hover:opacity-80 transition-opacity"
                                      >
                                         <div className={`w-4 h-4 rounded-sm border flex items-center justify-center transition-all ${hasVeg ? 'border-emerald-500 bg-white' : 'border-slate-300 bg-slate-50'}`}>
                                            {hasVeg && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                                         </div>
                                         Vegetarian Starting Rate
                                      </button>
                                      {hasVeg && (
                                         <div className="relative">
                                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">₹</span>
                                            <input 
                                              type="number" 
                                              value={venueProfile?.perPlateVeg || ""} 
                                              onChange={(e) => handleProfileUpdate('perPlateVeg', e.target.value)}
                                              placeholder="800" 
                                              className="w-full bg-slate-50/70 border border-slate-200 rounded-xl py-2.5 pl-10 pr-24 text-base font-medium text-slate-900 outline-none focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 transition-all" 
                                            />
                                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">
                                              / {venueProfile?.pricingType === 'per_person' ? 'Person' : venueProfile?.pricingType === 'rental_package' ? 'Event' : 'Plate'}
                                            </span>
                                         </div>
                                      )}
                                    </>
                                  );
                                })()}
                             </div>

                             <div className="space-y-2">
                                {(() => {
                                  const parseFoodList = (raw: unknown): string[] => {
                                    if (Array.isArray(raw)) return raw;
                                    if (typeof raw === 'string') {
                                      try {
                                        const parsed = JSON.parse(raw);
                                        if (Array.isArray(parsed)) return parsed;
                                      } catch {}
                                      return raw.split(',').map((s) => s.trim()).filter(Boolean);
                                    }
                                    return [];
                                  };
                                  const hasNonVeg = parseFoodList(venueProfile?.foodTypes).includes('Non-Veg');
                                  return (
                                    <>
                                      <button 
                                         onClick={() => {
                                            const current = parseFoodList(venueProfile?.foodTypes);
                                            handleProfileUpdate('foodTypes', current.includes('Non-Veg') ? current.filter((t:string) => t !== 'Non-Veg') : [...current, 'Non-Veg']);
                                         }}
                                         className="text-sm font-medium text-slate-700 flex items-center gap-2.5 hover:opacity-80 transition-opacity"
                                      >
                                         <div className={`w-4 h-4 rounded-sm border flex items-center justify-center transition-all ${hasNonVeg ? 'border-red-500 bg-white' : 'border-slate-300 bg-slate-50'}`}>
                                            {hasNonVeg && <div className="w-1.5 h-1.5 rounded-full bg-red-500" />}
                                         </div>
                                         Non-Vegetarian Starting Rate
                                      </button>
                                      {hasNonVeg && (
                                         <div className="relative">
                                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">₹</span>
                                            <input 
                                              type="number" 
                                              value={venueProfile?.perPlateNonVeg || ""} 
                                              onChange={(e) => handleProfileUpdate('perPlateNonVeg', e.target.value)}
                                              placeholder="1200" 
                                              className="w-full bg-slate-50/70 border border-slate-200 rounded-xl py-2.5 pl-10 pr-24 text-base font-medium text-slate-900 outline-none focus:bg-white focus:border-red-500 focus:ring-2 focus:ring-red-500/10 transition-all" 
                                            />
                                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">
                                              / {venueProfile?.pricingType === 'per_person' ? 'Person' : venueProfile?.pricingType === 'rental_package' ? 'Event' : 'Plate'}
                                            </span>
                                         </div>
                                      )}
                                    </>
                                  );
                                })()}
                             </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             <div className="p-5 bg-slate-50/80 border border-slate-200/80 rounded-2xl flex items-start gap-4">
                                <div className="w-10 h-10 bg-white rounded-xl border border-slate-200/80 flex items-center justify-center text-amber-500 shrink-0">
                                   <TrendingUp size={18} />
                                </div>
                                <div>
                                   <h4 className="text-sm font-semibold text-slate-900 mb-1">Smart Pricing Insight</h4>
                                   <p className="text-xs text-slate-600 leading-relaxed">Setting accurate rates helps match you with higher-quality leads and improves your visibility in sorted search results.</p>
                                </div>
                             </div>

                             <div className="p-5 bg-slate-50/80 border border-dashed border-slate-200 rounded-2xl flex items-start gap-4">
                                <div className="w-10 h-10 bg-white rounded-xl border border-slate-200/80 flex items-center justify-center text-indigo-500 shrink-0">
                                   <Target size={18} />
                                </div>
                                <div>
                                   <h4 className="text-sm font-semibold text-slate-900 mb-1">Advanced Packages</h4>
                                   <p className="text-xs text-slate-600 leading-relaxed">
                                      Custom package definitions and detailed menus are managed via your main subscription.
                                   </p>
                                </div>
                             </div>
                          </div>
                       </section>

                       <div className="pt-5 border-t border-slate-100 flex items-center justify-end">
                          <button 
                            onClick={saveProfileSettings}
                            disabled={isUpdatingProfile}
                            className="px-6 py-2.5 grad-brand text-white rounded-xl text-sm font-medium shadow-sm hover:opacity-95 transition-all disabled:opacity-50"
                          >
                             {isUpdatingProfile ? 'Saving...' : 'Save Pricing'}
                          </button>
                       </div>
                    </motion.div>
                 )}
                 
                 {settingsSection === 'videos_section' && (
                    <motion.div 
                      key="videos_section"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.3 }}
                      className="space-y-6"
                    >
                       <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                          <div>
                             <h3 className="text-lg font-semibold text-slate-900">Venue Videos</h3>
                             <p className="text-sm text-slate-500 mt-0.5">Showcase your venue with YouTube video links.</p>
                          </div>
                          <button 
                            onClick={() => {
                               const current = Array.isArray(venueProfile?.videos) ? venueProfile.videos : [];
                               handleProfileUpdate('videos', [...current, '']);
                            }}
                            className="grad-brand text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:opacity-95 transition-all flex items-center justify-center gap-2 shadow-sm shrink-0"
                          >
                             <Plus size={16} /> Add Video Link
                          </button>
                       </header>
                       
                       <div className="space-y-3">
                          {(() => {
                             const videos = Array.isArray(venueProfile?.videos) ? venueProfile.videos : [];
                             if (videos.length === 0) {
                                return (
                                   <div className="py-16 text-center bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
                                      <PlayCircle className="mx-auto text-slate-300 mb-3" size={38} />
                                      <h4 className="text-base font-semibold text-slate-900">No videos added</h4>
                                      <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">Add YouTube links to give customers a virtual tour of your venue.</p>
                                   </div>
                                );
                             }
                             return videos.map((video: string, i: number) => (
                                <div key={i} className="flex gap-3">
                                   <div className="flex-1 relative">
                                      <Video className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                                      <input 
                                         value={video}
                                         onChange={(e) => {
                                            const updated = [...videos];
                                            updated[i] = e.target.value;
                                            handleProfileUpdate('videos', updated);
                                         }}
                                         placeholder="https://www.youtube.com/watch?v=..."
                                         className="w-full bg-slate-50/70 border border-slate-200 rounded-xl py-2.5 pl-11 pr-4 text-sm font-normal text-slate-900 outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition-all"
                                      />
                                   </div>
                                   <button 
                                      onClick={() => {
                                         const updated = [...videos];
                                         updated.splice(i, 1);
                                         handleProfileUpdate('videos', updated);
                                      }}
                                      className="w-11 h-11 flex items-center justify-center bg-red-50 text-red-500 hover:bg-red-500 hover:text-white rounded-xl transition-colors border border-red-100 shrink-0"
                                   >
                                      <Trash2 size={16} />
                                   </button>
                                </div>
                             ));
                          })()}
                       </div>
                       
                       <div className="pt-5 border-t border-slate-100 flex items-center justify-end">
                          <button 
                            onClick={saveProfileSettings}
                            disabled={isUpdatingProfile}
                            className="px-6 py-2.5 grad-brand text-white rounded-xl text-sm font-medium shadow-sm hover:opacity-95 transition-all disabled:opacity-50"
                          >
                             {isUpdatingProfile ? 'Saving...' : 'Save Videos'}
                          </button>
                       </div>
                    </motion.div>
                 )}
              </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default React.memo(DashboardSettings);
