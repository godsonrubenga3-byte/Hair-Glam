import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, 
  Clock, 
  User, 
  Star, 
  Scissors, 
  LogOut, 
  ChevronRight, 
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Menu,
  X
} from 'lucide-react';

// --- Types ---
interface UserType {
  id: number;
  email: string;
  name: string;
}

interface Hairstyle {
  id: number;
  name: string;
  description: string;
  price: number;
  image: string;
}

interface Stylist {
  id: number;
  name: string;
  bio: string;
  image: string;
  location: string;
}

interface Review {
  id: number;
  user_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

interface Appointment {
  id: number;
  stylist_name: string;
  date: string;
  time_slot: string;
}

// --- Components ---

const Navbar = ({ user, onLogout, onOpenAuth }: { user: UserType | null, onLogout: () => void, onOpenAuth: () => void }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center gap-2">
            <Scissors className="w-6 h-6 text-stone-800" />
            <span className="text-xl font-serif italic font-bold text-stone-900">Hair Glam</span>
          </div>
          
          <div className="hidden md:flex items-center gap-8">
            <a href="#gallery" className="text-sm font-medium text-stone-600 hover:text-stone-900 transition-colors">Gallery</a>
            <a href="#stylists" className="text-sm font-medium text-stone-600 hover:text-stone-900 transition-colors">Stylists</a>
            <a href="#reviews" className="text-sm font-medium text-stone-600 hover:text-stone-900 transition-colors">Reviews</a>
            {user ? (
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium text-stone-900">Hi, {user.name}</span>
                <button onClick={onLogout} className="text-sm font-medium text-red-600 hover:text-red-700 flex items-center gap-1">
                  <LogOut className="w-4 h-4" /> Logout
                </button>
              </div>
            ) : (
              <button 
                onClick={onOpenAuth}
                className="bg-stone-900 text-white px-6 py-2 rounded-full text-sm font-medium hover:bg-stone-800 transition-all"
              >
                Sign In
              </button>
            )}
          </div>

          <div className="md:hidden">
            <button onClick={() => setIsOpen(!isOpen)} className="text-stone-600">
              {isOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white border-b border-stone-200 overflow-hidden"
          >
            <div className="px-4 pt-2 pb-6 space-y-4">
              <a href="#gallery" onClick={() => setIsOpen(false)} className="block text-lg font-medium text-stone-600">Gallery</a>
              <a href="#stylists" onClick={() => setIsOpen(false)} className="block text-lg font-medium text-stone-600">Stylists</a>
              <a href="#reviews" onClick={() => setIsOpen(false)} className="block text-lg font-medium text-stone-600">Reviews</a>
              {user ? (
                <button onClick={() => { onLogout(); setIsOpen(false); }} className="w-full text-left text-lg font-medium text-red-600">Logout</button>
              ) : (
                <button onClick={() => { onOpenAuth(); setIsOpen(false); }} className="w-full text-left text-lg font-medium text-stone-900">Sign In</button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default function App() {
  const [user, setUser] = useState<UserType | null>(null);
  const [hairstyles, setHairstyles] = useState<Hairstyle[]>([]);
  const [stylists, setStylists] = useState<Stylist[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authForm, setAuthForm] = useState({ email: '', password: '', name: '' });
  const [authError, setAuthError] = useState('');
  
  const [bookingData, setBookingData] = useState({
    stylistId: 0,
    date: new Date().toISOString().split('T')[0],
    timeSlot: ''
  });
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [isBookingSuccess, setIsBookingSuccess] = useState(false);
  const [myAppointments, setMyAppointments] = useState<Appointment[]>([]);

  const [newReview, setNewReview] = useState({ rating: 5, comment: '' });

  // Saturday Discount Helper
  const isSaturday = (dateStr?: string) => {
    const d = dateStr ? new Date(dateStr) : new Date();
    return d.getDay() === 6;
  };

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) setUser(JSON.parse(savedUser));

    const fetchData = async (url: string, setter: (data: any) => void) => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        const data = await res.json();
        setter(data);
      } catch (e) {
        console.error(`Failed to fetch ${url}:`, e);
      }
    };

    fetchData('/api/hairstyles', setHairstyles);
    fetchData('/api/stylists', setStylists);
    fetchData('/api/reviews', setReviews);
  }, []);

