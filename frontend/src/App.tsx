import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { AppLayout } from "./layouts/AppLayout";
import { LoginPage, type LoginFormValues } from "./pages/LoginPage";
import { QuarterlyBalancesPage } from "./pages/QuarterlyBalancesPage";
import { TimeConverterPage } from "./pages/TimeConverterPage";
import { WorkLogsPage } from "./pages/WorkLogsPage";
import { WorkerCreatePage } from "./pages/WorkerCreatePage";

function ConnectedLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isLoggingIn, authError, clearAuthError } = useAuth();

  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from
      ?.pathname || "/converter";

  const handleLogin = async (values: LoginFormValues) => {
    clearAuthError();
    const ok = await login(values);
    if (ok) {
      navigate(from, { replace: true });
    }
  };

  return (
    <LoginPage
      onSubmit={handleLogin}
      isSubmitting={isLoggingIn}
      errorMessage={authError}
    />
  );
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/" element={<Navigate to="/converter" replace />} />
              <Route path="/converter" element={<TimeConverterPage />} />
              <Route path="/workers/new" element={<WorkerCreatePage />} />
              <Route path="/work-logs" element={<WorkLogsPage />} />
              <Route path="/balances" element={<QuarterlyBalancesPage />} />
              <Route path="/login" element={<ConnectedLoginPage />} />
              <Route path="*" element={<Navigate to="/converter" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
