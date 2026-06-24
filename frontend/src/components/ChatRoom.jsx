import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { groupApi } from '../services/api';
import { connectSocket, getSocket } from '../socket';
import { useAuth } from '../context/AuthContext';

const BASE = import.meta.env.VITE_API_URL || '';

function FilePreview({ msg }) {
  if (!msg.fileUrl) return null;
  const url = `${BASE}${msg.fileUrl}`;
  if (msg.fileType === 'image') {
    return <img src={url} alt={msg.fileName} className="mt-1 max-h-48 rounded-lg object-cover" />;
  }
  return (
    <a href={url} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-1 text-xs text-indigo-300 hover:underline">
      📎 {msg.fileName}
    </a>
  );
}

export default function ChatRoom({ backPath }) {
  const { groupId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [group, setGroup] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const bottomRef = useRef(null);
  const typingTimer = useRef(null);
  const fileRef = useRef(null);

  const loadHistory = useCallback(async () => {
    try {
      const [gRes, mRes] = await Promise.all([
        groupApi.get(groupId),
        groupApi.messages(groupId, { limit: 100 }),
      ]);
      setGroup(gRes.group);
      setMessages(mRes.data);
    } catch (err) {
      toast.error(err.message);
      navigate(backPath);
    } finally {
      setLoading(false);
    }
  }, [groupId, backPath, navigate]);

  useEffect(() => { loadHistory(); }, [loadHistory]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const socket = connectSocket();
    if (!socket) return;

    socket.emit('join_groups');

    socket.on('new_message', (msg) => {
      if (msg.group === groupId || msg.group?._id === groupId) {
        setMessages((prev) => [...prev, msg]);
      }
    });
    socket.on('user_typing', ({ name }) => {
      setTyping((t) => (t.includes(name) ? t : [...t, name]));
    });
    socket.on('user_stop_typing', () => {
      setTyping([]);
    });
    socket.on('online_users', (ids) => setOnlineUsers(ids));
    socket.on('error_msg', (m) => toast.error(m));

    return () => {
      socket.off('new_message');
      socket.off('user_typing');
      socket.off('user_stop_typing');
      socket.off('online_users');
      socket.off('error_msg');
    };
  }, [groupId]);

  function handleTyping() {
    const socket = getSocket();
    if (!socket) return;
    socket.emit('typing', { groupId });
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      socket.emit('stop_typing', { groupId });
    }, 1500);
  }

  async function sendMessage(e) {
    e.preventDefault();
    if (!text.trim() && !file) return;
    setSending(true);
    try {
      if (file) {
        const fd = new FormData();
        if (text.trim()) fd.append('content', text.trim());
        fd.append('file', file);
        const res = await groupApi.sendMessage(groupId, fd);
        setMessages((prev) => [...prev, res.data]);
        setFile(null);
        if (fileRef.current) fileRef.current.value = '';
      } else {
        const socket = getSocket();
        if (socket?.connected) {
          socket.emit('send_message', { groupId, content: text.trim() });
        } else {
          const fd = new FormData();
          fd.append('content', text.trim());
          const res = await groupApi.sendMessage(groupId, fd);
          setMessages((prev) => [...prev, res.data]);
        }
      }
      setText('');
      getSocket()?.emit('stop_typing', { groupId });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSending(false);
    }
  }

  async function deleteMsg(msgId) {
    try {
      await groupApi.deleteMessage(groupId, msgId);
      setMessages((m) => m.filter((x) => x._id !== msgId));
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-80px)] flex-col rounded-2xl border border-gray-200 bg-white shadow-md overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 border-b bg-indigo-600 px-4 py-3">
        <button onClick={() => navigate(backPath)} className="text-indigo-200 hover:text-white text-lg">←</button>
        <div className="flex-1">
          <p className="font-bold text-white">{group?.name}</p>
          <p className="text-xs text-indigo-200">{group?.department} · {group?.members?.length} members</p>
        </div>
        <div className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-green-400" />
          <span className="text-xs text-indigo-200">{onlineUsers.length} online</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
        {messages.length === 0 && (
          <p className="text-center text-gray-400 py-10">No messages yet. Say hello! 👋</p>
        )}
        {messages.map((msg) => {
          const isMe = msg.sender?._id === user?._id || msg.sender?._id?.toString() === user?._id;
          const isOnline = onlineUsers.includes(msg.sender?._id?.toString());
          return (
            <div key={msg._id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`group max-w-[70%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                {!isMe && (
                  <div className="flex items-center gap-1 mb-0.5">
                    <span className={`h-1.5 w-1.5 rounded-full ${isOnline ? 'bg-green-500' : 'bg-gray-300'}`} />
                    <span className="text-xs font-semibold text-indigo-600">{msg.sender?.name}</span>
                    <span className="text-xs text-gray-400 capitalize">({msg.sender?.role})</span>
                  </div>
                )}
                <div className={`rounded-2xl px-4 py-2 text-sm shadow-sm ${isMe ? 'bg-indigo-600 text-white rounded-tr-sm' : 'bg-white text-gray-800 rounded-tl-sm border border-gray-200'}`}>
                  {msg.content && <p>{msg.content}</p>}
                  <FilePreview msg={msg} />
                  <p className={`mt-1 text-right text-[10px] ${isMe ? 'text-indigo-200' : 'text-gray-400'}`}>
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                {isMe && (
                  <button onClick={() => deleteMsg(msg._id)} className="mt-0.5 text-[10px] text-gray-400 opacity-0 group-hover:opacity-100 hover:text-red-500">
                    delete
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {typing.length > 0 && (
          <p className="text-xs text-gray-400 italic">{typing.join(', ')} {typing.length === 1 ? 'is' : 'are'} typing…</p>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={sendMessage} className="border-t bg-white px-4 py-3">
        {file && (
          <div className="mb-2 flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs text-indigo-700">
            📎 {file.name}
            <button type="button" onClick={() => { setFile(null); if (fileRef.current) fileRef.current.value = ''; }} className="ml-auto text-red-400 hover:text-red-600">✕</button>
          </div>
        )}
        <div className="flex items-center gap-2">
          <label className="cursor-pointer text-gray-400 hover:text-indigo-600">
            📎
            <input ref={fileRef} type="file" accept=".pdf,.doc,.docx,image/*" className="hidden" onChange={(e) => setFile(e.target.files[0])} />
          </label>
          <input
            value={text}
            onChange={(e) => { setText(e.target.value); handleTyping(); }}
            placeholder="Type a message…"
            className="flex-1 rounded-full border border-gray-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button type="submit" disabled={sending || (!text.trim() && !file)} className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
            {sending ? '…' : '➤'}
          </button>
        </div>
      </form>
    </div>
  );
}
