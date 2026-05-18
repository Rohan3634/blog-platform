import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';
import './index.css';

const API_URL = 'http://localhost:5000/api';

export default function App() {
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')) || null);
  const [token, setToken] = useState(localStorage.getItem('token') || '');

  const login = (userData, userToken) => {
    setUser(userData);
    setToken(userToken);
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', userToken);
  };

  const logout = () => {
    setUser(null);
    setToken('');
    localStorage.clear();
  };

  return (
    <Router>
      <nav>
        <Link to="/">Home Feed</Link>
        {user ? (
          <>
            <Link to="/create">Write Post</Link>
            <span style={{color: '#95a5a6'}}>Welcome, {user.username}</span>
            <button onClick={logout}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </nav>
      <div className="container">
        <Routes>
          <Route path="/" element={<HomeFeed token={token} currentUser={user} />} />
          <Route path="/login" element={<Login onLogin={login} />} />
          <Route path="/register" element={<Register />} />
          <Route path="/create" element={<CreatePost token={token} />} />
          <Route path="/posts/:id" element={<PostDetails token={token} currentUser={user} />} />
        </Routes>
      </div>
    </Router>
  );
}

// --- COMPONENTS ---

function HomeFeed({ token, currentUser }) {
  const [posts, setPosts] = useState([]);

  const fetchPosts = () => {
    fetch(`${API_URL}/posts`)
      .then(res => res.json())
      .then(data => setPosts(data));
  };

  useEffect(() => { fetchPosts(); }, []);

  const deletePost = (id) => {
    fetch(`${API_URL}/posts/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    }).then(() => fetchPosts());
  };

  return (
    <div>
      <h2>Recent Blog Posts</h2>
      {posts.map(post => (
        <div key={post.id} className="post-card">
          <h3><Link to={`/posts/${post.id}`}>{post.title}</Link></h3>
          <p>By {post.username}</p>
          {currentUser && currentUser.id === post.user_id && (
            <button onClick={() => deletePost(post.id)} style={{color:'red', background:'none', border:'none', cursor:'pointer'}}>Delete</button>
          )}
        </div>
      ))}
    </div>
  );
}

function PostDetails({ token, currentUser }) {
  const { id } = useParams();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');

  useEffect(() => {
    fetch(`${API_URL}/posts/${id}`).then(res => res.json()).then(data => setPost(data));
    fetch(`${API_URL}/posts/${id}/comments`).then(res => res.json()).then(data => setComments(data));
  }, [id]);

  const handleCommentSubmit = (e) => {
    e.preventDefault();
    fetch(`${API_URL}/posts/${id}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ content: newComment })
    })
    .then(res => res.json())
    .then(comment => {
      setComments([...comments, comment]);
      setNewComment('');
    });
  };

  if (!post) return <p>Loading...</p>;

  return (
    <div>
      <h1>{post.title}</h1>
      <p style={{italic: 'true'}}>Written by: {post.username}</p>
      <hr />
      <p style={{whiteSpace: 'pre-wrap'}}>{post.content}</p>
      <hr />
      <h3>Comments</h3>
      {comments.map(c => (
        <div key={c.id} className="comment">
          <strong>{c.username}</strong>: {c.content}
        </div>
      ))}
      {currentUser ? (
        <form onSubmit={handleCommentSubmit}>
          <textarea placeholder="Write a comment..." value={newComment} onChange={e => setNewComment(e.target.value)} required />
          <button className="submit-btn" type="submit">Add Comment</button>
        </form>
      ) : <p>Log in to participate in the conversation.</p>}
    </div>
  );
}

function Register() {
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    }).then(() => navigate('/login'));
  };

  return (
    <form onSubmit={handleSubmit}>
      <h2>Create Account</h2>
      <input type="text" placeholder="Username" onChange={e => setForm({...form, username: e.target.value})} required />
      <input type="email" placeholder="Email" onChange={e => setForm({...form, email: e.target.value})} required />
      <input type="password" placeholder="Password" onChange={e => setForm({...form, password: e.target.value})} required />
      <button className="submit-btn" type="submit">Sign Up</button>
    </form>
  );
}

function Login({ onLogin }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    })
    .then(res => res.json())
    .then(data => {
      if (data.token) {
        onLogin(data.user, data.token);
        navigate('/');
      } else {
        alert(data.error);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <h2>Login</h2>
      <input type="email" placeholder="Email" onChange={e => setForm({...form, email: e.target.value})} required />
      <input type="password" placeholder="Password" onChange={e => setForm({...form, password: e.target.value})} required />
      <button className="submit-btn" type="submit">Login</button>
    </form>
  );
}

function CreatePost({ token }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    fetch(`${API_URL}/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ title, content })
    }).then(() => navigate('/'));
  };

  return (
    <form onSubmit={handleSubmit}>
      <h2>Write a New Post</h2>
      <input type="text" placeholder="Title" value={title} onChange={e => setTitle(e.target.value)} required />
      <textarea rows="10" placeholder="Content details..." value={content} onChange={e => setContent(e.target.value)} required />
      <button className="submit-btn" type="submit">Publish</button>
    </form>
  );
}