  useEffect(() => {
    if (user) {
      const fetchMyAppointments = async () => {
        try {
          const res = await fetch('/api/my-appointments', {
            headers: { 'user-id': user.id.toString() }
          });
          if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
          const data = await res.json();
          setMyAppointments(data);
        } catch (e) {
          console.error('Failed to fetch appointments:', e);
        }
      };
      fetchMyAppointments();
    }
  }, [user, isBookingSuccess]);

  useEffect(() => {
    if (bookingData.stylistId && bookingData.date) {
      const fetchAvailableSlots = async () => {
        try {
          const res = await fetch(`/api/appointments/available?date=${bookingData.date}&stylist_id=${bookingData.stylistId}`);
          if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
          const data = await res.json();
          setAvailableSlots(data);
        } catch (e) {
          console.error('Failed to fetch available slots:', e);
        }
      };
      fetchAvailableSlots();
    }
  }, [bookingData.stylistId, bookingData.date]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const endpoint = authMode === 'login' ? '/api/login' : '/api/signup';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authForm)
      });
      
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.indexOf("application/json") !== -1) {
        const data = await res.json();
        if (res.ok) {
          setUser(data);
          localStorage.setItem('user', JSON.stringify(data));
        } else {
          setAuthError(data.error || 'Authentication failed');
        }
      } else {
        setAuthError('Server returned non-JSON response');
      }
    } catch (e) {
      setAuthError('Network error occurred');
      console.error('Auth error:', e);
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('user');
  };

  const handleBooking = async () => {
    if (!user) return;
    const res = await fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: user.id,
        stylist_id: bookingData.stylistId,
        date: bookingData.date,
        time_slot: bookingData.timeSlot
      })
    });
    if (res.ok) {
      setIsBookingSuccess(true);
      setTimeout(() => setIsBookingSuccess(false), 3000);
      setBookingData({ ...bookingData, timeSlot: '' });
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: user.id,
        ...newReview
      })
    });
    if (res.ok) {
      setNewReview({ rating: 5, comment: '' });
      const fetchReviews = async () => {
        try {
          const r = await fetch('/api/reviews');
          if (r.ok) {
            const data = await r.json();
            setReviews(data);
          }
        } catch (e) {
          console.error('Failed to refresh reviews:', e);
        }
      };
      fetchReviews();
    }
  };

  return (
    <div className="min-h-screen bg-[#fdfcfb] text-stone-900 font-sans">
      <AnimatePresence mode="wait">
        {!user ? (
          <motion.div
            key="auth-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-stone-900"
          >
            <div className="absolute inset-0 z-0">
              <img 
                src="https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&q=80&w=1920" 
                className="w-full h-full object-cover opacity-30"
                alt="Salon interior"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-stone-900/80 to-stone-900" />
            </div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="relative bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden z-10"
            >
              <div className="p-12">
                <div className="text-center mb-8">
                  <div className="flex items-center justify-center gap-2 mb-4">
                    <Scissors className="w-8 h-8 text-stone-800" />
                    <span className="text-3xl font-serif italic font-bold text-stone-900">Hair Glam</span>
                  </div>
                  <h2 className="text-2xl font-serif italic mb-2">
                    {authMode === 'login' ? 'Welcome Back' : 'Create Account'}
                  </h2>
                  <p className="text-stone-500 text-sm">
                    {authMode === 'login' ? 'Sign in to access your boutique experience' : 'Join Hair Glam for exclusive styling benefits'}
                  </p>
                </div>

                <form onSubmit={handleAuth} className="space-y-4">
                  {authMode === 'signup' && (
                    <input 
                      required
                      type="text" 
                      placeholder="Full Name"
                      value={authForm.name}
                      onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                      className="w-full px-6 py-4 rounded-2xl border-2 border-stone-100 focus:border-stone-900 outline-none transition-all"
                    />
                  )}
                  <input 
                    required
                    type="email" 
                    placeholder="Email Address"
                    value={authForm.email}
                    onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                    className="w-full px-6 py-4 rounded-2xl border-2 border-stone-100 focus:border-stone-900 outline-none transition-all"
                  />
                  <input 
                    required
                    type="password" 
                    placeholder="Password"
                    value={authForm.password}
                    onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                    className="w-full px-6 py-4 rounded-2xl border-2 border-stone-100 focus:border-stone-900 outline-none transition-all"
                  />
                  
                  {authError && (
                    <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded-xl border border-red-100">
                      <AlertCircle className="w-4 h-4" /> {authError}
                    </div>
                  )}

                  <button className="w-full bg-stone-900 text-white py-5 rounded-2xl font-bold text-lg hover:bg-stone-800 transition-all shadow-lg mt-4">
                    {authMode === 'login' ? 'Sign In' : 'Create Account'}
                  </button>
                </form>

                <div className="mt-8 text-center">
                  <button 
                    onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
                    className="text-stone-500 hover:text-stone-900 transition-colors text-sm"
                  >
                    {authMode === 'login' ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="main-app"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="pt-16"
          >
            <Navbar user={user} onLogout={handleLogout} onOpenAuth={() => {}} />

            {/* Hero Section */}
            <header className="relative h-[80vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&q=80&w=1920" 
            className="w-full h-full object-cover opacity-20"
            alt="Salon interior"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#fdfcfb]" />
        </div>
        
        <div className="relative z-10 text-center px-4 max-w-4xl">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-6xl md:text-8xl font-serif italic mb-6 tracking-tight"
          >
            Crafting Your <br /> Perfect Look
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-xl text-stone-600 mb-8 max-w-2xl mx-auto"
          >
            Experience premium hairdressing in a boutique setting. Expert stylists, timeless techniques, and a touch of luxury.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <a 
              href="#booking" 
              className="inline-flex items-center gap-2 bg-stone-900 text-white px-8 py-4 rounded-full text-lg font-medium hover:bg-stone-800 transition-all shadow-xl hover:shadow-2xl"
            >
              Book Appointment <ChevronRight className="w-5 h-5" />
            </a>
          </motion.div>
        </div>
      </header>

      {/* Saturday Discount Banner */}
      <div className="bg-stone-900 text-white py-4 overflow-hidden relative">
        <div className="flex whitespace-nowrap animate-marquee">
          {[...Array(10)].map((_, i) => (
            <span key={i} className="mx-8 text-sm font-bold tracking-widest uppercase">
              ✨ Saturday Special: 10% Off All Services ✨
            </span>
          ))}
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 space-y-32">
        
        {/* Gallery Section */}
        <section id="gallery">
          <div className="mb-12 text-center">
            <h2 className="text-4xl font-serif italic mb-4">Our Signature Styles</h2>
            <p className="text-stone-500">Discover the perfect style for your next transformation.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {hairstyles.map((style) => (
              <motion.div 
                key={style.id}
                whileHover={{ y: -10 }}
                className="group bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all border border-stone-100"
              >
                <div className="aspect-[3/4] overflow-hidden relative">
                  <img 
                    src={style.image} 
                    alt={style.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  />
                  {isSaturday() && (
                    <div className="absolute top-4 right-4 bg-emerald-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg">
                      -10% SATURDAY
                    </div>
                  )}
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-serif italic mb-2">{style.name}</h3>
                  <p className="text-stone-500 text-sm mb-4 line-clamp-2">{style.description}</p>
                  <div className="flex justify-between items-center">
                    <div className="flex flex-col">
                      <span className={`text-lg font-bold ${isSaturday() ? 'text-emerald-600' : 'text-stone-900'}`}>
                        ${isSaturday() ? (style.price * 0.9).toFixed(2) : style.price}
                      </span>
                      {isSaturday() && (
                        <span className="text-xs text-stone-400 line-through">${style.price}</span>
                      )}
                    </div>
                    <button 
                      onClick={() => {
                        document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="text-stone-400 hover:text-stone-900 transition-colors"
                    >
                      <Scissors className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Stylists Section */}
        <section id="stylists" className="bg-stone-50 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-24 rounded-[3rem]">
          <div className="max-w-7xl mx-auto">
            <div className="mb-12 text-center">
              <h2 className="text-4xl font-serif italic mb-4">Meet Our Experts</h2>
              <p className="text-stone-500">The hands behind the magic.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              {stylists.map((stylist) => (
                <div key={stylist.id} className="flex flex-col md:flex-row gap-8 items-center bg-white p-8 rounded-[2rem] shadow-sm">
                  <div className="w-48 h-48 rounded-full overflow-hidden flex-shrink-0 border-4 border-stone-100 shadow-inner">
                    <img src={stylist.image} alt={stylist.name} className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-serif italic mb-2">{stylist.name}</h3>
                    <p className="text-stone-400 text-sm mb-2 uppercase tracking-widest font-bold">Location: {stylist.location}</p>
                    <p className="text-stone-600 mb-6 leading-relaxed">{stylist.bio}</p>
                    <button 
                      onClick={() => {
                        setBookingData({ ...bookingData, stylistId: stylist.id });
                        document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-2 text-stone-900 font-medium border-b-2 border-stone-900 pb-1 hover:gap-4 transition-all"
                    >
                      Book with {stylist.name.split(' ')[0]} <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Booking Section */}
        <section id="booking" className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
          <div>
            <h2 className="text-4xl font-serif italic mb-6">Reserve Your Session</h2>
            <p className="text-stone-500 mb-12">Select your preferred stylist and time. We'll handle the rest.</p>
            
            <div className="space-y-8 bg-white p-8 rounded-[2rem] shadow-sm border border-stone-100">
              {/* Stylist Selection */}
              <div>
                <label className="block text-sm font-medium text-stone-500 mb-4 uppercase tracking-widest">Select Stylist</label>
                <div className="grid grid-cols-2 gap-4">
                  {stylists.map(s => (
                    <button
                      key={s.id}
                      onClick={() => setBookingData({ ...bookingData, stylistId: s.id })}
                      className={`p-4 rounded-2xl border-2 transition-all text-left ${
                        bookingData.stylistId === s.id 
                          ? 'border-stone-900 bg-stone-50' 
                          : 'border-stone-100 hover:border-stone-200'
                      }`}
                    >
                      <p className="font-medium">{s.name}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Date Selection */}
              <div>
                <label className="block text-sm font-medium text-stone-500 mb-4 uppercase tracking-widest">Select Date</label>
                <div className="relative">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                  <input 
                    type="date" 
                    min={new Date().toISOString().split('T')[0]}
                    max={new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}
                    value={bookingData.date}
                    onChange={(e) => setBookingData({ ...bookingData, date: e.target.value })}
                    className="w-full pl-12 pr-4 py-4 rounded-2xl border-2 border-stone-100 focus:border-stone-900 outline-none transition-all"
                  />
                </div>
                {isSaturday(bookingData.date) && (
                  <p className="mt-2 text-emerald-600 text-sm font-medium flex items-center gap-1">
                    <Star className="w-4 h-4 fill-emerald-600" /> 10% Saturday Discount Applied!
                  </p>
                )}
              </div>

              {/* Time Slots */}
              <div>
                <label className="block text-sm font-medium text-stone-500 mb-4 uppercase tracking-widest">Available Slots</label>
                {!bookingData.stylistId ? (
                  <p className="text-stone-400 italic">Please select a stylist first</p>
                ) : availableSlots.length > 0 ? (
                  <div className="grid grid-cols-3 gap-3">
                    {availableSlots.map(slot => (
                      <button
                        key={slot}
                        onClick={() => setBookingData({ ...bookingData, timeSlot: slot })}
                        className={`py-3 rounded-xl border-2 transition-all text-sm font-medium ${
                          bookingData.timeSlot === slot 
                            ? 'bg-stone-900 text-white border-stone-900' 
                            : 'border-stone-100 hover:border-stone-200'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-stone-400 italic">No slots available for this date</p>
                )}
              </div>

              <button 
                onClick={handleBooking}
                disabled={!bookingData.stylistId || !bookingData.timeSlot}
                className="w-full bg-stone-900 text-white py-5 rounded-2xl font-bold text-lg hover:bg-stone-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg"
              >
                Confirm Booking
              </button>

              <AnimatePresence>
                {isBookingSuccess && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-3 bg-emerald-50 text-emerald-700 p-4 rounded-xl border border-emerald-100"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    <p className="text-sm font-medium">Appointment booked successfully!</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="lg:sticky lg:top-32">
            <h3 className="text-2xl font-serif italic mb-6">Your Appointments</h3>
            {myAppointments.length > 0 ? (
              <div className="space-y-4">
                {myAppointments.map(app => (
                  <div key={app.id} className="bg-white p-6 rounded-2xl shadow-sm border border-stone-100 flex justify-between items-center">
                    <div>
                      <p className="font-serif italic text-lg">{app.stylist_name}</p>
                      <div className="flex items-center gap-4 text-stone-500 text-sm mt-1">
                        <span className="flex items-center gap-1"><Calendar className="w-4 h-4" /> {app.date}</span>
                        <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> {app.time_slot}</span>
                      </div>
                    </div>
                    <div className="bg-stone-50 p-2 rounded-full">
                      <CheckCircle2 className="w-5 h-5 text-stone-400" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-stone-400 italic">No upcoming appointments.</p>
            )}
          </div>
        </section>

        {/* Reviews Section */}
        <section id="reviews">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-16">
            <div className="lg:col-span-1">
              <h2 className="text-4xl font-serif italic mb-6">Client Stories</h2>
              <p className="text-stone-500 mb-8">We take pride in every transformation. Read what our clients have to say.</p>
              
              <form onSubmit={handleReviewSubmit} className="bg-white p-8 rounded-[2rem] shadow-sm border border-stone-100">
                <h3 className="text-xl font-serif italic mb-6">Leave a Review</h3>
                <div className="mb-6">
                  <label className="block text-sm font-medium text-stone-500 mb-2 uppercase tracking-widest">Rating</label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setNewReview({ ...newReview, rating: star })}
                        className="focus:outline-none"
                      >
                        <Star className={`w-8 h-8 ${star <= newReview.rating ? 'fill-stone-900 text-stone-900' : 'text-stone-200'}`} />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mb-6">
                  <label className="block text-sm font-medium text-stone-500 mb-2 uppercase tracking-widest">Comment</label>
                  <textarea
                    required
                    value={newReview.comment}
                    onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                    className="w-full p-4 rounded-2xl border-2 border-stone-100 focus:border-stone-900 outline-none transition-all h-32 resize-none"
                    placeholder="Share your experience..."
                  />
                </div>
                <button 
                  type="submit"
                  className="w-full bg-stone-900 text-white py-4 rounded-xl font-bold hover:bg-stone-800 transition-all flex items-center justify-center gap-2"
                >
                  <MessageSquare className="w-5 h-5" /> Post Review
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 space-y-8">
              {reviews.map((review) => (
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  key={review.id} 
                  className="bg-white p-8 rounded-[2rem] shadow-sm border border-stone-100"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h4 className="font-bold text-lg">{review.user_name}</h4>
                      <div className="flex gap-1 mt-1">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className={`w-4 h-4 ${i < review.rating ? 'fill-stone-900 text-stone-900' : 'text-stone-200'}`} />
                        ))}
                      </div>
                    </div>
                    <span className="text-stone-400 text-sm">{new Date(review.created_at).toLocaleDateString()}</span>
                  </div>
                  <p className="text-stone-600 leading-relaxed italic">"{review.comment}"</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-stone-900 text-stone-400 py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2 text-white mb-6">
              <Scissors className="w-8 h-8" />
              <span className="text-2xl font-serif italic font-bold">Hair Glam</span>
            </div>
            <p className="max-w-sm mb-8">
              Elevating the art of hairdressing through precision, creativity, and a commitment to excellence.
            </p>
            <div className="flex gap-4">
              {/* Social Icons Placeholder */}
              <div className="w-10 h-10 rounded-full bg-stone-800 flex items-center justify-center hover:bg-stone-700 transition-colors cursor-pointer">
                <span className="text-white text-xs font-bold">IG</span>
              </div>
              <div className="w-10 h-10 rounded-full bg-stone-800 flex items-center justify-center hover:bg-stone-700 transition-colors cursor-pointer">
                <span className="text-white text-xs font-bold">FB</span>
              </div>
            </div>
          </div>
          <div>
            <h4 className="text-white font-bold mb-6 uppercase tracking-widest text-sm">Quick Links</h4>
            <ul className="space-y-4">
              <li><a href="#gallery" className="hover:text-white transition-colors">Gallery</a></li>
              <li><a href="#stylists" className="hover:text-white transition-colors">Stylists</a></li>
              <li><a href="#booking" className="hover:text-white transition-colors">Booking</a></li>
              <li><a href="#reviews" className="hover:text-white transition-colors">Reviews</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-bold mb-6 uppercase tracking-widest text-sm">Contact</h4>
            <ul className="space-y-4">
              <li>123 Boutique Lane</li>
              <li>Style City, SC 90210</li>
              <li>+1 (555) 000-1234</li>
              <li>hello@luxelocks.com</li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-24 pt-8 border-t border-stone-800 text-center text-sm">
          &copy; {new Date().getFullYear()} Hair Glam Studio. All rights reserved.
        </div>
      </footer>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          animation: marquee 30s linear infinite;
        }
      `}</style>
    </div>
  );
}
