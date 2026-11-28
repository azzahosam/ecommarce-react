import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useApp } from '../App.jsx';

function useForm(init, submit) {
  const [v, setV] = useState(init); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const bind = (k) => ({ value: v[k], onChange: (e) => setV({ ...v, [k]: e.target.value }) });
  const onSubmit = async (e) => { e.preventDefault(); setErr(''); setBusy(true); try { await submit(v); } catch (x) { setErr(x.message); } setBusy(false); };
  return { bind, onSubmit, err, busy, v };
}
const Shell = ({ title, f, children, btn }) => (
  <form className="card form" onSubmit={f.onSubmit}>
    <h1>{title}</h1>{children}
    {f.err && <p className="err">{f.err}</p>}
    <button className="btn" disabled={f.busy}>{f.busy ? 'Please wait…' : btn}</button>
  </form>
);

export function Login() {
  const { login } = useApp();
  const f = useForm({ email: '', password: '' }, async (v) => login((await api('/auth/signin', { method: 'POST', body: v })).token));
  return <Shell title="Log in" f={f} btn="Log in">
    <input type="email" placeholder="Email" required {...f.bind('email')} />
    <input type="password" placeholder="Password" required {...f.bind('password')} />
    <p><Link to="/forgot-password">Forgot password?</Link> · <Link to="/register">Create account</Link></p>
  </Shell>;
}

export function Register() {
  const nav = useNavigate(); const { say } = useApp();
  const f = useForm({ name: '', email: '', phone: '', password: '', rePassword: '' }, async (v) => {
    if (!/^01[0125][0-9]{8}$/.test(v.phone)) throw new Error('Enter a valid Egyptian phone number');
    if (v.password !== v.rePassword) throw new Error('Passwords do not match');
    await api('/auth/signup', { method: 'POST', body: v }); say('Account created. Log in now.'); nav('/login');
  });
  return <Shell title="Create account" f={f} btn="Sign up">
    <input placeholder="Name" required minLength={3} {...f.bind('name')} />
    <input type="email" placeholder="Email" required {...f.bind('email')} />
    <input placeholder="Phone (01XXXXXXXXX)" required {...f.bind('phone')} />
    <input type="password" placeholder="Password" required minLength={6} {...f.bind('password')} />
    <input type="password" placeholder="Confirm password" required {...f.bind('rePassword')} />
  </Shell>;
}

export function Forgot() {
  const nav = useNavigate(); const { say } = useApp();
  const [step, setStep] = useState(1);
  const f = useForm({ email: '', resetCode: '', newPassword: '' }, async (v) => {
    if (step === 1) { await api('/auth/forgotPasswords', { method: 'POST', body: { email: v.email } }); say('Code sent to your email'); setStep(2); }
    else if (step === 2) { await api('/auth/verifyResetCode', { method: 'POST', body: { resetCode: v.resetCode } }); setStep(3); }
    else { await api('/auth/resetPassword', { method: 'PUT', body: { email: v.email, newPassword: v.newPassword } }); say('Password reset. Log in.'); nav('/login'); }
  });
  return <Shell title="Reset password" f={f} btn={['Send code', 'Verify code', 'Save new password'][step - 1]}>
    {step === 1 && <input type="email" placeholder="Email" required {...f.bind('email')} />}
    {step === 2 && <input placeholder="Reset code from email" required {...f.bind('resetCode')} />}
    {step === 3 && <input type="password" placeholder="New password" required minLength={6} {...f.bind('newPassword')} />}
  </Shell>;
}

export function ChangePassword() {
  const { login, say } = useApp();
  const f = useForm({ currentPassword: '', password: '', rePassword: '' }, async (v) => {
    const d = await api('/users/changeMyPassword', { method: 'PUT', body: v });
    say('Password changed'); if (d.token) login(d.token);
  });
  return <Shell title="Change password" f={f} btn="Update password">
    <input type="password" placeholder="Current password" required {...f.bind('currentPassword')} />
    <input type="password" placeholder="New password" required minLength={6} {...f.bind('password')} />
    <input type="password" placeholder="Confirm new password" required {...f.bind('rePassword')} />
  </Shell>;
}
