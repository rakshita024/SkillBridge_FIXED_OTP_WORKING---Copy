import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { VerifiedRibbon } from '../common/VerifiedRibbon';
import { Image, Send, Heart, MessageCircle, Share2, Sparkles, PlusCircle } from 'lucide-react';
import { DEFAULT_AVATAR } from '../../utils/placeholders';

export const CommunityFeed = () => {
  const { user, token, API_BASE } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  // New post state
  const [postText, setPostText] = useState('');
  const [mediaFile, setMediaFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Comments state
  const [commentInputs, setCommentInputs] = useState({});

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const res = await fetch(`${API_BASE}/posts`);
      if (res.ok) {
        const data = await res.json();
        setPosts(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!postText.trim() && !mediaFile) return;

    setSubmitting(true);
    const formData = new FormData();
    formData.append('text', postText);
    if (mediaFile) formData.append('media', mediaFile);

    try {
      const res = await fetch(`${API_BASE}/posts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });

      if (res.ok) {
        setPostText('');
        setMediaFile(null);
        fetchPosts();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLikePost = async (postId) => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/posts/${postId}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) fetchPosts();
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddComment = async (postId) => {
    const text = commentInputs[postId];
    if (!text || !text.trim() || !token) return;

    try {
      const res = await fetch(`${API_BASE}/posts/${postId}/comment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ text })
      });

      if (res.ok) {
        setCommentInputs(prev => ({ ...prev, [postId]: '' }));
        fetchPosts();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-4">

      {/* Post Creation Box */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div className="flex items-center gap-3">
          <img
            src={user?.profilePhotoUrl || DEFAULT_AVATAR}
            alt={user?.name}
            className="w-10 h-10 rounded-full object-cover border border-slate-200"
          />
          <input
            type="text"
            value={postText}
            onChange={(e) => setPostText(e.target.value)}
            placeholder="Share a work project, trade update, or hiring alert in Hubli..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 font-medium focus:ring-2 focus:ring-[#1D4ED8] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
          <label className="flex items-center gap-1.5 text-slate-600 hover:text-[#1D4ED8] cursor-pointer font-medium">
            <Image className="w-4 h-4 text-[#0EA5E9]" />
            <span>Add Work Proof Photo</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setMediaFile(e.target.files[0])}
            />
          </label>

          {mediaFile && (
            <span className="text-[11px] text-[#16A34A] font-mono-num font-bold">
              {mediaFile.name.substring(0, 15)}...
            </span>
          )}

          <button
            onClick={handleCreatePost}
            disabled={submitting}
            className="bg-[#1D4ED8] hover:bg-blue-800 text-white font-heading font-bold text-xs px-4 py-2 rounded-xl shadow-sm transition-all"
          >
            {submitting ? 'Posting...' : 'Post Update'}
          </button>
        </div>
      </div>

      {/* Posts List */}
      {loading ? (
        <div className="text-center py-8 text-slate-400 text-xs">Loading community feed...</div>
      ) : posts.length === 0 ? (
        <div className="bg-white rounded-2xl p-6 text-center border border-slate-200">
          <p className="text-slate-500 text-xs">No posts yet. Be the first to share an update!</p>
        </div>
      ) : (
        posts.map(post => {
          const isLiked = user && (post.likes || []).includes(user.id);
          return (
            <div key={post.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">

              {/* Post Author Header */}
              <div className="flex items-center gap-3">
                <img
                  src={post.authorPhoto || DEFAULT_AVATAR}
                  alt={post.authorName}
                  className="w-10 h-10 rounded-full object-cover border border-slate-200"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="font-heading font-bold text-xs text-slate-900">{post.authorName}</h4>
                    {post.authorVerified && <VerifiedRibbon size="sm" text="Verified" />}
                  </div>
                  <p className="text-[10px] text-slate-400 font-medium">
                    {post.authorHeadline || 'Hubli-Dharwad Member'} • {new Date(post.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {/* Post Text */}
              <p className="text-xs text-slate-800 leading-relaxed font-normal">
                {post.text}
              </p>

              {/* Post Media Photo */}
              {post.mediaUrl && (
                <div className="rounded-xl overflow-hidden bg-slate-100 max-h-72 border border-slate-200">
                  <img src={post.mediaUrl} alt="Post proof" className="w-full h-full object-cover" />
                </div>
              )}

              {/* Like / Comment Actions */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500 font-medium">
                <button
                  onClick={() => handleLikePost(post.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${isLiked ? 'text-[#DC2626] font-bold bg-red-50' : 'hover:bg-slate-50'
                    }`}
                >
                  <Heart className={`w-4 h-4 ${isLiked ? 'fill-red-600 text-red-600' : ''}`} />
                  <span>{post.likes ? post.likes.length : 0} Likes</span>
                </button>

                <span className="flex items-center gap-1.5 px-3 py-1.5">
                  <MessageCircle className="w-4 h-4 text-slate-400" />
                  <span>{post.comments ? post.comments.length : 0} Comments</span>
                </span>
              </div>

              {/* Comments List & Add Comment Input */}
              <div className="pt-2 border-t border-slate-100 space-y-2 text-xs">
                {(post.comments || []).map((c, idx) => (
                  <div key={idx} className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <span className="font-bold text-slate-900 font-heading">{c.userName}: </span>
                    <span className="text-slate-700">{c.text}</span>
                  </div>
                ))}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={commentInputs[post.id] || ''}
                    onChange={(e) => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })}
                    placeholder="Write a comment..."
                    className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                  <button
                    onClick={() => handleAddComment(post.id)}
                    className="bg-[#1D4ED8] text-white text-xs font-bold px-3 py-2 rounded-xl"
                  >
                    Send
                  </button>
                </div>
              </div>

            </div>
          );
        })
      )}

    </div>
  );
};
