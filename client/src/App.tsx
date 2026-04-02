import { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = 'http://143.110.155.24:3001/api';

function App() {
  const [view, setView] = useState('home');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [user, setUser] = useState(null);
  const [stores, setStores] = useState([]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = 'Bearer ' + token;
      fetchUser();
    }
    fetchStores();
  }, []);

  const fetchUser = async () => {
    try {
      const res = await axios.get(API_URL + '/auth/me');
      setUser(res.data.user);
      setView('dashboard');
    } catch {
      localStorage.removeItem('token');
    }
  };

  const fetchStores = async () => {
    try {
      const res = await axios.get(API_URL + '/stores');
      setStores(res.data);
    } catch {}
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await axios.post(API_URL + '/auth/login', { email, password });
      const { token, user } = res.data;
      localStorage.setItem('token', token);
      axios.defaults.headers.common['Authorization'] = 'Bearer ' + token;
      setUser(user);
      setView('dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
    setView('home');
  };

  const handleSurveySubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData(form);
    
    try {
      await axios.post(API_URL + '/surveys', {
        store_id: formData.get('store_id'),
        visit_date: formData.get('visit_date'),
        overall_rating: parseInt(formData.get('rating') || '3'),
        comments: formData.get('comments')
      });
      alert('Survey submitted successfully!');
      form.reset();
    } catch (err) {
      alert('Error submitting survey');
    }
  };

  if (view === 'login') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full p-8 bg-white rounded-lg shadow">
          <h2 className="text-2xl font-bold text-center mb-6">Staff Login</h2>
          {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>}
          <form onSubmit={handleLogin} className="space-y-4">
            <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full p-3 border rounded" required />
            <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-3 border rounded" required />
            <button type="submit" className="w-full p-3 bg-blue-600 text-white rounded hover:bg-blue-700">Login</button>
          </form>
          <p className="mt-4 text-center text-sm text-gray-600">Default: admin@secretshopper.com / admin123</p>
          <button onClick={() => setView('home')} className="w-full mt-4 text-blue-600">Back to Home</button>
        </div>
      </div>
    );
  }

  if (view === 'dashboard' && user) {
    return (
      <div className="min-h-screen bg-gray-50">
        <nav className="bg-white shadow p-4">
          <div className="max-w-6xl mx-auto flex justify-between items-center">
            <h1 className="text-xl font-bold">Secret Shopper Dashboard</h1>
            <div className="flex items-center gap-4">
              <span className="text-gray-600">{user?.name} ({user?.role})</span>
              <button onClick={handleLogout} className="px-4 py-2 bg-red-600 text-white rounded">Logout</button>
            </div>
          </div>
        </nav>
        <main className="max-w-6xl mx-auto p-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">Welcome, {user?.name}!</h2>
            <p>Your role: <span className="font-semibold capitalize">{user?.role}</span></p>
            <p className="mt-2 text-gray-600">Stores in system: {stores.length}</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow p-4">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <h1 className="text-xl font-bold">Secret Shopper Program</h1>
          <button onClick={() => setView('login')} className="px-4 py-2 bg-blue-600 text-white rounded">Staff Login</button>
        </div>
      </nav>
      
      <main className="max-w-2xl mx-auto p-6">
        <div className="bg-white p-8 rounded-lg shadow">
          <h2 className="text-2xl font-bold mb-6 text-center">Store Evaluation Survey</h2>
          <form onSubmit={handleSurveySubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Select Store</label>
              <select name="store_id" className="w-full p-3 border rounded" required>
                <option value="">Choose a store...</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">Visit Date</label>
              <input type="date" name="visit_date" className="w-full p-3 border rounded" required />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">Overall Rating (1-5)</label>
              <select name="rating" className="w-full p-3 border rounded" required>
                <option value="5">5 - Excellent</option>
                <option value="4">4 - Good</option>
                <option value="3">3 - Average</option>
                <option value="2">2 - Poor</option>
                <option value="1">1 - Very Poor</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">Comments</label>
              <textarea name="comments" rows={4} className="w-full p-3 border rounded" placeholder="Enter your feedback..."></textarea>
            </div>
            
            <button type="submit" className="w-full p-3 bg-green-600 text-white rounded hover:bg-green-700 font-semibold">
              Submit Survey
            </button>
          </form>
          
          {stores.length === 0 && (
            <p className="mt-4 text-center text-gray-500 text-sm">
              No stores available. Please contact an administrator to add stores.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;