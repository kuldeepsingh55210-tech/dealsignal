import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import io from 'socket.io-client';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';

const ENDPOINT = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function Dashboard() {
    const [socket, setSocket] = useState(null);
    const [qrCode, setQrCode] = useState('');
    const [status, setStatus] = useState('Disconnected');
    const [leads, setLeads] = useState([]);
    const navigate = useNavigate();
    const userId = localStorage.getItem('userId');
    const userName = localStorage.getItem('userName');

    const fetchLeads = async () => {
        try {
            const res = await axios.get(`/api/leads?userId=${userId}`);
            console.log("Lead Data in Frontend:", res.data);
            setLeads(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        if (!userId) {
            navigate('/login');
            return;
        }

        fetchLeads(); // Fetch on mount

        const newSocket = io(ENDPOINT); // Connect to backend
        setSocket(newSocket);

        newSocket.on('connect', () => {
            console.log('Socket Connected');
            newSocket.emit('join_room', userId);
        });

        newSocket.on('qr_code', (qr) => {
            console.log('QR Received', qr);
            setQrCode(qr);
            setStatus('Scan QR Code');
        });

        newSocket.on('connection_status', (serverStatus) => {
            if (serverStatus === 'connected') {
                setStatus('Connected');
                setQrCode('');
            } else if (serverStatus === 'disconnected') {
                setStatus('Disconnected');
            } else if (serverStatus === 'reconnecting') {
                setStatus('Reconnecting...');
            }
        });

        newSocket.on('reconnect_attempt', () => {
            setStatus('Reconnecting...');
        });

        newSocket.on('bot_error', (data) => {
            console.error('Bot Error:', data);
            alert(`⚠️ ${data.msg}`);
        });

        return () => newSocket.close();
    }, [userId, navigate]);

    const [selectedLead, setSelectedLead] = useState(null);

    // ... existing useEffect ...

    // Helper to format date
    const formatDate = (dateString) => {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    // Helper to get last message
    const getLastMessage = (messages) => {
        if (!messages || messages.length === 0) return '-';
        const lastMsg = messages[messages.length - 1];
        return lastMsg.text.length > 30 ? lastMsg.text.substring(0, 30) + '...' : lastMsg.text;
    };

    const getLastMessageDate = (messages) => {
        if (!messages || messages.length === 0) return '-';
        const lastMsg = messages[messages.length - 1];
        // Use timestamp if available, else createdAt of Lead (fallback)
        return lastMsg.timestamp ? formatDate(lastMsg.timestamp) : '-';
    };

    const fetchStatus = async () => {
        try {
            const res = await axios.get(`/api/whatsapp/status?userId=${userId}`);
            if (res.data.isConnected) {
                setStatus('Connected');
                setQrCode('');
            } else {
                if (status === 'Connected') setStatus('Disconnected');
            }
        } catch (err) {
            console.error("Status check failed", err);
        }
    };

    useEffect(() => {
        // Poll status every 15 seconds (Health Check)
        const interval = setInterval(fetchStatus, 15000);
        return () => clearInterval(interval);
    }, [userId]);

    const handleConnectWhatsApp = async () => {
        try {
            setStatus('Initializing...');
            setQrCode(''); // Clear old QR
            await axios.post('/api/whatsapp/connect', { userId });
        } catch (err) {
            console.error(err);
            alert('Failed to start session');
            setStatus('Error');
        }
    };

    const handleDisconnect = async () => {
        if (!confirm("Are you sure you want to force disconnect? This will clear the session.")) return;
        try {
            setStatus('Disconnecting...');
            await axios.post('/api/whatsapp/disconnect', { userId });
            setStatus('Disconnected');
            setQrCode('');
        } catch (err) {
            console.error(err);
            alert('Failed to disconnect');
        }
    };

    const handleLogout = () => {
        localStorage.clear();
        navigate('/login');
    }

    return (
        <div className="container">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h1>Dashboard</h1>
                <div>
                    <span style={{ marginRight: '1rem' }}>Welcome, {userName}</span>
                    <button onClick={handleLogout} className="btn" style={{ backgroundColor: '#ff4444', padding: '0.5rem 1rem' }}>Logout</button>
                </div>
            </div>

            <div className="card">
                <div className="bg-white p-6 rounded-lg shadow-sm mb-6">
                    <h2 className="text-xl font-semibold mb-4 text-gray-800">WhatsApp Automation</h2>

                    <div className="flex flex-col items-center justify-center space-y-4">
                        <div className={`text-lg font-medium px-4 py-2 rounded-full ${status === 'Connected' ? 'bg-green-100 text-green-700' :
                            status === 'Disconnected' ? 'bg-red-100 text-red-700' :
                                status === 'Reconnecting...' ? 'bg-orange-100 text-orange-700' :
                                    'bg-yellow-100 text-yellow-700'
                            }`}>
                            Status: {status}
                        </div>

                        {status === 'Reconnecting...' && (
                            <div className="text-sm text-gray-500 animate-pulse">
                                Attempting to restore connection...
                            </div>
                        )}

                        {status === 'Disconnected' && (
                            <button
                                onClick={handleConnectWhatsApp}
                                className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 transition-colors shadow-sm"
                            >
                                Start Session
                            </button>
                        )}

                        {status === 'Connected' && (
                            <button
                                onClick={handleDisconnect}
                                className="bg-red-500 text-white px-6 py-2 rounded-md hover:bg-red-600 transition-colors shadow-sm text-sm"
                            >
                                Force Disconnect
                            </button>
                        )}


                        {qrCode && status === 'Scan QR Code' && (
                            <div className="flex flex-col items-center p-4 bg-white border rounded-lg">
                                <QRCodeSVG value={qrCode} size={256} />
                                <p className="mt-2 text-sm text-gray-500">Scan with WhatsApp</p>
                            </div>
                        )}
                    </div>

                    {status === 'Connected' && (
                        <div className="mt-6 text-center border-t pt-4 w-full">
                            <p className="text-green-600 font-medium text-lg">✅ WhatsApp Connected</p>
                            <p className="text-gray-500 text-sm">You are ready to receive leads.</p>
                        </div>
                    )}
                </div>
            </div>

            <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2>Leads ({leads.length})</h2>
                    <button onClick={fetchLeads} className="btn" style={{ padding: '0.4rem 0.8rem', fontSize: '0.9rem' }}>
                        Refresh List
                    </button>
                </div>

                {leads.length === 0 ? <p style={{ color: '#666', marginTop: '1rem' }}>No leads yet. Connect WhatsApp and wait for messages.</p> : (
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem' }}>
                            <thead>
                                <tr style={{ textAlign: 'left', borderBottom: '2px solid #eee', color: '#555' }}>
                                    <th style={{ padding: '0.8rem' }}>Name</th>
                                    <th style={{ padding: '0.8rem' }}>Phone</th>
                                    <th style={{ padding: '0.8rem' }}>Status</th>
                                    <th style={{ padding: '0.8rem' }}>Last Message</th>
                                    <th style={{ padding: '0.8rem' }}>Date</th>
                                </tr>
                            </thead>
                            <tbody>
                                {leads.map(lead => (
                                    <tr
                                        key={lead._id}
                                        onClick={() => setSelectedLead(lead)}
                                        style={{ borderBottom: '1px solid #f0f0f0', cursor: 'pointer', transition: 'background 0.2s' }}
                                        onMouseOver={(e) => e.currentTarget.style.background = '#f9f9f9'}
                                        onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
                                    >
                                        <td style={{ padding: '0.8rem', fontWeight: 'bold', color: '#1a1a1a' }}>
                                            {(lead.name && lead.name !== 'Unknown Lead' && lead.name !== 'Customer') ? lead.name : "New Lead"}
                                        </td>
                                        <td style={{ padding: '0.8rem' }}>
                                            {lead.phone && lead.phone.startsWith('8666') ? (
                                                <span style={{ color: '#25D366', fontWeight: '500' }}>
                                                    Verified WhatsApp Lead
                                                </span>
                                            ) : (
                                                lead.phone ? `+${lead.phone.replace(/\D/g, '')}` : "No Number"
                                            )}
                                        </td>
                                        <td style={{ padding: '0.8rem' }}>
                                            <span style={{
                                                padding: '0.3rem 0.6rem',
                                                borderRadius: '12px',
                                                fontSize: '0.85rem',
                                                fontWeight: '500',
                                                background: lead.status === 'Hot' ? '#ffcccc' : lead.status === 'Warm' ? '#fff3cd' : '#cce5ff',
                                                color: lead.status === 'Hot' ? '#cc0000' : lead.status === 'Warm' ? '#856404' : '#004085'
                                            }}>
                                                {lead.status}
                                            </span>
                                        </td>
                                        <td style={{ padding: '0.8rem', color: '#555' }}>{getLastMessage(lead.messages)}</td>
                                        <td style={{ padding: '0.8rem', color: '#888', fontSize: '0.9rem' }}>{getLastMessageDate(lead.messages)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Modal for Lead Details */}
            {
                selectedLead && (
                    <div style={{
                        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                        backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
                    }}>
                        <div style={{
                            background: 'white', padding: '2rem', borderRadius: '12px', width: '90%', maxWidth: '500px',
                            boxShadow: '0 4px 20px rgba(0,0,0,0.2)', position: 'relative'
                        }}>
                            <button
                                onClick={() => setSelectedLead(null)}
                                style={{ position: 'absolute', top: '15px', right: '15px', background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer' }}
                            >
                                &times;
                            </button>

                            <h2 style={{ marginBottom: '0.5rem', color: '#1a1a1a', fontWeight: 'bold' }}>{selectedLead.name}</h2>
                            <p style={{ color: '#333', marginBottom: '1.5rem', fontSize: '1.2rem', fontWeight: '600', letterSpacing: '0.5px' }}>
                                {selectedLead.phone ? String(selectedLead.phone) : "Number not available"}
                            </p>

                            <div style={{ marginBottom: '1.5rem' }}>
                                <h3 style={{ fontSize: '1.1rem', borderBottom: '1px solid #eee', paddingBottom: '0.5rem', marginBottom: '1rem' }}>Captured Details</h3>
                                {selectedLead.answers && Object.keys(selectedLead.answers).length > 0 ? (
                                    <ul style={{ listStyle: 'none', padding: 0 }}>
                                        {Object.entries(selectedLead.answers).map(([question, answer]) => (
                                            <li key={question} style={{ marginBottom: '0.8rem' }}>
                                                <strong style={{ display: 'block', fontSize: '0.9rem', color: '#555' }}>
                                                    {question.length > 50 ? question.substring(0, 50) + '...' : question}
                                                </strong>
                                                <span style={{ color: '#000' }}>{answer}</span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p style={{ color: '#999', fontStyle: 'italic' }}>No details captured yet.</p>
                                )}
                            </div>

                            <div style={{ display: 'flex', gap: '1rem' }}>
                                <a
                                    href={`https://wa.me/${selectedLead.phone ? selectedLead.phone.replace(/[^0-9]/g, '') : ''}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn"
                                    style={{ flex: 1, backgroundColor: '#25D366', textAlign: 'center', textDecoration: 'none' }}
                                >
                                    WhatsApp this Lead
                                </a>
                                <button
                                    onClick={() => setSelectedLead(null)}
                                    className="btn"
                                    style={{ flex: 1, backgroundColor: '#eee', color: '#333' }}
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
}

export default Dashboard;
