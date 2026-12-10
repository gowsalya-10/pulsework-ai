import axios from "axios";
import { useEffect, useState } from "react";
import Tasks from "./components/Tasks";
import "./App.css";

const App = () => {
  const [user, setUser] = useState(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [loadingSession, setLoadingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let active = true;

    axios.get("/api/auth/me")
      .then(({ data }) => {
        if (active) {
          setUser(data.user);
        }
      })
      .catch((error) => {
        if (active && error.response?.status !== 401) {
          setAuthError("Unable to connect to PulseWorks. Make sure the API is running.");
        }
      })
      .finally(() => {
        if (active) {
          setLoadingSession(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleAuth = (event) => {
    event.preventDefault();
    setAuthError("");
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const credentials = Object.fromEntries(formData.entries());
    const endpoint = isRegistering ? "register" : "login";
    return axios.post(`/api/auth/${endpoint}`, credentials)
      .then(({ data }) => {
        setUser(data.user);
      })
      .catch((error) => {
        setAuthError(
          error.response?.data?.message || "Unable to sign in right now. Please try again."
        );
      })
      .finally(() => {
        setSubmitting(false);
      });
  };

  const handleLogout = () => {
    return axios.post("/api/auth/logout").then(() => {
      setUser(null);
      setAuthError("");
    });
  };

  if (loadingSession) {
    return (
      <div className="app-frame login-frame">
        <div className="system-banner">
          <span>SystemBanner:</span> PulseWorks AI&nbsp; | &nbsp;development
        </div>
        <main className="login-stage">
          <p role="status">Checking your session...</p>
        </main>
      </div>
    );
  }

  if (user) {
    return <Tasks userEmail={user.email} onLogout={handleLogout} />;
  }

  return (
    <div className="app-frame login-frame">
      <div className="system-banner">
        <span>SystemBanner:</span> PulseWorks AI&nbsp; | &nbsp;development
      </div>
      <main className="login-stage">
        <section className="login-card" aria-labelledby="login-title">
          <h1 id="login-title">
            {isRegistering ? "Create your account" : "PulseWorks AI"}
          </h1>
          <form onSubmit={handleAuth}>
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              name="email"
              type="email"
              placeholder="name@college.edu"
              autoComplete="email"
              required
            />
            {isRegistering && (
              <p className="field-hint">Use your email to create your PulseWorks account.</p>
            )}
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              name="password"
              type="password"
              placeholder="••••••••••"
              autoComplete={isRegistering ? "new-password" : "current-password"}
              minLength={isRegistering ? 8 : undefined}
              required
            />
            {authError && <p className="auth-error" role="alert">{authError}</p>}
            <button className="primary-button login-button" type="submit" disabled={submitting}>
              {submitting
                ? (isRegistering ? "Creating account..." : "Logging in...")
                : (isRegistering ? "Create account" : "Log in")}
            </button>
          </form>
          <p className="auth-switch">
            {isRegistering ? "Already have an account?" : "New here?"}
            <button
              className="text-button"
              type="button"
              onClick={() => {
                setIsRegistering((current) => !current);
                setAuthError("");
              }}
            >
              {isRegistering ? " Log in" : " Create an account"}
            </button>
          </p>
        </section>
      </main>
    </div>
  );
};

export default App;
