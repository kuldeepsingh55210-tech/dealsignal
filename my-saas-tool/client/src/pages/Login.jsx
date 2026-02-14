import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        try {
            const res = await axios.post('/api/auth/login', { email, password });
            localStorage.setItem('userId', res.data.userId);
            localStorage.setItem('userName', res.data.name);
            navigate('/dashboard');
        } catch (err) {
            alert(err.response?.data?.msg || 'Login Failed');
        }
    };

    const handleRegister = async () => {
        if (!email || !password) {
            alert("Please enter an Email and Password in the form fields first.");
            return;
        }
        // Quick register for demo
        const name = prompt("Enter Name:");
        if (!name) return;
        try {
            await axios.post('/api/auth/register', { name, email, password });
            alert("Registered! Now Login.");
        } catch (err) {
            alert(err.response?.data?.msg || 'Register Failed');
        }
    }

    return (
        <div className="container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
            <div className="card" style={{ width: '100%', maxWidth: '400px' }}>
                <h2 style={{ textAlign: 'center', marginBottom: '2rem' }}>DealSignal Login</h2>
                <form onSubmit={handleLogin}>
                    <input
                        type="email"
                        placeholder="Email"
                        className="input"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                    <input
                        type="password"
                        placeholder="Password"
                        className="input"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                    <button type="submit" className="btn" style={{ width: '100%' }}>Login</button>
                </form>
                <div style={{ marginTop: '1rem', textAlign: 'center' }}>
                    <button onClick={handleRegister} style={{ background: 'none', border: 'none', color: '#007bff', cursor: 'pointer', textDecoration: 'underline' }}>
                        New User? Register
                    </button>
                </div>
            </div>
        </div>
    );
}

export default Login;
