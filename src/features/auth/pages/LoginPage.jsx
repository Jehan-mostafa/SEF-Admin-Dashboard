import { useState } from "react";
import { ShoppingBag, Eye, EyeOff, LoaderCircle } from "lucide-react";

export default function LoginPage({ onLogin, error, loading }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    onLogin({ email, password });
  };

  return (
    <main className="koda-login">
      <section className="login-card">
        <div className="login-brand">
          <span className="login-logo"><ShoppingBag size={29} /></span>
          <div><strong>KODA.</strong><small>ADMIN PANEL</small></div>
        </div>

        <div className="login-heading">
          <span className="eyebrow">WELCOME BACK</span>
          <h1>Sign in to your account</h1>
          <p>Enter your administrator credentials to continue.</p>
        </div>

        <form onSubmit={submit} className="login-form">
          <label>
            Email address
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="admin@example.com"
              autoComplete="username"
              required
            />
          </label>

          <label>
            Password
            <div className="login-password">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
              <button type="button" onClick={() => setShowPassword(v => !v)}>
                {showPassword ? <EyeOff size={19}/> : <Eye size={19}/>}
              </button>
            </div>
          </label>

          {error && <div className="login-error">{error}</div>}

          <button className="login-submit" disabled={loading}>
            {loading ? <><LoaderCircle className="login-spinner" size={19}/> Signing in...</> : "Sign In"}
          </button>
        </form>

        <p className="login-footer">KODA STORE · ADMINISTRATION</p>
      </section>
    </main>
  );
}
